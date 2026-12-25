"""Cycles and their curves: validation, sunrise and sunset points, and the value at a moment.

Nothing here talks to Home Assistant, so all of it can be tested on its own.
"""

from __future__ import annotations

from bisect import bisect_right
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, datetime, timedelta, tzinfo
from typing import Any
import uuid

import voluptuous as vol

from .const import (
    ON_MANUAL_AFTER,
    ON_MANUAL_NEXT_POINT,
    ON_MANUAL_TOMORROW,
    UNIT_LUMEN,
    UNIT_PERCENT,
)

DAY = 1440
KELVIN_MIN, KELVIN_MAX = 1000, 10000
SUN = ("sunrise", "sunset")

# sunrise and sunset of a day, in minutes after midnight (None: the sun doesn't rise or set)
SunTimes = Callable[[date], tuple[float | None, float | None]]


def _point(minutes: int, v: float, k: int) -> dict[str, Any]:
    return {"at": "time", "minutes": minutes, "v": v, "k": k}


# For a 23:00 bedtime: bright and cool by day, dim and warm from three hours before bed.
# After Brown et al. 2022, doi.org/10.1371/journal.pbio.3001571
RECOMMENDED = [
    _point(6 * 60 + 30, 0, 2200),
    _point(7 * 60 + 30, 80, 4500),
    _point(9 * 60, 100, 5500),
    _point(16 * 60, 100, 5000),
    _point(18 * 60 + 30, 70, 3500),
    _point(20 * 60, 30, 2700),
    _point(22 * 60, 15, 2200),
    _point(23 * 60, 0, 2200),
]

# On after sunset, dim from 23:00, off when it gets light
OUTDOOR = [
    {"at": "sunrise", "minutes": -30, "v": 20, "k": 2700},
    {"at": "sunrise", "minutes": 0, "v": 0, "k": 2700},
    {"at": "sunset", "minutes": 0, "v": 0, "k": 2700},
    {"at": "sunset", "minutes": 30, "v": 60, "k": 2700},
    _point(23 * 60, 60, 2700),
    _point(23 * 60 + 30, 20, 2700),
]

POINT_SCHEMA = vol.Schema(
    {
        vol.Required("at"): vol.In(["time", *SUN]),
        # after midnight for a time; before (negative) or after the sun event otherwise
        vol.Required("minutes"): vol.All(vol.Coerce(int), vol.Range(min=-720, max=DAY - 1)),
        vol.Required("v"): vol.All(vol.Coerce(float), vol.Range(min=0, max=20000)),
        vol.Required("k"): vol.All(vol.Coerce(int), vol.Range(min=KELVIN_MIN, max=KELVIN_MAX)),
    }
)


def _check_points(points: list[dict[str, Any]]) -> list[dict[str, Any]]:
    last = -1
    for p in points:
        if p["at"] != "time":
            continue
        if p["minutes"] < 0:
            raise vol.Invalid("a time can't be before midnight")
        if p["minutes"] <= last:
            raise vol.Invalid("points must be in order, each later than the one before")
        last = p["minutes"]
    return points


def _check_groups(groups: list[dict[str, Any]]) -> list[dict[str, Any]]:
    groups = [g for g in groups if g["days"]]
    days = sorted(d for g in groups for d in g["days"])
    if days != list(range(7)):
        raise vol.Invalid("every day of the week must be in exactly one group")
    return groups


CYCLE_SCHEMA = vol.Schema(
    {
        vol.Optional("id", default=""): vol.All(str, vol.Length(max=64)),
        vol.Required("name"): vol.All(str, vol.Strip, vol.Length(min=1, max=100)),
        vol.Optional("enabled", default=True): bool,
        vol.Required("target"): dict,
        vol.Optional("unit", default=UNIT_PERCENT): vol.In([UNIT_PERCENT, UNIT_LUMEN]),
        vol.Optional("use_color", default=True): bool,
        vol.Optional("fade", default=True): bool,
        vol.Optional("turn_on", default=True): bool,
        vol.Optional("on_manual", default=ON_MANUAL_NEXT_POINT): vol.In(
            [ON_MANUAL_NEXT_POINT, ON_MANUAL_TOMORROW, ON_MANUAL_AFTER]
        ),
        vol.Optional("manual_minutes", default=60): vol.All(
            vol.Coerce(int), vol.Range(min=1, max=DAY)
        ),
        # bulbs that aren't in the list: entity_id -> lowest and highest lumen
        vol.Optional("bulbs", default=dict): {
            str: {
                vol.Required("min_lm"): vol.All(vol.Coerce(float), vol.Range(min=0, max=20000)),
                vol.Required("max_lm"): vol.All(vol.Coerce(float), vol.Range(min=1, max=20000)),
            }
        },
        vol.Required("groups"): vol.All(
            [
                {
                    vol.Required("days"): [vol.All(int, vol.Range(min=0, max=6))],
                    vol.Required("points"): vol.All(
                        [POINT_SCHEMA], vol.Length(min=1, max=48), _check_points
                    ),
                }
            ],
            _check_groups,
        ),
    },
    extra=vol.REMOVE_EXTRA,
)


