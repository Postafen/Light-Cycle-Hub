"""Tells changes made by hand from the hub's own, for one light.

Home Assistant's context alone can't do that. It stays on an entity for a few seconds
after a call, so someone's change right after ours carries our context; and reports that
come late carry none at all. So every report is also compared with what was sent.

When it can't tell, it says "hand": leaving a light alone for a while is a small thing,
changing one that somebody has just set isn't.
"""

from __future__ import annotations

from collections import deque
from dataclasses import dataclass
from enum import Enum

GRACE = 4.0  # seconds a light gets to report after a fade
STALE = 120.0  # how long an older value of ours may still turn up in a report
BRIGHTNESS_TOLERANCE = 5  # of 255; bulbs round
DIM = 13  # below this bulbs differ in how low they really go
KELVIN_TOLERANCE = 0.05
XY_TOLERANCE = 0.04


class Verdict(Enum):
    OURS = "ours"
    WAIT = "wait"  # on the way to what we sent; judged when the fade is over
    HAND = "hand"
    RETRY = "retry"  # the light never answered


@dataclass(frozen=True, slots=True)
class Want:
    """What the cycle wants of a light."""

    on: bool
    brightness: int | None = None
    kelvin: int | None = None


@dataclass(frozen=True, slots=True)
class Report:
    """What a light says about itself."""

    on: bool
    brightness: int | None = None
    kelvin: int | None = None
    xy: tuple[float, float] | None = None


def kelvin_to_xy(kelvin: float) -> tuple[float, float]:
    """The colour of a white of this temperature (Kim et al. approximation)."""
    t = min(max(kelvin, 1667), 25000)
    if t <= 4000:
        x = -0.2661239e9 / t**3 - 0.2343589e6 / t**2 + 0.8776956e3 / t + 0.179910
    else:
        x = -3.0258469e9 / t**3 + 2.1070379e6 / t**2 + 0.2226347e3 / t + 0.240390
    if t <= 2222:
        y = -1.1063814 * x**3 - 1.34811020 * x**2 + 2.18555832 * x - 0.20219683
    elif t <= 4000:
        y = -0.9549476 * x**3 - 1.37418593 * x**2 + 2.09137015 * x - 0.16748867
    else:
        y = 3.0817580 * x**3 - 5.87338670 * x**2 + 3.75112997 * x - 0.37001483
    return x, y


def _color_matches(report: Report, kelvin: int | None) -> bool:
    if kelvin is None:
        return True
    if report.kelvin is not None:
        return abs(report.kelvin - kelvin) <= kelvin * KELVIN_TOLERANCE
    if report.xy is not None:
        # some lights report a white we set as a colour
        x, y = kelvin_to_xy(kelvin)
        return ((report.xy[0] - x) ** 2 + (report.xy[1] - y) ** 2) ** 0.5 <= XY_TOLERANCE
    return True


def matches(report: Report, want: Want) -> bool:
    if report.on != want.on:
        return False
    if not want.on:
        return True
    if want.brightness is not None and report.brightness is not None:
        tolerance = DIM if want.brightness <= DIM else BRIGHTNESS_TOLERANCE
        if abs(report.brightness - want.brightness) > tolerance:
            return False
    return _color_matches(report, want.kelvin)


def same(a: Report, b: Report, color: bool) -> bool:
    """Whether two reports say the same, in what the cycle controls."""
    if a.on != b.on:
        return False
    if not a.on:
        return True
    if a.brightness != b.brightness:
        return False
    if not color:
        return True
    if a.kelvin is not None and b.kelvin is not None:
        return abs(a.kelvin - b.kelvin) <= 25
    if a.xy is not None and b.xy is not None:
        return abs(a.xy[0] - b.xy[0]) + abs(a.xy[1] - b.xy[1]) < 0.005
    return a.kelvin == b.kelvin and a.xy == b.xy


