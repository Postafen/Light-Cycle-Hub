"""Websocket commands the card uses."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN
from .hub import Hub, HubError


def _hub(hass: HomeAssistant) -> Hub | None:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0].runtime_data if entries else None


@callback
def async_register_websocket(hass: HomeAssistant) -> None:
    for command in (ws_subscribe, ws_save, ws_delete, ws_enable, ws_auto, ws_resume, ws_bulbs):
        websocket_api.async_register_command(hass, command)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@callback
def ws_subscribe(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Stream the cycles to a card."""
    hub = _hub(hass)
    if hub is None:
        connection.send_error(msg["id"], "not_loaded", "Light Cycle Hub isn't set up")
        return
    pending: list[Any] = [None]

    @callback
    def send() -> None:
        pending[0] = None
        connection.send_message(websocket_api.event_message(msg["id"], hub.snapshot()))

    @callback
    def changed() -> None:
        # bundle a burst of changes into one message
        if pending[0] is None:
            pending[0] = hass.loop.call_soon(send)

    remove = hub.add_listener(changed)

    @callback
    def unsubscribe() -> None:
        remove()
        if pending[0]:
            pending[0].cancel()

    connection.subscriptions[msg["id"]] = unsubscribe
    connection.send_result(msg["id"])
    send()


def _with_hub(func: Callable[[Hub, dict[str, Any]], Awaitable[Any]]) -> Any:
    """Run a command on the hub and turn its errors into websocket errors."""

    @websocket_api.async_response
    async def handler(
        hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
    ) -> None:
        hub = _hub(hass)
        if hub is None:
            connection.send_error(msg["id"], "not_loaded", "Light Cycle Hub isn't set up")
            return
        try:
            result = await func(hub, msg)
        except HubError as err:
            connection.send_error(msg["id"], "failed", str(err))
            return
        connection.send_result(msg["id"], result)

    return handler


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/save", vol.Required("cycle"): dict}
)
@_with_hub
async def ws_save(hub: Hub, msg: dict[str, Any]) -> Any:
    return await hub.async_save_cycle(msg["cycle"])


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/delete", vol.Required("cycle_id"): str}
)
@_with_hub
async def ws_delete(hub: Hub, msg: dict[str, Any]) -> Any:
    await hub.async_delete_cycle(msg["cycle_id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/enable",
        vol.Required("cycle_id"): str,
        vol.Required("enabled"): bool,
    }
)
@_with_hub
async def ws_enable(hub: Hub, msg: dict[str, Any]) -> Any:
    await hub.async_enable(msg["cycle_id"], msg["enabled"])


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/auto", vol.Required("on"): bool}
)
@_with_hub
async def ws_auto(hub: Hub, msg: dict[str, Any]) -> Any:
    await hub.async_set_auto(msg["on"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/resume",
        vol.Required("cycle_id"): str,
        vol.Optional("entity_id"): str,
    }
)
@_with_hub
async def ws_resume(hub: Hub, msg: dict[str, Any]) -> Any:
    await hub.async_resume(msg["cycle_id"], [msg["entity_id"]] if "entity_id" in msg else None)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/bulbs",
        vol.Required("target"): dict,
        vol.Optional("bulbs", default=dict): dict,
    }
)
@_with_hub
async def ws_bulbs(hub: Hub, msg: dict[str, Any]) -> Any:
    """The lights in a target, and how bright each one is."""
    return hub.bulbs_for(msg["target"], msg["bulbs"])
