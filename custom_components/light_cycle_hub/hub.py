"""Runs the cycles: keeps every light on its curve, and out of the way of changes made by hand."""

from __future__ import annotations

from collections import deque
from collections.abc import Callable
from datetime import date, datetime, timedelta
import logging
import math
from typing import Any

import voluptuous as vol

from homeassistant.const import (
    ATTR_DOMAIN,
    ATTR_ENTITY_ID,
    ATTR_SERVICE,
    ATTR_SERVICE_DATA,
    EVENT_CALL_SERVICE,
    EVENT_HOMEASSISTANT_STOP,
    SERVICE_TOGGLE,
    SERVICE_TURN_OFF,
    SERVICE_TURN_ON,
    STATE_OFF,
    STATE_ON,
)
from homeassistant.core import (
    CALLBACK_TYPE,
    Context,
    Event,
    EventStateChangedData,
    HomeAssistant,
    State,
    callback,
)
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import (
    area_registry as ar,
    device_registry as dr,
    entity_registry as er,
    floor_registry as fr,
    label_registry as lr,
)
from homeassistant.helpers.event import (
    async_call_later,
    async_track_state_change_event,
    async_track_time_interval,
)
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.storage import Store
from homeassistant.helpers.sun import get_astral_event_date, get_astral_location
from homeassistant.helpers.target import async_extract_referenced_entity_ids
from homeassistant.util import dt as dt_util

try:
    from homeassistant.helpers.target import TargetSelection
except ImportError:  # Home Assistant before 2026.1
    from homeassistant.helpers.target import TargetSelectorData as TargetSelection

from . import bulbs as bulb_list
from .const import (
    DOMAIN,
    ON_MANUAL_AFTER,
    ON_MANUAL_TOMORROW,
    UNIT_LUMEN,
)
from .control import LightTracker, Report, Verdict, Want, matches, same
from .curve import (
    OUTDOOR,
    RECOMMENDED,
    Stop,
    clean_cycle,
    group_for,
    new_cycle,
    next_stop,
    timeline,
    value_at,
)

_LOGGER = logging.getLogger(__name__)

LIGHT = "light"
TICK = timedelta(seconds=10)
MIN_INTERVAL = 20.0  # seconds between two small steps of one light
STEP_BRIGHTNESS = 2  # of 255
STEP_KELVIN = 40
FADE_STEP = 1.0
FADE_JUMP = 2.0  # when a light goes on, off, or back to its curve
SPREAD = 0.05  # seconds between lights, so a big home doesn't flood the network
MAX_RETRIES = 3
MIN_PAUSE = 15 * 60.0  # a change made just before a point isn't undone by that point
MORNING = 4  # "until tomorrow" ends at this hour, not in the middle of a late evening
SAVE_DELAY = 30
ODD_WITHIN = 60.0  # a light that goes its own way does so soon after a command
ODD_MARGIN = 3.0


class HubError(Exception):
    """Something the card should tell the user."""


