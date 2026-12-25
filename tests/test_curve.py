"""Curves: values, day groups, sunrise and sunset points."""

from datetime import date, datetime
from zoneinfo import ZoneInfo

import pytest
import voluptuous as vol

from custom_components.light_cycle_hub.curve import (
    OUTDOOR,
    clean_cycle,
    new_cycle,
    resolve,
    timeline,
    value_at,
)

from .conftest import cycle, point

TZ = ZoneInfo("Europe/Prague")


def value(c, when, sun=(420.0, 1080.0), fade=True):
    now = datetime.fromisoformat(when).replace(tzinfo=TZ)
    stops = timeline(clean_cycle(c), now, TZ, lambda _day: sun)
    return value_at(stops, now.timestamp(), fade)


def test_new_cycle_is_valid_once_named():
    assert clean_cycle({**new_cycle(), "name": "A"})["id"]


def test_fade_and_hold():
    c = cycle(point("08:00", 0, 2000), point("10:00", 100, 4000))
    assert value(c, "2026-03-02T09:00") == (50, 3000)
    assert value(c, "2026-03-02T09:00", fade=False) == (0, 2000)
    assert value(c, "2026-03-02T10:00", fade=False) == (100, 4000)


def test_fades_across_midnight():
    c = cycle(point("06:00", 0), point("18:00", 100))
    assert value(c, "2026-03-02T00:00")[0] == pytest.approx(50)


def test_day_groups_and_the_night_between_them():
    c = cycle(point("12:00", 40))
    c["groups"] = [
        {"days": [0, 1, 2, 3, 4], "points": [point("12:00", 40)]},
        {"days": [5, 6], "points": [point("12:00", 80)]},
    ]
    assert value(c, "2026-03-06T12:00")[0] == 40  # Friday
    assert value(c, "2026-03-07T00:00")[0] == pytest.approx(60)  # halfway to Saturday
    assert value(c, "2026-03-07T12:00")[0] == 80


def test_daylight_saving_time():
    c = cycle(point("01:00", 0), point("05:00", 100))
    # 29 March 2026: 02:00 becomes 03:00, so the fade lasts three hours
    assert value(c, "2026-03-29T05:00")[0] == 100
    assert value(c, "2026-03-29T03:30")[0] == pytest.approx(50)


def test_sun_points_move_with_the_sun():
    pts = [point("sunrise-30", 0), point("sunset+15", 60)]
    assert [m for m, _ in resolve(pts, 480, 960)] == [450, 975]
    assert [m for m, _ in resolve(pts, 240, 1300)] == [210, 1315]


def test_sunset_after_a_fixed_time_does_not_light_up_the_night():
    c = cycle(
        point("12:00", 0), point("sunset", 0), point("sunset+1", 60), point("22:00", 60), point("22:01", 0)
    )
    late = (240.0, 1330.0)  # sunset at 22:10
    assert value(c, "2026-06-20T22:05", late)[0] == 0
    assert value(c, "2026-06-20T23:30", late)[0] == 0
    early = (480.0, 960.0)
    assert value(c, "2026-12-20T17:00", early)[0] == 60


def test_outdoor_curve_all_year():
    c = cycle(*[dict(p) for p in OUTDOOR])
    winter, summer, late = (470.0, 965.0), (290.0, 1270.0), (210.0, 1400.0)
    assert value(c, "2026-12-20T12:00", winter)[0] == 0
    assert value(c, "2026-12-20T17:00", winter)[0] == 60
    assert value(c, "2026-12-20T03:00", winter)[0] == pytest.approx(20)
    assert value(c, "2026-06-20T21:00", summer)[0] == 0
    assert value(c, "2026-06-20T22:30", summer)[0] == 60
    assert value(c, "2026-06-20T22:30", late)[0] == 0  # still light
    assert value(c, "2026-06-20T12:00", late)[0] == 0


def test_no_sunset_far_north():
    c = cycle(point("sunset", 60))
    assert value(c, "2026-06-20T12:00", (None, None)) is None


@pytest.mark.parametrize(
    "change",
    [
        {"groups": [{"days": [0, 1], "points": [point("12:00", 1)]}]},
        {"groups": [{"days": [0, 1, 2, 3, 4, 5, 6, 6], "points": [point("12:00", 1)]}]},
        {"groups": [{"days": list(range(7)), "points": [point("12:00", 1), point("11:00", 1)]}]},
        {"groups": [{"days": list(range(7)), "points": []}]},
        {"name": " "},
    ],
)
def test_refuses_what_cannot_work(change):
    with pytest.raises(vol.Invalid):
        clean_cycle({**cycle(point("12:00", 1)), **change})


def test_dates():
    assert date(2026, 3, 2).weekday() == 0
