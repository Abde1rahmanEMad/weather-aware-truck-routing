"""Plain data objects shared by the whole backend. Units are part of the names."""

from dataclasses import dataclass
from datetime import datetime
from enum import IntEnum


class RiskLevel(IntEnum):
    LOW = 0
    MODERATE = 1
    HIGH = 2
    SEVERE = 3
    NO_TRAVEL = 4

    @property
    def label(self) -> str:
        return self.name.replace("_", " ").title()


@dataclass(frozen=True)
class Point:
    lat: float
    lon: float


@dataclass(frozen=True)
class Weather:
    wind_mph: float
    rain_in_hr: float
    snow_in_hr: float


@dataclass(frozen=True)
class Route:
    id: str
    path: tuple[Point, ...]
    distance_miles: float
    duration_minutes: float


@dataclass(frozen=True)
class Checkpoint:
    mile: float
    owned_miles: float  # miles until the next checkpoint, 0 at the destination
    point: Point
    eta: datetime
    weather: Weather
    level: RiskLevel
    reasons: tuple[str, ...]
