"""Providers that never touch the network: one for tests, one for the storm demo."""

from collections.abc import Sequence
from datetime import datetime, timedelta
from math import exp

from routing.domain.heatmap import Forecast
from routing.domain.models import Point, Route, Weather
from routing.domain.sampling import haversine_miles


def hours_between(start: datetime, end: datetime) -> list[datetime]:
    count = int((end - start).total_seconds() // 3600)
    return [start + timedelta(hours=h) for h in range(count + 1)]


class FakeRouting:
    def __init__(self, routes: list[Route]):
        self._routes = routes

    def routes(self, origin: Point, destination: Point) -> list[Route]:
        return self._routes


class ScenarioWeather:
    """A made-up storm that crosses the trip from west to east in 24 hours."""

    simulated = True

    def __init__(self, storm_start: datetime | None = None):
        """Keep the same storm_start to see how leaving later avoids the same storm."""
        self.storm_start = storm_start

    def forecast(self, points: Sequence[Point], start: datetime, end: datetime) -> Forecast:
        lats, lons = [p.lat for p in points], [p.lon for p in points]
        south_west, north_east = Point(min(lats), min(lons)), Point(max(lats), max(lons))
        size = max(haversine_miles(south_west, north_east), 40)
        middle_lat = (south_west.lat + north_east.lat) / 2
        width = max(north_east.lon - south_west.lon, 0.5)

        storm_start = self.storm_start or start

        def weather(point: Point, hour: datetime) -> Weather:
            days = (hour - storm_start) / timedelta(days=1)
            storm_lon = south_west.lon + width * days
            distance = haversine_miles(point, Point(middle_lat, storm_lon))
            strength = exp(-((distance / (size / 4)) ** 2))  # 1 at the centre, 0 far away
            return Weather(round(8 + 50 * strength, 1), round(0.7 * strength, 2), 0.0)

        hours = hours_between(start, end)
        return {p: {hour: weather(p, hour) for hour in hours} for p in points}
