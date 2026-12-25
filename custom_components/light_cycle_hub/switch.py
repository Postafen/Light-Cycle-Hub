"""The Auto lighting switch: every cycle on or off, for dashboards, automations and voice."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import DOMAIN
from .hub import Hub


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry[Hub], async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    async_add_entities([AutoLightingSwitch(entry.runtime_data)])


class AutoLightingSwitch(SwitchEntity):
    """On: lights follow their cycles. Off: they stay as they are."""

    _attr_should_poll = False
    _attr_name = "Auto lighting"
    _attr_unique_id = f"{DOMAIN}_auto_lighting"

    def __init__(self, hub: Hub) -> None:
        self._hub = hub

    @property
    def is_on(self) -> bool:
        return self._hub.auto

    @property
    def icon(self) -> str:
        return "mdi:lightbulb-auto" if self.is_on else "mdi:lightbulb-auto-outline"

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._hub.add_listener(self.async_write_ha_state))

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self._hub.async_set_auto(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self._hub.async_set_auto(False)