class Hub:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store[dict[str, Any]] = Store(hass, 1, DOMAIN)
        self.auto = True
        self.cycles: list[dict[str, Any]] = []
        self.pauses: dict[str, dict[str, Any]] = {}  # entity_id -> {"until", "since"}
        self._last: dict[str, dict[str, Any]] = {}  # what each light was last sent
        # lights that end up somewhere else than asked, and how many seconds they take for it
        self._odd: dict[str, float] = {}
        self._suspects: set[str] = set()  # resumed after doing that once
        self._bulbs: dict[str, bulb_list.Bulb] = {}
        self._trackers: dict[str, LightTracker] = {}
        self._owner: dict[str, str] = {}  # entity_id -> the cycle that controls it
        self._lights: dict[str, list[str]] = {}  # cycle id -> all lights it targets
        self._contexts: deque[str] = deque(maxlen=500)
        self._listeners: set[Callable[[], None]] = set()
        self._unsub: list[CALLBACK_TYPE] = []
        self._unsub_states: CALLBACK_TYPE | None = None
        self._settling: dict[str, CALLBACK_TYPE] = {}
        self._queued: dict[str, CALLBACK_TYPE] = {}
        self._timelines: dict[str, tuple[Any, list[Stop]]] = {}
        self._sun_cache: dict[date, tuple[float | None, float | None]] = {}
        self._seen: set[str] = set()  # lights that were reachable since the start
        self._running = False
        self._minute = -1

    # ------------------------------------------------------------ start and stop

    async def async_start(self) -> None:
        self._bulbs = await self.hass.async_add_executor_job(bulb_list.load)
        data = await self._store.async_load() or {}
        self.auto = data.get("auto", True)
        for raw in data.get("cycles", []):
            try:
                self.cycles.append(clean_cycle(raw))
            except vol.Invalid as err:
                _LOGGER.error("Skipping a stored light cycle that isn't valid: %s", err)
        self.pauses = data.get("pauses", {})
        self._last = data.get("last", {})
        self._odd = data.get("odd", {})
        self._unsub.append(self.hass.bus.async_listen(EVENT_CALL_SERVICE, self._on_call))
        self._unsub.append(self.hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, self._on_stop))
        # wait until the lights are there
        self._unsub.append(async_at_started(self.hass, self._on_started))

    @callback
    def _on_started(self, _hass: HomeAssistant) -> None:
        self._running = True
        for event in (
            er.EVENT_ENTITY_REGISTRY_UPDATED,
            dr.EVENT_DEVICE_REGISTRY_UPDATED,
            ar.EVENT_AREA_REGISTRY_UPDATED,
            fr.EVENT_FLOOR_REGISTRY_UPDATED,
            lr.EVENT_LABEL_REGISTRY_UPDATED,
        ):
            self._unsub.append(self.hass.bus.async_listen(event, self._on_registry))
        self._unsub.append(async_track_time_interval(self.hass, self._on_tick, TICK))
        self.refresh_lights()
        self._run()

    async def _on_stop(self, _event: Event) -> None:
        self._running = False
        await self._store.async_save(self._data())

    async def async_stop(self) -> None:
        self._running = False
        for unsub in self._unsub:
            unsub()
        self._unsub.clear()
        if self._unsub_states:
            self._unsub_states()
            self._unsub_states = None
        for waiting in (self._settling, self._queued):
            for unsub in waiting.values():
                unsub()
            waiting.clear()
        await self._store.async_save(self._data())

    async def async_remove(self) -> None:
        await self._store.async_remove()

    def _data(self) -> dict[str, Any]:
        return {
            "auto": self.auto,
            "cycles": self.cycles,
            "pauses": self.pauses,
            "last": self._last,
            "odd": self._odd,
        }

    @callback
    def _save(self) -> None:
        self._store.async_delay_save(self._data, SAVE_DELAY)

    # ------------------------------------------------------------ for the card

    @callback
    def add_listener(self, listener: Callable[[], None]) -> CALLBACK_TYPE:
        self._listeners.add(listener)
        return lambda: self._listeners.discard(listener)

    @callback
    def _notify(self) -> None:
        for listener in list(self._listeners):
            listener()

    def _cycle(self, cycle_id: str) -> dict[str, Any]:
        for cycle in self.cycles:
            if cycle["id"] == cycle_id:
                return cycle
        raise HubError("That light cycle no longer exists")

    async def async_save_cycle(self, raw: dict[str, Any]) -> dict[str, Any]:
        try:
            cycle = clean_cycle(raw)
        except vol.Invalid as err:
            raise HubError(f"The light cycle can't be saved: {err}") from err
        for i, old in enumerate(self.cycles):
            if old["id"] == cycle["id"]:
                self.cycles[i] = cycle
                break
        else:
            self.cycles.append(cycle)
        await self._store.async_save(self._data())
        self._changed()
        return cycle

    async def async_delete_cycle(self, cycle_id: str) -> None:
        self.cycles.remove(self._cycle(cycle_id))
        await self._store.async_save(self._data())
        self._changed()

    async def async_enable(self, cycle_id: str, enabled: bool) -> None:
        cycle = self._cycle(cycle_id)
        cycle["enabled"] = enabled
        if enabled:
            # switching it on is asking for it: start fresh
            self._forget(self._lights.get(cycle_id, []))
        await self._store.async_save(self._data())
        self._changed()

    async def async_set_auto(self, on: bool) -> None:
        self.auto = on
        if on:
            self._forget(list(self._owner))
        await self._store.async_save(self._data())
        self._changed()

    async def async_resume(
        self, cycle_id: str | None = None, entity_ids: list[str] | None = None
    ) -> None:
        """Give lights back to their cycle now. Without arguments: all of them."""
        lights = set(self._owner)
        if cycle_id is not None:
            self._cycle(cycle_id)
            lights = {e for e, owner in self._owner.items() if owner == cycle_id}
        if entity_ids is not None:
            lights &= set(entity_ids)
        for entity_id in lights & set(self.pauses):
            if self.pauses[entity_id].get("odd"):
                self._suspects.add(entity_id)
            else:
                self._suspects.discard(entity_id)
        self._forget(list(lights))
        self._save()
        self._run()
        self._notify()

    def _forget(self, lights: list[str]) -> None:
        for entity_id in lights:
            self.pauses.pop(entity_id, None)
            self._last.pop(entity_id, None)
            self._reset(entity_id)

    def _reset(self, entity_id: str) -> None:
        self._trackers.pop(entity_id, None)
        if unsub := self._settling.pop(entity_id, None):
            unsub()

    @callback
    def _changed(self) -> None:
        self._timelines.clear()
        self.refresh_lights()
        self._run()
        self._notify()

    # ------------------------------------------------------------ which lights

    @callback
    def _on_registry(self, _event: Event) -> None:
        if self.refresh_lights():
            self._run()
            self._notify()

    def expand(self, target: dict[str, Any]) -> list[str]:
        """The single lights in a target. Groups count as their members."""
        found = async_extract_referenced_entity_ids(
            self.hass, TargetSelection(target), expand_group=False
        )
        out: dict[str, None] = {}

        def add(entity_id: str, chosen: bool, depth: int = 0) -> None:
            if not entity_id.startswith(f"{LIGHT}."):
                return
            state = self.hass.states.get(entity_id)
            members = state.attributes.get(ATTR_ENTITY_ID) if state else None
            if isinstance(members, (list, tuple, set)) and members and depth < 5:
                for member in members:
                    add(member, chosen, depth + 1)
                return
            if not chosen and state and state.attributes.get("is_hue_group"):
                # a Hue room in the same area as its lights: they would be controlled twice
                return
            out[entity_id] = None

        for entity_id in sorted(found.referenced):
            add(entity_id, True)
        for entity_id in sorted(found.indirectly_referenced):
            add(entity_id, False)
        if exclude := target.get("exclude"):
            # Home Assistant takes these out itself, but not from inside a group
            for entity_id in self.expand(exclude):
                out.pop(entity_id, None)
        return list(out)

    @callback
    def refresh_lights(self) -> bool:
        """Work out again which lights each cycle has. True if that changed."""
        lights = {c["id"]: self.expand(c["target"]) for c in self.cycles}
        owner: dict[str, str] = {}
        if self.auto:
            for cycle in self.cycles:
                if cycle["enabled"]:
                    for entity_id in lights[cycle["id"]]:
                        owner.setdefault(entity_id, cycle["id"])
        if lights == self._lights and owner == self._owner:
            return False
        for entity_id in set(self._owner) - set(owner):
            self._reset(entity_id)
            self._last.pop(entity_id, None)
            # with the switches off a pause has no meaning, and a new cycle starts fresh
            self.pauses.pop(entity_id, None)
        self._lights = lights
        self._owner = owner
        if self._unsub_states:
            self._unsub_states()
            self._unsub_states = None
        if owner:
            self._unsub_states = async_track_state_change_event(
                self.hass, list(owner), self._on_state
            )
        return True

    def _owner_of(self, entity_id: str) -> dict[str, Any] | None:
        cycle_id = self._owner.get(entity_id)
        return next((c for c in self.cycles if c["id"] == cycle_id), None)

    # ------------------------------------------------------------ the bulb behind a light

    def bulb(self, entity_id: str, own: dict[str, Any]) -> bulb_list.Bulb:
        if given := own.get(entity_id):
            return bulb_list.Bulb("", given["min_lm"], given["max_lm"], "you")
        entry = er.async_get(self.hass).async_get(entity_id)
        device = (
            dr.async_get(self.hass).async_get(entry.device_id)
            if entry and entry.device_id
            else None
        )
        if device:
            found = bulb_list.find(
                self._bulbs, device.manufacturer, device.model_id, device.model, device.name
            )
            if found:
                return found
        return bulb_list.UNKNOWN

    def _one_fade_at_a_time(self, entity_id: str) -> bool:
        """IKEA bulbs do only one of the two when brightness and colour fade together.

        The other one then stays where it was, which looks like a change by hand.
        """
        entry = er.async_get(self.hass).async_get(entity_id)
        device = (
            dr.async_get(self.hass).async_get(entry.device_id)
            if entry and entry.device_id
            else None
        )
        return device is not None and bulb_list.is_ikea(
            device.manufacturer, device.model_id, device.model
        )

    def bulbs_for(self, target: dict[str, Any], own: dict[str, Any]) -> list[dict[str, Any]]:
        out = []
        for entity_id in self.expand(target):
            state = self.hass.states.get(entity_id)
            modes = (state.attributes.get("supported_color_modes") if state else None) or []
            out.append(
                {
                    "entity_id": entity_id,
                    "name": state.name if state else entity_id,
                    **bulb_list.as_dict(self.bulb(entity_id, own)),
                    "white": any(m in modes for m in ("color_temp", "hs", "xy", "rgb", "rgbw", "rgbww")),
                }
            )
        return out

    # ------------------------------------------------------------ the curve now

    def sun_times(self, day: date) -> tuple[float | None, float | None]:
        if day not in self._sun_cache:
            if len(self._sun_cache) > 30:
                self._sun_cache.clear()

            def minutes(event: str) -> float | None:
                at = get_astral_event_date(self.hass, event, day)
                if at is None:
                    return None
                local = dt_util.as_local(at)
                return (local.date() - day).days * 1440 + local.hour * 60 + local.minute

            self._sun_cache[day] = (minutes("sunrise"), minutes("sunset"))
        return self._sun_cache[day]

    def _stops(self, cycle: dict[str, Any], now: datetime) -> list[Stop]:
        config = self.hass.config
        key = (
            dt_util.as_local(now).date(),
            config.latitude,
            config.longitude,
            config.time_zone,
        )
        cached = self._timelines.get(cycle["id"])
        if cached and cached[0] == key:
            return cached[1]
        if cached and cached[0][1:] != key[1:]:
            self._sun_cache.clear()
        stops = timeline(cycle, now, dt_util.get_default_time_zone(), self.sun_times)
        self._timelines[cycle["id"]] = (key, stops)
        return stops

    def _want(self, cycle: dict[str, Any], entity_id: str, now: datetime) -> Want | None:
        value = value_at(self._stops(cycle, now), now.timestamp(), cycle["fade"])
        if value is None:
            return None
        v, k = value
        if v < 0.05:
            return Want(False)
        if cycle["unit"] == UNIT_LUMEN:
            brightness = bulb_list.brightness_for_lumen(self.bulb(entity_id, cycle["bulbs"]), v)
        else:
            brightness = bulb_list.brightness_for_percent(v)
        state = self.hass.states.get(entity_id)
        attrs = state.attributes if state else {}
        modes = attrs.get("supported_color_modes") or []
        if modes and all(m in ("onoff", "unknown") for m in modes):
            return Want(True)
        kelvin = None
        if cycle["use_color"] and any(
            m in modes for m in ("color_temp", "hs", "xy", "rgb", "rgbw", "rgbww")
        ):
            low = attrs.get("min_color_temp_kelvin") or 2000
            high = attrs.get("max_color_temp_kelvin") or 6500
            kelvin = round(min(max(k, low), high))
        return Want(True, brightness, kelvin)

    @staticmethod
    def _report(state: State | None) -> Report | None:
        """What the state says, or None if the light can't be reached."""
        if state is None or state.state not in (STATE_ON, STATE_OFF):
            return None
        if state.state == STATE_OFF:
            return Report(False)
        a = state.attributes
        xy = a.get("xy_color")
        kelvin = a.get("color_temp_kelvin")
        return Report(
            True,
            a.get("brightness"),
            kelvin if a.get("color_mode") in (None, "color_temp") else None,
            (float(xy[0]), float(xy[1])) if xy else None,
        )

    # ------------------------------------------------------------ keeping lights on the curve

    @callback
    def _on_tick(self, _now: datetime) -> None:
        self._run()
        minute = dt_util.utcnow().minute
        if minute != self._minute:
            self._minute = minute
            # members of groups can change without a registry update
            self.refresh_lights()
            self._notify()

    @callback
    def _run(self) -> None:
        if not self._running:
            return
        for i, entity_id in enumerate(list(self._owner)):
            if i == 0:
                self._apply(entity_id)
            elif entity_id not in self._queued:
                self._queued[entity_id] = async_call_later(
                    self.hass, i * SPREAD, self._queue_run(entity_id)
                )

    def _queue_run(self, entity_id: str) -> Callable[[datetime], None]:
        @callback
        def run(_now: datetime) -> None:
            self._queued.pop(entity_id, None)
            self._apply(entity_id)

        return run

    @callback
    def _apply(self, entity_id: str) -> None:
        """Send a light what its cycle wants, if anything.

        Everything is looked up and checked here, and the call is made in the same go without
        waiting for anything in between: a change by hand can't slip in after the check.
        """
        cycle = self._owner_of(entity_id)
        if cycle is None or not self._running:
            return
        now_dt = dt_util.utcnow()
        now = now_dt.timestamp()
        report = self._report(self.hass.states.get(entity_id))
        if report is None:
            return
        if pause := self.pauses.get(entity_id):
            if now < pause["until"]:
                return
            del self.pauses[entity_id]
            self._last.pop(entity_id, None)
            self._reset(entity_id)
            self._save()
            self._notify()

        want = self._want(cycle, entity_id, now_dt)
        if want is None:
            return
        tracker = self._trackers.get(entity_id)
        if tracker is None:
            first = entity_id not in self._seen
            self._seen.add(entity_id)
            if first and self._changed_while_away(entity_id, report):
                self._pause(cycle, entity_id, "away", report)
                return
            tracker = self._trackers[entity_id] = LightTracker(self._odd.get(entity_id, 0.0))
        if tracker.busy(now):
            return

        if tracker.check(report, now) is Verdict.HAND:
            self._by_hand(cycle, entity_id, report, "report")
            return

        sent = tracker.sent
        if not want.on:
            if not report.on:
                tracker.assume(want, report, now)
                self._remember(entity_id, want)
                return
            if not cycle["turn_on"] and (sent is None or not sent.on):
                return  # somebody has it on while the cycle is dark: theirs
        elif not report.on and not cycle["turn_on"]:
            self._reset(entity_id)
            self._last.pop(entity_id, None)
            return
        elif sent is None and matches(report, want):
            tracker.assume(want, report, now)
            self._remember(entity_id, want)
            return
        elif sent is not None and sent.on and report.on:
            close = self._close(sent, want)
            if close and tracker.retries == 0:
                return
            if now - tracker.sent_at < MIN_INTERVAL and not self._far(sent, want):
                return
        if sent == want and tracker.retries:
            if tracker.retries > MAX_RETRIES or now - tracker.sent_at < 60 * tracker.retries:
                return
        self._send(entity_id, tracker, want, report, now)

    @staticmethod
    def _close(a: Want, b: Want) -> bool:
        if a.on != b.on or (a.brightness is None) != (b.brightness is None):
            return False
        if a.brightness is not None and b.brightness is not None:
            # the very ends of the curve count even if the step is small
            if a.brightness != b.brightness and b.brightness in (1, 255):
                return False
            if abs(a.brightness - b.brightness) >= STEP_BRIGHTNESS:
                return False
        if (a.kelvin is None) != (b.kelvin is None):
            return False
        return a.kelvin is None or abs(a.kelvin - b.kelvin) < STEP_KELVIN

    @staticmethod
    def _far(a: Want, b: Want) -> bool:
        """A jump, not a step of the fade: a curve that was just edited, or a hold."""
        return a.on != b.on or abs((a.brightness or 0) - (b.brightness or 0)) > 12

    def _changed_while_away(self, entity_id: str, report: Report) -> bool:
        last = self._last.get(entity_id)
        if last is None:
            return False
        if entity_id in self._odd and report.on == last["on"]:
            return False
        return not matches(report, Want(last["on"], last.get("brightness"), last.get("kelvin")))

    def _remember(self, entity_id: str, want: Want) -> None:
        self._last[entity_id] = {
            "on": want.on,
            "brightness": want.brightness,
            "kelvin": want.kelvin,
        }
        self._save()

    @callback
    def _send(
        self, entity_id: str, tracker: LightTracker, want: Want, report: Report, now: float
    ) -> None:
        jump = (
            tracker.sent is None
            or report.on != want.on
            or self._far(Want(True, report.brightness), want)
        )
        fade = FADE_JUMP if jump else FADE_STEP
        data: dict[str, Any] = {ATTR_ENTITY_ID: entity_id}
        state = self.hass.states.get(entity_id)
        if state and state.attributes.get("supported_features", 0) & 32:  # it can fade
            data["transition"] = fade
        if want.on:
            if want.brightness is not None:
                data["brightness"] = want.brightness
            if want.kelvin is not None:
                data["color_temp_kelvin"] = want.kelvin
            if len(data.keys() & {"transition", "brightness", "color_temp_kelvin"}) == 3:
                if self._one_fade_at_a_time(entity_id):
                    data["transition"] = 0  # and not left out: a default fade could apply
        context = Context()
        self._contexts.append(context.id)
        tracker.command(want, report, now, fade)
        self._remember(entity_id, want)
        self._watch(entity_id, tracker)
        self.hass.async_create_task(
            self._async_call(entity_id, SERVICE_TURN_ON if want.on else SERVICE_TURN_OFF, data, context),
            f"{DOMAIN} {entity_id}",
        )

    async def _async_call(
        self, entity_id: str, service: str, data: dict[str, Any], context: Context
    ) -> None:
        try:
            await self.hass.services.async_call(LIGHT, service, data, blocking=True, context=context)
        except (HomeAssistantError, vol.Invalid) as err:
            _LOGGER.warning("%s didn't take its light cycle: %s", entity_id, err)

    @callback
    def _watch(self, entity_id: str, tracker: LightTracker) -> None:
        """Look at the light again when the fade is over."""
        if unsub := self._settling.pop(entity_id, None):
            unsub()

        @callback
        def settle(_now: datetime) -> None:
            self._settling.pop(entity_id, None)
            if self._trackers.get(entity_id) is not tracker or entity_id in self.pauses:
                return
            cycle = self._owner_of(entity_id)
            report = self._report(self.hass.states.get(entity_id))
            if cycle is None or report is None:
                self._reset(entity_id)
                return
            verdict = tracker.settle(report, dt_util.utcnow().timestamp())
            stuck = (
                verdict is Verdict.RETRY
                and entity_id in self._suspects
                and tracker.sent is not None
                and tracker.sent.on == report.on
            )
            # stuck: still where it went by itself the last time, so it had nothing to report
            if verdict is Verdict.HAND or stuck:
                self._by_hand(cycle, entity_id, report, "settle")
            else:
                self._apply(entity_id)

        delay = max(0.0, tracker.settles_at - dt_util.utcnow().timestamp())
        self._settling[entity_id] = async_call_later(self.hass, delay, settle)

    # ------------------------------------------------------------ changes made by hand

    @callback
    def _on_call(self, event: Event) -> None:
        """Somebody asks for a light: the app, an automation, Apple Home, a voice assistant.

        This comes before the light does anything, so nothing of ours gets in between.
        """
        if event.data.get(ATTR_DOMAIN) != LIGHT or event.context.id in self._contexts:
            return
        service = event.data.get(ATTR_SERVICE)
        if service not in (SERVICE_TURN_ON, SERVICE_TURN_OFF, SERVICE_TOGGLE) or not self._owner:
            return
        data = event.data.get(ATTR_SERVICE_DATA) or {}
        ids = data.get(ATTR_ENTITY_ID)
        if ids == "all" or ids == ["all"]:
            lights = list(self._owner)
        else:
            lights = [e for e in self.expand(data) if e in self._owner]
        if event.context.parent_id:
            source = "automation"
        elif event.context.user_id:
            source = "person"
        else:
            source = "other"  # HomeKit Bridge and other integrations don't say who
        details = set(data) - {"entity_id", "area_id", "device_id", "floor_id", "label_id", "transition"}
        for entity_id in lights:
            cycle = self._owner_of(entity_id)
            if cycle is None:
                continue
            state = self.hass.states.get(entity_id)
            is_on = state is not None and state.state == STATE_ON
            tracker = self._trackers.get(entity_id)
            sent = tracker.sent if tracker else None
            if service == SERVICE_TURN_ON and not details:
                if is_on and (sent is None or sent.on) and entity_id not in self.pauses:
                    continue  # on already: nothing changes
                if not is_on and not cycle["turn_on"]:
                    continue  # the cycle takes over a light that is switched on
            if service == SERVICE_TURN_OFF:
                if not cycle["turn_on"]:
                    continue  # off is off; the next time it's on, the cycle is back
                if not is_on and (sent is None or not sent.on) and entity_id not in self.pauses:
                    continue
            if service == SERVICE_TOGGLE and not cycle["turn_on"] and not details:
                continue
            self._pause(cycle, entity_id, source)

    @callback
    def _on_state(self, event: Event[EventStateChangedData]) -> None:
        entity_id = event.data["entity_id"]
        cycle = self._owner_of(entity_id)
        if cycle is None or not self._running:
            return
        old = self._report(event.data["old_state"])
        new = self._report(event.data["new_state"])
        if new is None:
            return
        if old is None:
            # it was unreachable, or had its power cut: put it back on the curve
            if entity_id not in self.pauses:
                if self._trackers.get(entity_id):
                    self._last.pop(entity_id, None)
                self._reset(entity_id)
                self._apply(entity_id)
            return

        if not cycle["turn_on"]:
            tracker = self._trackers.get(entity_id)
            ours = tracker is not None and tracker.sent is not None
            if old.on and not new.on and not (ours and not tracker.sent.on):
                # switched off: the next time it's on, the cycle takes it again
                self.pauses.pop(entity_id, None)
                self._last.pop(entity_id, None)
                self._reset(entity_id)
                self._save()
                self._notify()
                return
            if not old.on and new.on and entity_id not in self.pauses:
                self._last.pop(entity_id, None)
                self._reset(entity_id)
                self._apply(entity_id)
                return

        if entity_id in self.pauses:
            if not same(old, new, cycle["use_color"]):
                self._pause(cycle, entity_id, "again", new)
            return
        tracker = self._trackers.get(entity_id)
        if tracker is None:
            if not same(old, new, cycle["use_color"]):
                self._pause(cycle, entity_id, "early", new)
            return
        if tracker.judge(new, dt_util.utcnow().timestamp()) is Verdict.HAND:
            self._by_hand(cycle, entity_id, new, "report")

    @callback
    def _by_hand(self, cycle: dict[str, Any], entity_id: str, report: Report, why: str) -> None:
        if not cycle["turn_on"] and not report.on:
            self._last.pop(entity_id, None)
            self._reset(entity_id)
            return
        tracker = self._trackers.get(entity_id)
        now = dt_util.utcnow().timestamp()
        # on its first command, soon after it, and still on (or off) as asked
        odd = (
            tracker is not None
            and tracker.sent is not None
            and tracker.commands == 1
            and tracker.sent.on == report.on
            and now - tracker.sent_at <= ODD_WITHIN
        )
        if odd and entity_id in self._suspects:
            # somebody gave it back to the cycle, and it did the same again: it's the light
            self._suspects.discard(entity_id)
            self._odd[entity_id] = now - tracker.sent_at + ODD_MARGIN
            tracker.learn(self._odd[entity_id], report)
            _LOGGER.info(
                "%s doesn't do exactly what it's asked: sent %s, it became %s. "
                "Taking that as its answer from now on",
                entity_id,
                tracker.sent,
                report,
            )
            self._save()
            self._notify()
            return
        self._pause(cycle, entity_id, why, report, odd)

    @callback
    def _pause(
        self,
        cycle: dict[str, Any],
        entity_id: str,
        why: str,
        got: Report | None = None,
        odd: bool = False,
    ) -> None:
        """Leave a light alone for a while, and keep why, so the card can tell."""
        now = dt_util.utcnow()
        until = self._pause_until(cycle, now)
        pause = {"until": until, "since": now.timestamp(), "why": why}
        if why == "again":
            # what started it says more than what came after
            pause = {**self.pauses[entity_id], "until": until, "since": now.timestamp()}
        elif why in ("report", "settle", "away"):
            tracker = self._trackers.get(entity_id)
            if tracker and tracker.sent:
                sent = tracker.sent
                pause["sent"] = {
                    "on": sent.on, "brightness": sent.brightness, "kelvin": sent.kelvin
                }
            elif entity_id in self._last:
                pause["sent"] = dict(self._last[entity_id])
            if got is not None:
                pause["got"] = {
                    "on": got.on,
                    "brightness": got.brightness,
                    "kelvin": got.kelvin,
                    "color": got.on and got.kelvin is None and got.xy is not None,
                }
        if odd:
            pause["odd"] = True
        if why != "again":
            self._suspects.discard(entity_id)
        self.pauses[entity_id] = pause
        self._last.pop(entity_id, None)
        self._reset(entity_id)
        if unsub := self._queued.pop(entity_id, None):
            unsub()
        _LOGGER.debug(
            "Leaving %s alone until %s: %s", entity_id, dt_util.utc_from_timestamp(until), pause
        )
        self._save()
        self._notify()

    def _pause_until(self, cycle: dict[str, Any], now: datetime) -> float:
        at = now.timestamp()
        if cycle["on_manual"] == ON_MANUAL_AFTER:
            return at + cycle["manual_minutes"] * 60
        if cycle["on_manual"] == ON_MANUAL_TOMORROW:
            local = dt_util.as_local(now)
            morning = local.replace(hour=MORNING, minute=0, second=0, microsecond=0)
            if morning.timestamp() <= at + MIN_PAUSE:
                morning += timedelta(days=1)
            return morning.timestamp()
        stop = next_stop(self._stops(cycle, now), at + MIN_PAUSE)
        return stop.at if stop else at + 86400

    # ------------------------------------------------------------ what the card shows

    def target_names(self, target: dict[str, Any]) -> list[str]:
        def ids(key: str) -> list[str]:
            value = target.get(key) or []
            return [value] if isinstance(value, str) else list(value)

        names: list[str] = []
        floors, areas = fr.async_get(self.hass), ar.async_get(self.hass)
        devices, labels = dr.async_get(self.hass), lr.async_get(self.hass)
        names += [f.name if (f := floors.async_get_floor(i)) else i for i in ids("floor_id")]
        names += [a.name if (a := areas.async_get_area(i)) else i for i in ids("area_id")]
        names += [
            (d.name_by_user or d.name or i) if (d := devices.async_get(i)) else i
            for i in ids("device_id")
        ]
        names += [s.name if (s := self.hass.states.get(i)) else i for i in ids("entity_id")]
        names += [n.name if (n := labels.async_get_label(i)) else i for i in ids("label_id")]
        return names

    def _view(self, cycle: dict[str, Any], now: datetime, midnight: float) -> dict[str, Any]:
        at = now.timestamp()
        stops = self._stops(cycle, now)
        value = value_at(stops, at, cycle["fade"])
        following = next_stop(stops, at)
        lights = self._lights.get(cycle["id"], [])
        curve = [{"t": (s.at - midnight) / 60, "v": s.v, "k": s.k} for s in stops]
        first = max((i for i, p in enumerate(curve) if p["t"] <= 0), default=0)
        last = min((i for i, p in enumerate(curve) if p["t"] >= 1440), default=len(curve) - 1)
        paused = [
            {
                "entity_id": e,
                "name": s.name if (s := self.hass.states.get(e)) else e,
                **self.pauses[e],
            }
            for e in lights
            if e in self.pauses and self._owner.get(e) == cycle["id"]
        ]
        elsewhere = sorted(
            {
                other["name"]
                for e in lights
                if cycle["enabled"]
                and self._owner.get(e) not in (None, cycle["id"])
                and (other := self._owner_of(e))
            }
        )
        return {
            **cycle,
            "lights": len(lights),
            "target_names": self.target_names(cycle["target"]),
            "days": group_for(cycle, dt_util.as_local(now).date())["days"],
            "curve": curve[first : last + 1],
            "now": {"v": value[0], "k": value[1]} if value else None,
            "next": (
                {"at": following.at, "v": following.v, "k": following.k} if following else None
            ),
            "paused": paused,
            "shared_with": elsewhere,
            "top": self._top(cycle),
        }

    def _top(self, cycle: dict[str, Any]) -> float:
        """The top of the brightness axis."""
        if cycle["unit"] != UNIT_LUMEN:
            return 100
        bulbs = [self.bulb(e, cycle["bulbs"]).max_lm for e in self._lights.get(cycle["id"], [])]
        points = [p["v"] for g in cycle["groups"] for p in g["points"]]
        return max(100, math.floor(max(bulbs, default=800) / 100) * 100, *points)

    def snapshot(self) -> dict[str, Any]:
        now = dt_util.utcnow()
        local = dt_util.as_local(now)
        midnight = dt_util.start_of_local_day(local)
        sunrise, sunset = self.sun_times(local.date())
        location, elevation = get_astral_location(self.hass)
        return {
            "auto": self.auto,
            "now": now.timestamp(),
            "minute": local.hour * 60 + local.minute,
            "sun": {
                "rise": sunrise,
                "set": sunset,
                "height": [
                    round(
                        location.solar_elevation(midnight + timedelta(minutes=m), elevation), 1
                    )
                    for m in range(0, 1441, 15)
                ],
            },
            "cycles": [self._view(c, now, midnight.timestamp()) for c in self.cycles],
            "new_cycle": new_cycle(),
            "recommended": RECOMMENDED,
            "outdoor": OUTDOOR,
        }
