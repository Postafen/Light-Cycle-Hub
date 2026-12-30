"""The cycle has to keep off a light that somebody has just changed. However it was changed."""

import random
from unittest.mock import patch

from homeassistant.components.light import ColorMode
from homeassistant.core import Context, CoreState
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.setup import async_setup_component
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from .conftest import DOMAIN, FakeLight, cycle, point

FADING = (point("08:00", 0, 2200), point("20:00", 100, 5000))  # 12:00 is about 33 %


async def running(world, light=None, **options):
    light = light or FakeLight()
    await world.add(light)
    await world.start(cycle(*FADING, **options))
    await world.pass_time(30)
    assert light.is_on and not world.paused()
    return light


async def test_follows_the_curve(world):
    light = await running(world)
    assert light.brightness == pytest.approx(85, abs=3)
    await world.pass_time(3600)
    assert light.brightness == pytest.approx(106, abs=4)
    assert not world.paused()
    # small steps, not a flood
    assert len(light.calls) < 30


@pytest.mark.parametrize(
    ("service", "data"),
    [
        ("turn_on", {"brightness": 20}),
        ("turn_on", {"brightness_pct": 34}),  # nearly what it is already
        ("turn_on", {"color_temp_kelvin": 2200}),
        ("turn_off", {}),
        ("toggle", {}),
    ],
)
async def test_a_call_from_anywhere_wins(world, service, data):
    light = await running(world)
    await world.call(service, **data)
    assert world.paused()
    before = len(light.calls)
    await world.pass_time(600)
    assert len(light.calls) == before


async def test_apple_home(world):
    """HomeKit Bridge makes a new context without a user, as in its accessories.py."""
    light = await running(world)
    for brightness in (60, 40, 25, 10):  # dragging the slider
        await world.hass.services.async_call(
            "light", "turn_on", {"entity_id": "light.bulb", "brightness_pct": brightness},
            blocking=True, context=Context(),
        )
        await world.pass_time(0.3, 0.3)
    await world.pass_time(900)
    assert light.brightness == round(25.5)
    assert world.paused()


async def test_the_real_homekit_bridge(world):
    """The same through Home Assistant's own HomeKit Bridge code."""
    pytest.importorskip("pyhap")
    from homeassistant.components.homekit.accessories import HomeDriver
    from homeassistant.components.homekit.iidmanager import AccessoryIIDStorage
    from homeassistant.components.homekit.type_lights import Light
    from pyhap.const import HAP_REPR_AID, HAP_REPR_CHARS, HAP_REPR_IID, HAP_REPR_VALUE

    light = await running(world)
    driver_code = "pyhap.accessory_driver."
    with (
        patch(driver_code + "AsyncZeroconf"),
        patch(driver_code + "AccessoryEncoder"),
        patch(driver_code + "AccessoryDriver.publish"),
        patch(driver_code + "AccessoryDriver.persist"),
    ):
        ids = AccessoryIIDStorage(world.hass, "")
        await ids.async_initialize()
        driver = HomeDriver(
            world.hass, "", "Test", "Test", ids,
            address="127.0.0.1", loop=world.hass.loop, pincode=b"123-45-678",
        )
        accessory = Light(world.hass, driver, "Bulb", "light.bulb", 1, None)
        driver.add_accessory(accessory)
        accessory.run()
        await world.hass.async_block_till_done()

        def slide(percent):
            driver.set_characteristics(
                {
                    HAP_REPR_CHARS: [
                        {
                            HAP_REPR_AID: accessory.aid,
                            HAP_REPR_IID: accessory.char_brightness.to_HAP()[HAP_REPR_IID],
                            HAP_REPR_VALUE: percent,
                        }
                    ]
                },
                "phone",
            )

        for percent in (70, 45, 12):
            slide(percent)
            await world.pass_time(0.2, 0.1)
        await world.pass_time(1, 0.1)  # the bridge collects changes for a moment
        assert world.paused()
        calls = len(light.calls)
        await world.pass_time(900)
        assert light.brightness == round(12 * 2.55) and len(light.calls) == calls


async def test_apple_home_in_the_middle_of_our_fade(world):
    light = await running(world)
    await world.hub.async_save_cycle({**world.hub.cycles[0], "groups": [
        {"days": list(range(7)), "points": [point("08:00", 90)]}]})
    assert light.calls[-1]["brightness"] == 230  # ours has only just gone out
    await world.call("turn_on", brightness=30)
    await world.pass_time(600)
    assert light.brightness == 30


