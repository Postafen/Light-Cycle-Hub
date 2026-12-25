"""What the card talks to."""

from custom_components.light_cycle_hub.curve import new_cycle

from .conftest import DOMAIN, FakeLight, cycle, point


async def test_card_flow(world, hass_ws_client):
    await world.add(FakeLight())
    await world.start()
    ws = await hass_ws_client(world.hass)

    async def ask(kind, **data):
        await ws.send_json_auto_id({"type": f"{DOMAIN}/{kind}", **data})
        while True:
            msg = await ws.receive_json()
            if msg["type"] == "result":
                return msg

    await ws.send_json_auto_id({"type": f"{DOMAIN}/subscribe"})
    assert (await ws.receive_json())["success"]
    first = (await ws.receive_json())["event"]
    assert first["cycles"] == [] and len(first["sun"]["height"]) == 97
    assert first["sun"]["rise"] < 720 < first["sun"]["set"]

    draft = {**new_cycle(), "name": "Mine", "target": {"entity_id": ["light.bulb"]}}
    saved = (await ask("save", cycle=draft))["result"]
    assert saved["id"]
    view = world.hub.snapshot()["cycles"][0]
    assert view["now"]["v"] == 100 and view["target_names"] == ["bulb"]
    assert view["curve"][0]["t"] <= 0 and view["curve"][-1]["t"] >= 1440

    assert not (await ask("save", cycle={**draft, "groups": []}))["success"]
    bulbs = (await ask("bulbs", target=draft["target"]))["result"]
    assert bulbs[0]["source"] == "unknown" and bulbs[0]["white"]

    await world.call("turn_off")
    assert world.hub.snapshot()["cycles"][0]["paused"][0]["entity_id"] == "light.bulb"
    assert (await ask("resume", cycle_id=saved["id"]))["success"]
    assert not world.paused()
    assert (await ask("enable", cycle_id=saved["id"], enabled=False))["success"]
    assert (await ask("delete", cycle_id=saved["id"]))["success"]
    assert not (await ask("delete", cycle_id=saved["id"]))["success"]


async def test_lumen_makes_different_bulbs_equally_bright(world):
    small, big = FakeLight("small"), FakeLight("big")
    await world.add(small, big)
    await world.start(
        cycle(
            point("08:00", 400), entity=["light.small", "light.big"], unit="lumen",
            bulbs={"light.small": {"min_lm": 4, "max_lm": 400}, "light.big": {"min_lm": 16, "max_lm": 1600}},
        )
    )
    await world.pass_time(20)
    assert small.brightness == 255 and 60 <= big.brightness <= 64
    assert world.hub.snapshot()["cycles"][0]["top"] == 1600


async def test_config_flow(world):
    hass = world.hass
    flow = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    done = await hass.config_entries.flow.async_configure(flow["flow_id"], {})
    assert done["type"] == "create_entry"
    again = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    assert again["type"] == "abort"
