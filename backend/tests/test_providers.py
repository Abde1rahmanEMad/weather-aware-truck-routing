from datetime import UTC, datetime, timedelta

import pytest
import requests

from routing.domain.models import Point, Weather
from routing.errors import NoRouteError, VendorError, VendorTimeoutError
from routing.providers.directions import MapboxRouting, OsrmRouting
from routing.providers.fakes import ScenarioWeather
from routing.providers.open_meteo import OpenMeteoWeather

START = datetime(2026, 12, 22, 0, tzinfo=UTC)
DALLAS, DENVER = Point(32.78, -96.8), Point(39.74, -104.99)


class FakeResponse:
    def __init__(self, data, status=200):
        self.data, self.status_code = data, status

    def json(self):
        return self.data


@pytest.fixture
def vendor(monkeypatch):
    """Queue up answers, and record what was asked."""

    class Vendor:
        answers: list = []
        calls: list = []

    vendor = Vendor()
    vendor.answers, vendor.calls = [], []

    def get(url, params, timeout):
        vendor.calls.append((url, params))
        answer = vendor.answers.pop(0) if vendor.answers else weather_answer(params)
        if isinstance(answer, Exception):
            raise answer
        return answer

    monkeypatch.setattr("requests.get", get)
    return vendor


def raw_route(metres=160934.4, seconds=7200):
    line = {"type": "LineString", "coordinates": [[-96.8, 32.78], [-104.99, 39.74]]}
    return {"distance": metres, "duration": seconds, "geometry": line}


def weather_answer(params):
    count = len(params["latitude"].split(","))
    place = {
        "hourly": {
            "time": ["2026-12-22T00:00", "2026-12-22T01:00"],
            "wind_speed_10m": [30, None],
            "rain": [0.1, 0],
            "showers": [0.2, 0],
            "snowfall": [0, 0],
        }
    }
    return FakeResponse([place] * count if count > 1 else place)


def test_routes_are_converted_to_miles_and_minutes(vendor):
    vendor.answers = [FakeResponse({"code": "Ok", "routes": [raw_route()] * 4})]
    routes = OsrmRouting().routes(DALLAS, DENVER)
    assert [r.id for r in routes] == ["A", "B", "C"]
    assert routes[0].distance_miles == pytest.approx(100)
    assert routes[0].duration_minutes == 120
    assert routes[0].path[0] == DALLAS
    assert "-96.8,32.78;-104.99,39.74" in vendor.calls[0][0]


def test_mapbox_sends_the_token_and_accepts_one_route(vendor):
    vendor.answers = [FakeResponse({"code": "Ok", "routes": [raw_route()]})]
    assert len(MapboxRouting("test-token").routes(DALLAS, DENVER)) == 1
    url, params = vendor.calls[0]
    assert url.startswith("https://api.mapbox.com/")
    assert params["access_token"] == "test-token"


@pytest.mark.parametrize(
    "answers, error",
    [
        ([FakeResponse({"code": "NoRoute"}, 400)], NoRouteError),
        ([FakeResponse({"code": "Ok", "waypoints": [{"distance": 900_000}]})], NoRouteError),
        ([FakeResponse({"code": "InvalidInput"}, 422)], VendorError),
        ([FakeResponse({}, 401)], VendorError),
        ([requests.Timeout(), requests.Timeout()], VendorTimeoutError),
        ([requests.ConnectionError(), requests.ConnectionError()], VendorError),
    ],
)
def test_vendor_failures_are_mapped(vendor, answers, error):
    vendor.answers = answers
    with pytest.raises(error):
        OsrmRouting().routes(DALLAS, DENVER)


def test_weather_adds_showers_and_skips_missing_hours(vendor):
    forecast = OpenMeteoWeather().forecast([DALLAS], START, START)
    assert forecast[DALLAS] == {START: Weather(30, 0.3, 0)}


def test_weather_asks_in_our_units(vendor):
    OpenMeteoWeather().forecast([DALLAS], START, START)
    params = vendor.calls[0][1]
    assert params["wind_speed_unit"] == "mph"
    assert params["precipitation_unit"] == "inch"
    assert params["timezone"] == "UTC"


def test_nearby_points_share_one_forecast_and_the_cache(vendor):
    near = Point(32.7801, -96.8001)
    weather = OpenMeteoWeather()
    assert set(weather.forecast([DALLAS, near], START, START)) == {DALLAS, near}
    assert vendor.calls[0][1]["latitude"] == "32.78"
    weather.forecast([DALLAS], START, START)
    assert len(vendor.calls) == 1


def test_many_points_are_split_into_chunks_of_80(vendor):
    points = [Point(30 + i / 10, -90) for i in range(170)]
    OpenMeteoWeather().forecast(points, START, START)
    sizes = sorted(len(params["latitude"].split(",")) for _, params in vendor.calls)
    assert sizes == [10, 80, 80]


def test_busy_vendor_is_retried_once(vendor):
    vendor.answers = [FakeResponse({}, 429)]
    OpenMeteoWeather().forecast([DALLAS], START, START)
    assert len(vendor.calls) == 2

    vendor.answers = [FakeResponse({}, 429), FakeResponse({}, 429)]
    with pytest.raises(VendorError):
        OpenMeteoWeather().forecast([DENVER], START, START)


def test_storm_keeps_its_own_clock():
    points = [Point(35, -100), Point(35, -95)]
    later = START + timedelta(hours=12)
    first = ScenarioWeather(START).forecast(points, START, later)
    second = ScenarioWeather(START).forecast(points, later, later)
    assert first[points[0]][later] == second[points[0]][later]


def test_storm_scenario_moves_and_is_labelled():
    storm = ScenarioWeather()
    points = [Point(35, -100), Point(35, -95)]
    forecast = storm.forecast(points, START, START + timedelta(hours=48))
    west, east = (forecast[p] for p in points)
    assert storm.simulated
    assert len(west) == 49
    assert west[START].wind_mph > 50 > east[START].wind_mph
    assert east[START + timedelta(hours=24)].wind_mph > 50