async def test_changed_outside_home_assistant(world):
    light = await running(world)
    await world.pass_time(60)
    light.from_outside(brightness=200)
    await world.pass_time(300)
    assert world.paused() and light.brightness == 200


async def test_changed_outside_right_after_our_command(world):
    """Home Assistant then still puts our context on the light's state."""
    light = await running(world)
    await world.hub.async_resume()
    await world.pass_time(1, 1)
    light.right_after_ours(is_on=False)
    await world.pass_time(300)
    assert world.paused() and not light.is_on


async def test_changed_to_a_value_on_the_way_of_our_fade(world):
    light = FakeLight()
    await world.add(light)
    await world.start(cycle(point("08:00", 100)))
    assert light.brightness == 255
    light.right_after_ours(brightness=120)  # could be part of the fade; it isn't
    await world.pass_time(300)
    assert world.paused() and light.brightness == 120


async def test_a_light_that_reports_its_fade_is_not_a_change(world):
    light = FakeLight(reports=False)
    await world.add(light)
    await world.start(cycle(point("08:00", 80, 3000)))
    # comes on at its old brightness, fades, and ends a little off
    for brightness in (255, 90, 150, 202):
        light.from_outside(is_on=True, brightness=brightness, color_temp_kelvin=3010)
        await world.pass_time(1, 1)
    await world.pass_time(120)
    assert not world.paused()
    assert len(light.calls) == 1


async def test_a_white_reported_as_a_colour_is_not_a_change(world):
    light = await running(world)
    from custom_components.light_cycle_hub.control import kelvin_to_xy

    light._attr_supported_color_modes = {ColorMode.COLOR_TEMP, ColorMode.XY}
    light.from_outside(color_mode=ColorMode.XY, xy_color=kelvin_to_xy(light.color_temp_kelvin))
    await world.pass_time(5)
    assert not world.paused()
    light.from_outside(color_mode=ColorMode.XY, xy_color=(0.68, 0.31))  # red
    await world.pass_time(10)
    assert world.paused()


async def test_a_late_report_is_not_a_change(world):
    light = await running(world)
    old = light.brightness
    await world.pass_time(60)
    light.from_outside(brightness=old)
    await world.pass_time(60)
    assert not world.paused()


async def test_other_attributes_are_not_a_change(world):
    light = await running(world)
    light._attr_extra_state_attributes = {"linkquality": 120}
    light.from_outside()
    assert not world.paused()


async def test_asks_again_when_a_light_does_not_answer(world):
    light = FakeLight(reports=False)
    await world.add(light)
    await world.start(cycle(point("08:00", 80)))
    await world.pass_time(1200)
    assert 2 <= len(light.calls) <= 4
    assert not world.paused()


async def test_group_call_reaches_its_lights(world):
    light = FakeLight()
    other = FakeLight("other")
    assert await async_setup_component(
        world.hass, "light",
        {"light": {"platform": "group", "name": "Both", "entities": ["light.bulb", "light.other"]}},
    )
    await world.add(light, other)
    await world.hass.async_block_till_done()
    await world.start(cycle(*FADING, entity="light.both"))
    await world.pass_time(30)
    assert light.is_on and other.is_on and not world.hub.pauses
    await world.call("turn_off", "light.both")
    assert world.paused() and world.paused("light.other")
    await world.pass_time(120)
    assert not light.is_on


async def test_only_the_changed_light_is_left_alone(world):
    light, other = FakeLight(), FakeLight("other")
    await world.add(light, other)
    await world.start(cycle(*FADING, entity=["light.bulb", "light.other"]))
    await world.pass_time(30)
    await world.call("turn_on", brightness=5)
    was = other.brightness
    await world.pass_time(3600)
    assert light.brightness == 5 and other.brightness > was + 10


async def test_timer_between_the_change_and_the_news_of_it(world):
    """The state is already updated, but the hub's own timer comes before the event about it."""
    light = await running(world)
    await world.pass_time(120)
    light.from_outside(is_on=False)
    world.hub._run()  # nothing has been delivered yet
    await world.pass_time(300)
    assert world.paused() and not light.is_on


