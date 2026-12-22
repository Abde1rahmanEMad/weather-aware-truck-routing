from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from routing.errors import NoRouteError, VendorError, VendorTimeoutError
from routing.planner import Planner
from routing.providers.fakes import FakeRouting, ScenarioWeather
from tests.worked_example import make_routes

client = APIClient()


def body(**changes):
    return {
        "origin": {"lat": 30, "lon": -100},
        "destination": {"lat": 39, "lon": -100},
        "departure": timezone.now().isoformat(),
        "load_lb": 35_000,
        **changes,
    }


def post(**changes):
    return client.post("/api/plan/", body(**changes), format="json")


@pytest.fixture(autouse=True)
def fake_planner(monkeypatch):
    planner = Planner(FakeRouting(make_routes()), ScenarioWeather())
    monkeypatch.setattr("routing.api.make_planner", lambda *args: planner)


def test_health():
    assert client.get("/api/health/").json() == {"status": "ok"}


def test_plan_returns_everything_the_page_needs():
    response = post()
    assert response.status_code == 200
    data = response.json()
    assert data["simulated"] is True
    assert data["recommended_id"] == data["routes"][0]["id"]
    assert len(data["routes"]) == 3
    assert len(data["heatmap"]["points"][0]["levels"]) == 49
    assert len(data["departures"]) == 9
    assert data["best_departure"] in range(9)
    route = data["routes"][0]
    assert len(route["segments"]) == len(route["checkpoints"]) - 1
    assert route["segments"][0][0] == route["checkpoints"][0]["position"]


@pytest.mark.parametrize(
    "changes, field",
    [
        ({"origin": {"lat": 95, "lon": 0}}, "origin"),
        ({"origin": None}, "origin"),
        ({"destination": {"lat": 30, "lon": -100}}, "destination"),
        ({"load_lb": -1}, "load_lb"),
        ({"interval_miles": 30}, "interval_miles"),
        ({"scenario": "tornado"}, "scenario"),
        ({"departure": "soon"}, "departure"),
        ({"departure": (timezone.now() - timedelta(days=1)).isoformat()}, "departure"),
        ({"departure": (timezone.now() + timedelta(days=11)).isoformat()}, "departure"),
    ],
)
def test_bad_input_names_the_field(changes, field):
    response = post(**changes)
    assert response.status_code == 400
    error = response.json()["error"]
    assert error["code"] == "invalid_request"
    assert field in error["fields"]


@pytest.mark.parametrize(
    "error, status", [(NoRouteError, 422), (VendorError, 502), (VendorTimeoutError, 504)]
)
def test_planner_errors_use_the_same_shape(monkeypatch, error, status):
    def fail(self, trip):
        raise error("Something readable.")

    monkeypatch.setattr(Planner, "plan", fail)
    response = post()
    assert response.status_code == status
    assert response.json()["error"]["message"] == "Something readable."


def test_31st_request_in_a_minute_is_refused():
    codes = [post(load_lb=-1).status_code for _ in range(31)]
    assert codes[29] == 400
    assert codes[30] == 429
