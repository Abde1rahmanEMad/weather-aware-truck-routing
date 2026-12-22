"""Turn a route's checkpoints into the numbers used for ranking."""

from collections.abc import Sequence
from dataclasses import dataclass

from .models import Checkpoint, RiskLevel


@dataclass(frozen=True)
class RouteSummary:
    miles_by_level: tuple[float, ...]  # index 0 is Low, index 4 is No Travel
    no_travel_count: int
    severe_miles: float  # includes No Travel miles
    high_miles: float
    average_risk: float  # 0 to 4, weighted by miles
    worst_index: int
    worst_level: RiskLevel

    @property
    def blocked(self) -> bool:
        return self.no_travel_count > 0


def summarize(checkpoints: Sequence[Checkpoint]) -> RouteSummary:
    miles = [0.0] * len(RiskLevel)
    for checkpoint in checkpoints:
        miles[checkpoint.level] += checkpoint.owned_miles

    worst_index = max(range(len(checkpoints)), key=lambda i: checkpoints[i].level)
    total = sum(miles)
    weighted = sum(level * level_miles for level, level_miles in enumerate(miles))
    return RouteSummary(
        miles_by_level=tuple(round(m, 1) for m in miles),
        no_travel_count=sum(c.level == RiskLevel.NO_TRAVEL for c in checkpoints),
        severe_miles=round(miles[RiskLevel.SEVERE] + miles[RiskLevel.NO_TRAVEL], 1),
        high_miles=round(miles[RiskLevel.HIGH], 1),
        average_risk=round(weighted / total, 4) if total else 0.0,
        worst_index=worst_index,
        worst_level=checkpoints[worst_index].level,
    )