async def test_tells_why_a_light_is_paused(world, hass_admin_user):
    light = await running(world)

    def why():
        return world.hub.snapshot()["cycles"][0]["paused"][0]

    await world.call("turn_off")
    assert why()["why"] == "other"
    for context, expected in ((Context(user_id=hass_admin_user.id), "person"), (Context(parent_id="run"), "automation")):
        await world.hass.services.async_call(
            "light", "turn_on", {"entity_id": "light.bulb", "brightness": 9}, blocking=True, context=context
        )
        assert why()["why"] == expected
    await world.hub.async_resume()
    await world.pass_time(60)
    light.from_outside(brightness=200)
    await world.pass_time(5)
    assert why()["why"] == "report" and why()["got"]["brightness"] == 200
    assert why()["sent"]["brightness"] == pytest.approx(85, abs=4)
    light.from_outside(brightness=210)
    await world.pass_time(5)
    assert why()["why"] == "report"


class Stubborn(FakeLight):
    """Answers every command with a brightness, or a white, of its own."""

    own: dict = {"brightness": 200}

    async def async_turn_on(self, **kwargs) -> None:
        await super().async_turn_on(**{**kwargs, **self.own})


@pytest.mark.parametrize("own", [{"brightness": 200}, {"color_temp_kelvin": 2300}])
async def test_a_light_that_never_does_what_it_is_asked(world, own):
    light = Stubborn()
    light.own = own
    await world.add(light)
    await world.start(cycle(point("08:00", 40, 4000), point("20:00", 60, 4000)))
    await world.pass_time(30)
    paused = world.hub.snapshot()["cycles"][0]["paused"][0]
    assert paused["odd"] and paused["sent"]["kelvin"] == 4000
    await world.hub.async_resume()
    await world.pass_time(3600, 10)
    assert not world.paused() and len(light.calls) > 3
    # it is remembered, also after a restart
    await world.hass.config_entries.async_reload(world.entry.entry_id)
    world.hub = world.entry.runtime_data
    await world.pass_time(600, 10)
    assert not world.paused()
    # and a real change still counts
    calls = len(light.calls)
    await world.call("turn_on", brightness=20)
    assert world.paused()
    await world.hub.async_resume()
    await world.pass_time(60)
    light.from_outside(is_on=False)
    await world.pass_time(120)
    assert world.paused() and not light.is_on and len(light.calls) > calls


async def test_ikea_bulb_that_does_one_fade_at_a_time(world):
    """Asked to fade brightness and colour together, it leaves the colour as it was."""

    class Tradfri(FakeLight):
        _attr_unique_id = "tradfri"

        async def async_turn_on(self, **kwargs) -> None:
            if kwargs.get("transition") and "brightness" in kwargs:
                kwargs.pop("color_temp_kelvin", None)
            await super().async_turn_on(**kwargs)

    light = Tradfri(on=True)
    await world.add(light)
    zha = MockConfigEntry(domain="zha")
    zha.add_to_hass(world.hass)
    device = dr.async_get(world.hass).async_get_or_create(
        config_entry_id=zha.entry_id,
        identifiers={("zha", "bulb")},
        manufacturer="IKEA of Sweden",
        model="TRADFRI bulb E27 WS globe 1055lm",
    )
    registry = er.async_get(world.hass)
    entry = registry.async_get_or_create("light", "test", "tradfri", suggested_object_id="bulb")
    assert (entity_id := registry.async_get("light.bulb")) or entry
    registry.async_update_entity("light.bulb" if entity_id else entry.entity_id, device_id=device.id)
    await world.start(cycle(*FADING))
    await world.pass_time(3 * 3600, 10)
    assert not world.paused()
    assert light.color_temp_kelvin == pytest.approx(3830, abs=80)
    assert all(c["transition"] == 0 for c in light.calls)
    assert world.hub.bulb("light.bulb", {}).max_lm == 1055


async def test_a_light_that_corrects_itself_later(world):
    """It takes the command, and half a minute later reports what it really made of it."""
    light = FakeLight()
    await world.add(light)
    await world.start(cycle(point("08:00", 40)))
    await world.pass_time(30)
    light.from_outside(brightness=60)
    await world.pass_time(5)
    assert world.paused()
    await world.hub.async_resume()
    await world.pass_time(30)
    light.from_outside(brightness=60)
    await world.pass_time(300)
    assert not world.paused()
    light.from_outside(brightness=150)
    await world.pass_time(5)
    assert world.paused()


