"""The bulb list and lumen."""

import pytest

from custom_components.light_cycle_hub.bulbs import (
    Bulb,
    brightness_for_lumen,
    brightness_for_percent,
    find,
    load,
)

BULBS = load()


@pytest.mark.parametrize(
    ("texts", "highest"),
    [
        (("LCA001", "Hue color lamp"), 806),
        ((None, "Hue white lamp (LWA001)"), 806),
        (("9290022166", "Hue white and color ambiance E26/E27"), 806),  # Zigbee2MQTT
        (("TRADFRI bulb E27 WS opal 980lm",), 980),
        (("LED1545G12", "TRADFRI bulb E26/E27, white spectrum, globe, opal, 980 lm"), 980),
        (("KAJPLATS E27 WS globe 1055lm",), 1055),
        ((None, "KAJPLATS E99 new 1234 lm"), 1234),  # newer than the list
    ],
)
def test_finds_the_bulb(texts, highest):
    assert find(BULBS, None, *texts).max_lm == highest


def test_does_not_guess_other_makes():
    assert find(BULBS, "Somebody", "Lamp 800 lm") is None
    assert find(BULBS, None, None) is None


def test_every_bulb_makes_sense():
    assert len({id(b) for b in BULBS.values()}) > 240
    assert all(0 < b.min_lm < b.max_lm for b in BULBS.values())


def test_lumen_to_brightness():
    small, big = Bulb("", 8, 400, ""), Bulb("", 16, 1600, "")
    assert brightness_for_lumen(small, 400) == 255
    assert brightness_for_lumen(small, 900) == 255  # its limit
    assert brightness_for_lumen(big, 400) == pytest.approx(255 * 0.242, abs=2)
    assert brightness_for_lumen(big, 2) == 1
    assert brightness_for_percent(0.2) == 1
    assert brightness_for_percent(100) == 255
