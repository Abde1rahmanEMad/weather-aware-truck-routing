"""Risk at points along all routes, for every hour from departure to +48 h."""

from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime, timedelta

from .models import Point, Route, Weather
from .risk import assess_risk
from .sampling import RouteLine, checkpoint_miles

SPACING_MILES = 25
GRID_DEGREES = 0.05
HOURS = 48

# weather[point][utc_hour]
Forecast = Mapping[Point, Mapping[datetime, Weather]]


@dataclass(frozen=True)
class HeatmapPoint:
    point: Point
    levels: tuple[int, ...]  # 49 values, hour 0 to hour 48


def heatmap_points(routes: Sequence[Route]) -> list[Point]:
    """Sample every route, keeping one point per grid cell where routes overlap."""
    cells: dict[tuple[int, int], Point] = {}
    for route in routes:
        line = RouteLine(route)
        for mile in checkpoint_miles(route.distance_miles, SPACING_MILES):
            point = line.point_at(mile)
            cell = (round(point.lat / GRID_DEGREES), round(point.lon / GRID_DEGREES))
            cells.setdefault(cell, point)
    return list(cells.values())


def build_heatmap(
    points: Sequence[Point], forecast: Forecast, start: datetime, load_lb: float
) -> list[HeatmapPoint]:
    hours = [start + timedelta(hours=h) for h in range(HOURS + 1)]
    return [
        HeatmapPoint(p, tuple(int(assess_risk(forecast[p][h], load_lb)[0]) for h in hours))
        for p in points
    ]