class LightTracker:
    """What was sent to one light, and what its reports mean."""

    def __init__(self, odd: float = 0.0) -> None:
        # for a light known to end up somewhere else than asked: how many seconds after a
        # command it may still do that
        self.odd = odd
        self.commands = 0
        self.sent: Want | None = None
        self.sent_at = 0.0
        self.retries = 0
        self._until = 0.0  # end of the fade and the grace after it
        self._before: Report | None = None
        self._changed = False  # the light has reported since the last command
        self._open = False  # the last command hasn't been settled yet
        self._accepted: Report | None = None  # the last report that was ours
        self._recent: deque[tuple[float, Want]] = deque(maxlen=20)

    def busy(self, now: float) -> bool:
        """A command is still on its way; wait for its outcome before the next one."""
        return self._open

    @property
    def settles_at(self) -> float:
        return self._until

    def assume(self, want: Want, report: Report, now: float) -> None:
        """The light already is as the cycle wants it: nothing to send."""
        self.sent = want
        self.sent_at = now
        self._open = False
        self.retries = 0
        self._accepted = report
        self._recent.append((now, want))

    def command(self, want: Want, before: Report, now: float, transition: float) -> None:
        self.sent = want
        self.sent_at = now
        self._until = now + transition + GRACE
        self._before = before
        self._changed = False
        self._open = True
        self.commands += 1
        self._recent.append((now, want))

    def judge(self, report: Report, now: float) -> Verdict:
        """A report came in."""
        if self.sent is None:
            return Verdict.HAND
        if matches(report, self.sent):
            self._changed = True
            self._accepted = report
            return Verdict.OURS
        if self._open and now < self._until:
            if self._on_the_way(report) or self._just_odd(report, now):
                self._changed = True
                return Verdict.WAIT
            return Verdict.HAND
        color = self.sent.kelvin is not None
        if self._accepted is not None and same(report, self._accepted, color):
            return Verdict.OURS
        if any(
            now - at <= STALE and want.on and self.sent.on and matches(report, want)
            for at, want in self._recent
        ):
            return Verdict.OURS
        if self._just_odd(report, now):
            self._accepted = report
            return Verdict.OURS
        return Verdict.HAND

    def _just_odd(self, report: Report, now: float) -> bool:
        """This light's own idea of what it was asked. On instead of off is never that."""
        return (
            self.sent is not None
            and report.on == self.sent.on
            and now - self.sent_at <= self.odd
        )

    def learn(self, odd: float, report: Report) -> None:
        """The light does this by itself: take it as its answer."""
        self.odd = odd
        self._open = False
        self.retries = 0
        self._accepted = report

    def check(self, report: Report, now: float) -> Verdict:
        """Judge the light as it is at this instant, right before sending it something.

        Home Assistant updates a state a moment before it tells anyone. Without this, a timer
        that runs in between would undo a change that the hub hasn't heard of yet.
        """
        if self.sent is None:
            return Verdict.OURS
        if self.retries and self._before is not None and same(report, self._before, True):
            return Verdict.RETRY  # still as it was before: it never got our command
        return self.judge(report, now)

    def settle(self, report: Report, now: float) -> Verdict:
        """The fade is over: did the light end up where we sent it?"""
        self._open = False
        assert self.sent is not None
        if matches(report, self.sent):
            self.retries = 0
            self._accepted = report
            return Verdict.OURS
        if self._changed:
            if self.odd and report.on == self.sent.on:
                self.retries = 0
                self._accepted = report
                return Verdict.OURS
            # it answered, and then went somewhere else
            return Verdict.HAND
        self.retries += 1
        return Verdict.RETRY

    def _on_the_way(self, report: Report) -> bool:
        before, sent = self._before, self.sent
        assert before is not None and sent is not None
        if not before.on:
            # turning on: lights often come on at their old brightness first
            return True if report.on else not self._changed
        if not report.on:
            return False  # it was on, and off isn't what we asked for
        if report.brightness is None or before.brightness is None:
            return True
        target = sent.brightness if sent.on and sent.brightness is not None else 0
        if not sent.on:
            target = 0
        low, high = sorted((before.brightness, target))
        return low - BRIGHTNESS_TOLERANCE <= report.brightness <= high + BRIGHTNESS_TOLERANCE
