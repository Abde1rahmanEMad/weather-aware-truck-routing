import pytest

from routing.domain.models import Point, Route
from routing.domain.sampling import RouteLine, checkpoint_miles, haversine_miles


def make_route(path, miles):
    return Route("A", tuple(Point(*p) for p in path), miles, 60)


def test_one_degree_of_latitude_is_about_69_miles():
    assert haversine_miles(Point(30, -90), Point(31, -90)) == pytest.approx(69.1, abs=0.1)


@pytest.mark.parametrize(
    "total, interval, expected",
    [
        (60, 25, [0, 25, 50, 60]),
        (50, 25, [0, 25, 50]),
        (50.001, 25, [0, 25, 50.001]),
        (8, 25, [0, 8]),
        (100, 50, [0, 50, 100]),
        (25, 10, [0, 10, 20, 25]),
    ],
)
def test_checkpoint_miles(total, interval, expected):
    assert checkpoint_miles(total, interval) == expected


def test_point_at_interpolates_and_uses_vendor_distance():
    line = RouteLine(make_route([(30, -90), (31, -90), (32, -90)], 200))
    assert line.point_at(0) == Point(30, -90)
    assert line.point_at(50).lat == pytest.approx(30.5)
    assert line.point_at(150).lat == pytest.approx(31.5)
    assert line.point_at(200) == Point(32, -90)
    assert line.point_at(999) == Point(32, -90)


def test_zero_length_segments_are_safe():
    line = RouteLine(make_route([(30, -90), (30, -90), (31, -90), (31, -90)], 100))
    assert line.point_at(0) == Point(30, -90)
    assert line.point_at(50).lat == pytest.approx(30.5)
    assert line.point_at(100) == Point(31, -90)


def test_slices_join_up():
    line = RouteLine(make_route([(30, -90), (31, -90), (32, -90)], 200))
    first, second = line.slice(0, 120), line.slice(120, 200)
    assert [p.lat for p in first] == pytest.approx([30, 31, 31.2])
    assert first[-1] == second[0]
    assert second[-1] == Point(32, -90)