async def test_not_learned_from_people(world):
    """Only Resume, and then the same again, makes it the light's doing. Never on or off."""
    light = FakeLight()
    await world.add(light)
    await world.start(cycle(point("08:00", 100), on_manual="after", manual_minutes=10))
    for _ in range(3):
        light.right_after_ours(brightness=120)
        await world.pass_time(60)
        assert world.paused()
        await world.pass_time(550, 1)  # the pause ends by itself
        assert light.brightness == 255
    for _ in range(3):
        light.right_after_ours(is_on=False)
        await world.pass_time(20)
        assert world.paused()
        await world.hub.async_resume()
        await world.hass.async_block_till_done()
        assert light.is_on


# ---------------------------------------------------------------- when it takes over again


async def test_after_a_set_time_counted_from_the_last_change(world):
    light = await running(world, on_manual="after", manual_minutes=10)
    await world.call("turn_on", brightness=5)
    await world.pass_time(8 * 60)
    await world.call("turn_on", brightness=9)
    await world.pass_time(8 * 60)
    assert light.brightness == 9
    await world.pass_time(3 * 60)
    assert light.brightness > 80 and not world.paused()


async def test_until_the_next_point(world):
    light = FakeLight()
    await world.add(light)
    await world.start(cycle(point("08:00", 50), point("14:00", 60), point("20:00", 0)))
    await world.call("turn_on", brightness=5)
    await world.pass_time(7000, 60)
    assert light.brightness == 5
    await world.pass_time(600, 60)
    assert light.brightness > 140


async def test_a_change_just_before_a_point_is_not_undone_by_it(world):
    light = FakeLight()
    await world.add(light)
    await world.start(cycle(point("08:00", 50), point("12:03", 60), point("20:00", 0)))
    await world.call("turn_off")
    await world.pass_time(3600, 60)
    assert not light.is_on


async def test_until_tomorrow_is_the_morning(world):
    world.at("23:50")
    light = FakeLight()
    await world.add(light)
    await world.start(cycle(point("08:00", 50), on_manual="tomorrow"))
    await world.call("turn_on", brightness=5)
    await world.pass_time(4 * 3600, 60)
    assert light.brightness == 5
    await world.pass_time(900, 60)
    assert light.brightness == 128


async def test_resume(world):
    light = await running(world)
    await world.call("turn_off")
    await world.hass.services.async_call(DOMAIN, "resume", {"entity_id": "light.bulb"}, blocking=True)
    await world.hass.async_block_till_done()
    assert light.is_on and not world.paused()


# ---------------------------------------------------------------- restarts and power


async def test_a_pause_survives_a_restart(world):
    light = await running(world)
    await world.call("turn_off")
    await world.hass.config_entries.async_reload(world.entry.entry_id)
    world.hub = world.entry.runtime_data
    await world.pass_time(300)
    assert world.paused() and not light.is_on


async def test_changed_while_home_assistant_was_off(world):
    light = await running(world)
    assert await world.hass.config_entries.async_unload(world.entry.entry_id)
    light.from_outside(brightness=3)
    await world.hass.config_entries.async_setup(world.entry.entry_id)
    await world.hass.async_block_till_done()
    world.hub = world.entry.runtime_data
    await world.pass_time(300)
    assert light.brightness == 3


async def test_not_changed_while_home_assistant_was_off(world):
    light = await running(world)
    await world.hass.config_entries.async_reload(world.entry.entry_id)
    world.hub = world.entry.runtime_data
    await world.pass_time(1800, 30)
    assert light.brightness > 90 and not world.paused()


async def test_waits_for_home_assistant_to_start(world):
    light = FakeLight()
    await world.add(light)
    world.hass.set_state(CoreState.starting)
    await world.start(cycle(*FADING))
    await world.pass_time(60)
    assert not light.calls
    world.hass.set_state(CoreState.running)
    world.hass.bus.async_fire("homeassistant_started")
    await world.hass.async_block_till_done()
    assert light.is_on


async def test_power_cut_is_not_a_change(world):
    light = await running(world)
    light.from_outside(available=False)
    await world.pass_time(60)
    light.from_outside(available=True, is_on=True, brightness=255, color_temp_kelvin=2700)
    await world.hass.async_block_till_done()
    await world.pass_time(20)
    assert light.brightness < 100 and not world.paused()


# ---------------------------------------------------------------- turning on, or only adjusting


async def test_turns_off_at_zero_and_on_again(world):
    light = FakeLight(on=True)
    await world.add(light)
    await world.start(cycle(point("06:00", 0), point("12:10", 0), point("12:20", 50), fade=False))
    assert not light.is_on
    await world.pass_time(1300)
    assert light.brightness == 128 and not world.paused()