def new_cycle() -> dict[str, Any]:
    """What the card starts a new cycle from."""
    return {
        "id": "",
        "name": "",
        "enabled": True,
        "target": {},
        "unit": UNIT_PERCENT,
        "use_color": True,
        "fade": True,
        "turn_on": True,
        "on_manual": ON_MANUAL_NEXT_POINT,
        "manual_minutes": 60,
        "bulbs": {},
        "groups": [{"days": list(range(7)), "points": [dict(p) for p in RECOMMENDED]}],
    }


def clean_cycle(raw: dict[str, Any]) -> dict[str, Any]:
    """Check a cycle from the card and give it an id. Raises vol.Invalid."""
    cycle = CYCLE_SCHEMA(raw)
    if cycle["unit"] == UNIT_PERCENT:
        for group in cycle["groups"]:
            for p in group["points"]:
                p["v"] = min(p["v"], 100.0)
    if not cycle["id"]:
        cycle["id"] = uuid.uuid4().hex
    return cycle


@dataclass(frozen=True, slots=True)
class Stop:
    """A point at an actual moment."""

    at: float  # unix time
    v: float
    k: float


def resolve(
    points: list[dict[str, Any]], sunrise: float | None, sunset: float | None
) -> list[tuple[float, dict[str, Any]]]:
    """Minutes after midnight for each point.

    Points keep the order they have in the graph. A sunrise or sunset that would pass a
    point with a fixed time stops at it: with "on at sunset, off at 22:00", a sunset at
    22:10 leaves the light off, and doesn't turn it on for the whole night.
    """
    out: list[tuple[float, dict[str, Any]]] = []
    lowest = 0.0
    for i, p in enumerate(points):
        if p["at"] == "time":
            at = float(p["minutes"])
        else:
            event = sunrise if p["at"] == "sunrise" else sunset
            if event is None:
                continue
            highest = next(
                (float(q["minutes"]) for q in points[i + 1 :] if q["at"] == "time"), DAY - 1.0
            )
            at = min(max(event + p["minutes"], lowest), highest)
        lowest = at
        out.append((at, p))
    return out


def group_for(cycle: dict[str, Any], day: date) -> dict[str, Any]:
    weekday = day.weekday()
    return next(g for g in cycle["groups"] if weekday in g["days"])


def timeline(cycle: dict[str, Any], now: datetime, tz: tzinfo, sun: SunTimes) -> list[Stop]:
    """The points from two days ago to two days ahead, as moments.

    Going across midnight like this is what makes the fade from one day group to the next
    right, and daylight saving time too.
    """
    today = now.astimezone(tz).date()
    stops: list[Stop] = []
    for offset in range(-2, 3):
        day = today + timedelta(days=offset)
        for minutes, p in resolve(group_for(cycle, day)["points"], *sun(day)):
            whole = int(minutes)
            local = datetime(day.year, day.month, day.day, whole // 60, whole % 60, tzinfo=tz)
            at = local.timestamp() + (minutes - whole) * 60
            if stops:
                at = max(at, stops[-1].at)
            stops.append(Stop(at, p["v"], p["k"]))
    return stops


def value_at(stops: list[Stop], at: float, fade: bool) -> tuple[float, float] | None:
    """Brightness and kelvin at a moment, or None if the cycle has no points around it."""
    i = bisect_right(stops, at, key=lambda s: s.at)
    if i == 0:
        return None
    a = stops[i - 1]
    if not fade or i == len(stops):
        return a.v, a.k
    b = stops[i]
    f = (at - a.at) / (b.at - a.at)
    return a.v + (b.v - a.v) * f, a.k + (b.k - a.k) * f


def next_stop(stops: list[Stop], after: float) -> Stop | None:
    return next((s for s in stops if s.at > after), None)
