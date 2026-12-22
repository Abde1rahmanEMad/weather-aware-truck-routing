from datetime import timedelta

import pytest

from routing.domain.models import Weather
from routing.errors import ForecastUnavailableError
from routing.planner import Planner
from routing.providers.fakes import FakeRouting, hours_between
from tests.worked_example import DEPARTURE, ExampleWeather, make_routes, make_trip


def plan(load_lb):
    weather = ExampleWeather()
    result = Planner(FakeRouting(make_routes()), weather).plan(make_trip(load_lb))
    return result, weather, {p.ranked.route.id: p.ranked.summary for p in result.routes}


@pytest.mark.parametrize(
    "load_lb, a_blocked, c_severe_miles",
    [(25_000, False, 0), (35_000, True, 0), (45_000, True, 25)],
)
def test_worked_example(load_lb, a_blocked, c_severe_miles):
    result, weather, summaries = plan(load_lb)
    assert [p.ranked.route.id for p in result.routes] == ["B", "C", "A"]
    assert summaries["A"].blocked is a_blocked
    assert summaries["B"].average_risk == 0.7917
    assert summaries["C"].severe_miles == c_severe_miles
    assert weather.calls == 1


def test_checkpoints_segments_and_heatmap_line_up():
    result, _, _ = plan(25_000)
    best = result.routes[0]
    assert len(best.checkpoints) == 25
    assert len(best.segments) == 24
    assert best.checkpoints[0].eta == DEPARTURE
    assert sum(c.owned_miles for c in best.checkpoints) == pytest.approx(600)
    assert result.heatmap_start == DEPARTURE
    assert all(len(h.levels) == 49 for h in result.heatmap)


def test_waiting_is_suggested_when_the_storm_passes():
    class MorningStorm(ExampleWeather):
        """55 mph everywhere until 5 hours after departure, then calm."""

        def forecast(self, points, start, end):
            storm_end = start + timedelta(hours=5)
            return {
                p: {h: Weather(55 if h < storm_end else 5, 0, 0) for h in hours_between(start, end)}
                for p in points
            }

    result = Planner(FakeRouting(make_routes()), MorningStorm()).plan(make_trip(25_000))
    levels = [option.level for option in result.departures]
    assert levels == [4, 4, 0, 0, 0, 0, 0, 0, 0]
    assert result.best_departure == 2
    assert result.departures[2].departure == DEPARTURE + timedelta(hours=6)


def test_leaving_as_planned_wins_ties():
    result, _, _ = plan(25_000)
    assert result.best_departure == 0


def test_missing_forecast_is_a_clear_error():
    class EmptyWeather(ExampleWeather):
        def forecast(self, points, start, end):
            return {p: {} for p in points}

    with pytest.raises(ForecastUnavailableError):
        Planner(FakeRouting(make_routes()), EmptyWeather()).plan(make_trip(25_000))
