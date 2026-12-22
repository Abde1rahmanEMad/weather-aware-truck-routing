"""The whole pipeline: routes -> checkpoints -> weather -> risk -> ranking -> heatmap."""

from collections.abc import Sequence
from dataclasses import dataclass, replace
from datetime import datetime, timedelta
from itertools import pairwise

from .domain.eta import eta_at, forecast_hour
from .domain.heatmap import HOURS, Forecast, HeatmapPoint, build_heatmap, heatmap_points
from .domain.models import Checkpoint, Point, RiskLevel, Route
from .domain.ranking import RankedRoute, explain, rank
from .domain.risk import assess_risk
from .domain.sampling import RouteLine, checkpoint_miles
from .domain.summary import summarize
from .errors import ForecastUnavailableError
from .providers.base import RoutingProvider, WeatherProvider

# Departure times to compare: as planned, then every 3 hours for a day.
DELAYS = [timedelta(hours=h) for h in range(0, 25, 3)]


@dataclass(frozen=True)
class Trip:
    origin: Point
    destination: Point
    departure: datetime
    load_lb: float
    interval_miles: int = 25


@dataclass(frozen=True)
class Stop:
    """A checkpoint before its weather is known."""

    mile: float
    point: Point
    eta: datetime


@dataclass(frozen=True)
class PlannedRoute:
    ranked: RankedRoute
    checkpoints: list[Checkpoint]
    segments: list[list[Point]]  # segment i runs from checkpoint i to checkpoint i + 1


@dataclass(frozen=True)
class DepartureOption:
    departure: datetime
    route_id: str  # best route when leaving at this time
    level: RiskLevel  # worst level on that route


@dataclass(frozen=True)
class Plan:
    routes: list[PlannedRoute]  # best first
    explanation: str
    heatmap_start: datetime
    heatmap: list[HeatmapPoint]
    departures: list[DepartureOption]  # the first one is the time the user asked for
    simulated: bool

    @property
    def best_departure(self) -> int:
        """Index of the earliest departure with the lowest worst level."""
        return min(range(len(self.departures)), key=lambda i: self.departures[i].level)


class Planner:
    def __init__(self, routing: RoutingProvider, weather: WeatherProvider):
        self.routing = routing
        self.weather = weather

    def plan(self, trip: Trip) -> Plan:
        routes = self.routing.routes(trip.origin, trip.destination)
        stops = {route.id: place_stops(route, trip) for route in routes}
        heat_points = heatmap_points(routes)

        # One weather request covers every checkpoint and every heatmap point.
        all_stops = [stop for route_stops in stops.values() for stop in route_stops]
        start = forecast_hour(trip.departure)
        last_eta = max(stop.eta for stop in all_stops)
        end = max(start + timedelta(hours=HOURS), forecast_hour(last_eta + DELAYS[-1]))
        points = list(dict.fromkeys([*(stop.point for stop in all_stops), *heat_points]))
        forecast = self.weather.forecast(points, start, end)

        try:
            planned = {r.id: assess_route(r, stops[r.id], forecast, trip.load_lb) for r in routes}
            heatmap = build_heatmap(heat_points, forecast, start, trip.load_lb)
        except KeyError:
            raise ForecastUnavailableError(
                "There is no forecast for part of this trip. Try an earlier departure."
            ) from None

        ranked = rank([p.ranked for p in planned.values()])
        return Plan(
            routes=[planned[item.route.id] for item in ranked],
            explanation=explain(ranked),
            heatmap_start=start,
            heatmap=heatmap,
            departures=compare_departures(routes, stops, forecast, trip),
            simulated=self.weather.simulated,
        )


def place_stops(route: Route, trip: Trip) -> list[Stop]:
    line = RouteLine(route)
    total = route.distance_miles
    return [
        Stop(mile, line.point_at(mile), eta_at(trip.departure, route.duration_minutes, mile, total))
        for mile in checkpoint_miles(total, trip.interval_miles)
    ]


def assess_route(
    route: Route, stops: Sequence[Stop], forecast: Forecast, load_lb: float
) -> PlannedRoute:
    checkpoints = assess_stops(stops, forecast, load_lb)
    line = RouteLine(route)
    return PlannedRoute(
        ranked=RankedRoute(route, summarize(checkpoints)),
        checkpoints=checkpoints,
        segments=[line.slice(start.mile, end.mile) for start, end in pairwise(stops)],
    )


def assess_stops(stops: Sequence[Stop], forecast: Forecast, load_lb: float) -> list[Checkpoint]:
    owned = [*(end.mile - start.mile for start, end in pairwise(stops)), 0.0]

    checkpoints = []
    for stop, owned_miles in zip(stops, owned, strict=True):
        weather = forecast[stop.point][forecast_hour(stop.eta)]
        level, reasons = assess_risk(weather, load_lb)
        checkpoints.append(
            Checkpoint(stop.mile, owned_miles, stop.point, stop.eta, weather, level, reasons)
        )
    return checkpoints


def compare_departures(
    routes: Sequence[Route], stops: dict[str, list[Stop]], forecast: Forecast, trip: Trip
) -> list[DepartureOption]:
    """Repeat the ranking for later departures. Needs no extra weather request."""
    options = []
    for delay in DELAYS:
        try:
            candidates = []
            for route in routes:
                later = [replace(stop, eta=stop.eta + delay) for stop in stops[route.id]]
                checkpoints = assess_stops(later, forecast, trip.load_lb)
                candidates.append(RankedRoute(route, summarize(checkpoints)))
        except KeyError:
            break  # past the end of the forecast
        best = rank(candidates)[0]
        options.append(
            DepartureOption(trip.departure + delay, best.route.id, best.summary.worst_level)
        )
    return options