async def test_turned_on_by_hand_while_the_cycle_is_dark(world):
    light = FakeLight()
    await world.add(light)
    await world.start(cycle(point("06:00", 0), point("20:00", 50), fade=False))
    await world.call("turn_on")
    await world.pass_time(1800, 30)
    assert light.is_on


async def test_adjust_only_never_turns_a_light_on(world):
    light = FakeLight()
    await world.add(light)
    await world.start(cycle(*FADING, turn_on=False))
    await world.pass_time(600)
    assert not light.calls
    await world.call("turn_on")  # a wall switch, Apple Home: on, and nothing more
    await world.pass_time(30)
    assert light.brightness == pytest.approx(88, abs=5) and not world.paused()
    await world.call("turn_off")
    await world.pass_time(600)
    assert not light.is_on


async def test_adjust_only_respects_a_chosen_brightness(world):
    light = FakeLight()
    await world.add(light)
    await world.start(cycle(*FADING, turn_on=False))
    await world.call("turn_on", brightness=10)
    await world.pass_time(600)
    assert light.brightness == 10
    await world.call("turn_off")
    await world.call("turn_on")
    await world.pass_time(30)
    assert light.brightness > 80  # off and on again: back in the cycle


# ---------------------------------------------------------------- switches and overlaps


async def test_auto_lighting_off_leaves_everything(world):
    light = await running(world)
    await world.hass.services.async_call(
        "switch", "turn_off", {"entity_id": "switch.auto_lighting"}, blocking=True
    )
    before = len(light.calls)
    await world.pass_time(1800, 30)
    assert len(light.calls) == before
    await world.call("turn_off")
    await world.hass.services.async_call(
        "switch", "turn_on", {"entity_id": "switch.auto_lighting"}, blocking=True
    )
    await world.hass.async_block_till_done()
    assert light.is_on


async def test_two_cycles_do_not_fight_over_a_light(world):
    light = FakeLight()
    await world.add(light)
    await world.start(cycle(point("08:00", 20)), cycle(point("08:00", 90), name="Second"))
    await world.pass_time(600)
    assert light.brightness == 51 and len(light.calls) == 1
    assert world.hub.snapshot()["cycles"][1]["shared_with"] == ["Test"]


async def test_brightness_only_ignores_colour(world):
    light = await running(world, use_color=False)
    assert "color_temp_kelvin" not in light.calls[-1]
    light.from_outside(color_temp_kelvin=6000)
    await world.pass_time(60)
    assert not world.paused()


async def test_long_day_without_a_false_alarm(world):
    """A whole day of the recommended curve, and the light is never thought to be changed."""
    from custom_components.light_cycle_hub.curve import RECOMMENDED

    world.at("06:00")
    light = FakeLight()
    await world.add(light)
    await world.start(cycle(*[dict(p) for p in RECOMMENDED]))
    lit = []
    for _ in range(18 * 4):
        await world.pass_time(900, 10)
        assert not world.paused()
        lit.append(light.brightness if light.is_on else 0)
    assert max(lit) == 255 and lit[-1] == 0
    assert len(light.calls) < 500


@pytest.mark.parametrize("seed", range(60))
async def test_random_moments(world, seed):
    """Whatever the moment and the way, a change stays, and nothing else is taken for one."""
    rnd = random.Random(seed)
    light = FakeLight()
    await world.add(light)
    await world.start(cycle(*FADING, on_manual="after", manual_minutes=20))
    for _ in range(6):
        # part of the time right on top of one of our own commands
        calls = len(light.calls)
        for _ in range(60):
            await world.pass_time(rnd.choice([0.4, 1, 3]), 0.4)
            if len(light.calls) > calls and rnd.random() < 0.5:
                break
        assert not world.paused()
        chosen = rnd.choice([0, 3, 30, 140, 200, 255])
        how = rnd.choice(["call", "outside", "right_after"])
        if how == "call":
            if chosen:
                await world.call("turn_on", brightness=chosen)
            else:
                await world.call("turn_off")
        else:
            change = light.from_outside if how == "outside" else light.right_after_ours
            if chosen:
                change(is_on=True, brightness=chosen)
            else:
                change(is_on=False)
        calls = len(light.calls)
        await world.pass_time(19 * 60, 7)
        assert len(light.calls) == calls, (how, chosen)
        assert (light.brightness if light.is_on else 0) == chosen
        await world.pass_time(120, 7)
        assert light.is_on and not world.paused()
