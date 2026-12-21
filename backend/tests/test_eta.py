from datetime import UTC, datetime, timedelta, timezone

import pytest

from routing.domain.eta import eta_at, forecast_hour

DEPARTURE = datetime(2026, 12, 22, 8, tzinfo=UTC)


@pytest.mark.parametrize("mile, minutes", [(0, 0), (50, 60), (100, 120)])
def test_eta_is_proportional_to_distance(mile, minutes):
    assert eta_at(DEPARTURE, 120, mile, 100) == DEPARTURE + timedelta(minutes=minutes)


@pytest.mark.parametrize(
    "clock, expected_hour", [((8, 29, 59), 8), ((8, 30, 0), 9), ((8, 0, 0), 8)]
)
def test_hour_rounds_half_up(clock, expected_hour):
    assert forecast_hour(datetime(2026, 12, 22, *clock, tzinfo=UTC)).hour == expected_hour


def test_rounding_can_cross_midnight():
    late = datetime(2026, 12, 31, 23, 45, tzinfo=UTC)
    assert forecast_hour(late) == datetime(2027, 1, 1, tzinfo=UTC)


def test_other_time_zones_become_utc():
    texas = datetime(2026, 12, 22, 8, tzinfo=timezone(timedelta(hours=-6)))
    assert forecast_hour(texas) == datetime(2026, 12, 22, 14, tzinfo=UTC)
