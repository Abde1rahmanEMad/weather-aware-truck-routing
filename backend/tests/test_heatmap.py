from datetime import UTC, datetime, timedelta

from routing.domain.heatmap import build_heatmap, heatmap_points
from routing.domain.models import Point, Route, Weather

START = datetime(2026, 12, 22, 8, tzinfo=UTC)
A = Route("A", (Point(30, -90), Point(31, -90)), 69.1, 60)


def test_points_every_25_miles_plus_destination():
    assert len(heatmap_points([A])) == 4


def test_overlapping_routes_share_points():
    twin = Route("B", A.path, A.distance_miles, 70)
    assert len(heatmap_points([A, twin])) == 4


def test_49_levels_and_load_effect():
    point = Point(30, -90)
    forecast = {point: {START + timedelta(hours=h): Weather(h, 0, 0) for h in range(49)}}
    light = build_heatmap([point], forecast, START, 20_000)[0].levels
    heavy = build_heatmap([point], forecast, START, 45_000)[0].levels
    assert len(light) == 49
    assert (light[0], light[36], light[48]) == (0, 2, 3)
    assert (heavy[0], heavy[36], heavy[48]) == (0, 3, 4)
