"""What the planner needs from the outside world. Each vendor gets its own adapter."""

from collections.abc import Sequence
from datetime import datetime
from typing import Protocol

from routing.domain.heatmap import Forecast
from routing.domain.models import Point, Route


class RoutingProvider(Protocol):
    def routes(self, origin: Point, destination: Point) -> list[Route]: ...


class WeatherProvider(Protocol):
    simulated: bool

    def forecast(self, points: Sequence[Point], start: datetime, end: datetime) -> Forecast: ...
