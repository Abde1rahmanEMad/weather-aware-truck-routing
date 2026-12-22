"""Three routes with fixed weather, built so the right order is B, C, A for every load.

A: one windy stretch (47 mph) that becomes No Travel above 30,000 lb.
B: 19 of 24 stretches Moderate (30 mph), average risk 0.7917. Never worse than Moderate.
C: one stretch of 37 mph that becomes Severe above 40,000 lb.
"""

from datetime import UTC, datetime

from routing.domain.models import Point, Route, Weather
from routing.planner import Trip
from routing.providers.fakes import hours_between

DEPARTURE = datetime(2026, 12, 22, 8, tzinfo=UTC)
MILES = 600
WINDS = {
    -100: lambda i: 47 if i == 10 else 10,
    -99: lambda i: 30 if i < 19 else 10,
    -98: lambda i: 37 if i == 10 else 10,
}


def make_routes():
    degrees = MILES / 69.0936
    return [
        Route(name, (Point(30, lon), Point(30 + degrees, lon)), MILES, minutes)
        for name, lon, minutes in [("A", -100, 540), ("B", -99, 600), ("C", -98, 570)]
    ]


def make_trip(load_lb):
    return Trip(Point(30, -100), Point(39, -100), DEPARTURE, load_lb)


class ExampleWeather:
    simulated = True

    def __init__(self):
        self.calls = 0

    def forecast(self, points, start, end):
        self.calls += 1
        hours = hours_between(start, end)
        result = {}
        for point in points:
            index = round((point.lat - 30) * 69.0936 / 25)
            weather = Weather(WINDS[round(point.lon)](index), 0, 0)
            result[point] = dict.fromkeys(hours, weather)
        return result
