"""Distances along a route, and where to place checkpoints."""

from bisect import bisect_right
from itertools import accumulate, pairwise
from math import asin, cos, radians, sin, sqrt

from .models import Point, Route

EARTH_RADIUS_MILES = 3958.8


def haversine_miles(a: Point, b: Point) -> float:
    """Straight-line distance between two points on the globe."""
    lat_a, lat_b = radians(a.lat), radians(b.lat)
    d_lat, d_lon = lat_b - lat_a, radians(b.lon - a.lon)
    h = sin(d_lat / 2) ** 2 + cos(lat_a) * cos(lat_b) * sin(d_lon / 2) ** 2
    return 2 * EARTH_RADIUS_MILES * asin(min(1.0, sqrt(h)))


def checkpoint_miles(total_miles: float, interval_miles: float) -> list[float]:
    """0, 25, 50, ... and always the destination last."""
    miles = []
    mile = 0.0
    while mile < total_miles - 0.01:  # avoids a duplicate right before the destination
        miles.append(mile)
        mile += interval_miles
    return [*miles, total_miles]


class RouteLine:
    """Finds the point at any mile of a route."""

    def __init__(self, route: Route):
        self.path = route.path
        steps = [haversine_miles(a, b) for a, b in pairwise(route.path)]
        measured = list(accumulate(steps, initial=0.0))
        # Stretch our measurement so its end matches the distance the vendor reports.
        scale = route.distance_miles / measured[-1] if measured[-1] else 0.0
        self.miles = [m * scale for m in measured]

    def point_at(self, mile: float) -> Point:
        if mile >= self.miles[-1]:
            return self.path[-1]
        i = bisect_right(self.miles, max(mile, 0.0)) - 1
        a, b = self.path[i], self.path[i + 1]
        share = (mile - self.miles[i]) / (self.miles[i + 1] - self.miles[i])
        return Point(a.lat + (b.lat - a.lat) * share, a.lon + (b.lon - a.lon) * share)

    def slice(self, start_mile: float, end_mile: float) -> list[Point]:
        """The piece of the route between two miles."""
        first = bisect_right(self.miles, start_mile)
        last = bisect_right(self.miles, end_mile)
        inside = [
            p
            for p, m in zip(self.path[first:last], self.miles[first:last], strict=True)
            if m < end_mile
        ]
        return [self.point_at(start_mile), *inside, self.point_at(end_mile)]
