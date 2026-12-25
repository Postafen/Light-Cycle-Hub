"""Shared fixtures: a hub with a cycle, and lights that behave like real ones."""

from __future__ import annotations

from datetime import datetime, timedelta
from unittest.mock import patch

from homeassistant.components.light import (
    DATA_COMPONENT,
    ColorMode,
    LightEntity,
    LightEntityFeature,
)
from homeassistant.core import Context
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed

DOMAIN = "light_cycle_hub"
pytest_plugins = "pytest_homeassistant_custom_component"


@pytest.fixture(autouse=True)
def _custom(enable_custom_integrations, hass):
    """The real frontend isn't in the test environment, so pretend it is there."""
    hass.config.components.add("frontend")
    yield


for _name in ("_async_serve_card", "add_extra_js_url", "remove_extra_js_url"):
    patch(f"custom_components.light_cycle_hub.{_name}").start()


class FakeLight(LightEntity):
    """A bulb. How it reports back can be chosen."""

    _attr_should_poll = False
    _attr_supported_color_modes = {ColorMode.COLOR_TEMP}
    _attr_color_mode = ColorMode.COLOR_TEMP
    _attr_supported_features = LightEntityFeature.TRANSITION
    _attr_min_color_temp_kelvin = 2200
    _attr_max_color_temp_kelvin = 6500

    def __init__(self, name="bulb", on=False, reports=True) -> None:
        self._attr_name = name
        self._attr_is_on = on
        self._attr_brightness = 128 if on else None
        self._attr_color_temp_kelvin = 3000 if on else None
        self.reports = reports  # whether it answers our commands at once
        self.calls: list[dict] = []

    async def async_turn_on(self, **kwargs) -> None:
        self.calls.append({"on": True, **kwargs})
        if self.reports:
            self._attr_is_on = True
            self._attr_brightness = kwargs.get("brightness", self._attr_brightness or 255)
            self._attr_color_temp_kelvin = kwargs.get(
                "color_temp_kelvin", self._attr_color_temp_kelvin or 2700
            )
            self.async_write_ha_state()

    async def async_turn_off(self, **kwargs) -> None:
        self.calls.append({"on": False, **kwargs})
        if self.reports:
            self._attr_is_on = False
            self.async_write_ha_state()

    def from_outside(self, **attrs) -> None:
        """The bulb was changed without Home Assistant: a wall remote, the maker's own app."""
        for key, value in attrs.items():
            setattr(self, f"_attr_{key}", value)
        self.async_set_context(None)
        self._context = None
        self.async_write_ha_state()

    def right_after_ours(self, **attrs) -> None:
        """The same within 5 seconds of a command, when Home Assistant still adds our context."""
        for key, value in attrs.items():
            setattr(self, f"_attr_{key}", value)
        self.async_write_ha_state()


def point(at: str, v: float, k: int = 3000) -> dict:
    """'07:30', 'sunset', 'sunset-30' or 'sunrise+15'."""
    for event in ("sunrise", "sunset"):
        if at.startswith(event):
            return {"at": event, "minutes": int(at[len(event) :] or 0), "v": v, "k": k}
    h, m = at.split(":")
    return {"at": "time", "minutes": int(h) * 60 + int(m), "v": v, "k": k}


def cycle(*points: dict, entity="light.bulb", **options) -> dict:
    return {
        "name": "Test",
        "target": {"entity_id": [entity] if isinstance(entity, str) else entity},
        "groups": [{"days": [0, 1, 2, 3, 4, 5, 6], "points": list(points)}],
        **options,
    }


class World:
    """A little home whose clock the test moves."""

    def __init__(self, hass, freezer) -> None:
        self.hass = hass
        self.freezer = freezer
        self.hub = None

    def at(self, clock: str, day: str = "2026-03-02") -> None:
        """Set the clock, without letting anything run."""
        local = datetime.fromisoformat(f"{day}T{clock}").replace(
            tzinfo=dt_util.get_default_time_zone()
        )
        self.freezer.move_to(local)

    async def add(self, *lights: LightEntity) -> None:
        assert await async_setup_component(self.hass, "light", {})
        await self.hass.data[DATA_COMPONENT].async_add_entities(lights)
        await self.hass.async_block_till_done()

    async def start(self, *cycles: dict) -> None:
        entry = MockConfigEntry(domain=DOMAIN, title="Light Cycle Hub")
        entry.add_to_hass(self.hass)
        assert await self.hass.config_entries.async_setup(entry.entry_id)
        await self.hass.async_block_till_done()
        self.entry = entry
        self.hub = entry.runtime_data
        for c in cycles:
            await self.hub.async_save_cycle(c)
        await self.hass.async_block_till_done()

    async def pass_time(self, seconds: float, step: float = 5) -> None:
        """Let time go by in steps, so timers run about when they should."""
        while seconds > 0:
            self.freezer.tick(timedelta(seconds=min(step, seconds)))
            seconds -= step
            async_fire_time_changed(self.hass)
            await self.hass.async_block_till_done()

    async def call(self, service: str, entity="light.bulb", **data) -> None:
        """Somebody else's call, with a context of their own."""
        await self.hass.services.async_call(
            "light", service, {"entity_id": entity, **data}, blocking=True, context=Context()
        )
        await self.hass.async_block_till_done()

    def state(self, entity="light.bulb"):
        return self.hass.states.get(entity)

    def paused(self, entity="light.bulb") -> bool:
        return entity in self.hub.pauses


@pytest.fixture
async def world(hass, freezer):
    await hass.config.async_set_time_zone("Europe/Prague")
    hass.config.latitude, hass.config.longitude = 50.0, 15.0
    w = World(hass, freezer)
    w.at("12:00")
    yield w
