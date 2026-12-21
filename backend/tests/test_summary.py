from datetime import UTC, datetime

from routing.domain.models import Checkpoint, Point, RiskLevel, Weather
from routing.domain.summary import summarize

LOW, MODERATE, HIGH, SEVERE, NO_TRAVEL = RiskLevel


def make_checkpoints(levels, spacing=25.0):
    """One checkpoint per level. The last one is the destination and owns no miles."""
    return [
        Checkpoint(
            mile=i * spacing,
            owned_miles=spacing if i < len(levels) - 1 else 0.0,
            point=Point(0, 0),
            eta=datetime(2026, 12, 22, tzinfo=UTC),
            weather=Weather(0, 0, 0),
            level=level,
            reasons=(),
        )
        for i, level in enumerate(levels)
    ]


def test_miles_are_owned_by_level():
    summary = summarize(make_checkpoints([LOW, HIGH, SEVERE, NO_TRAVEL, LOW]))
    assert summary.miles_by_level == (25, 0, 25, 25, 25)
    assert summary.high_miles == 25
    assert summary.severe_miles == 50
    assert summary.average_risk == (0 + 2 + 3 + 4) / 4
    assert summary.worst_index == 3
    assert summary.blocked


def test_destination_adds_no_miles_but_can_block():
    summary = summarize(make_checkpoints([LOW, NO_TRAVEL]))
    assert summary.severe_miles == 0
    assert summary.average_risk == 0
    assert summary.no_travel_count == 1
    assert summary.blocked


def test_average_risk_matches_the_plan():
    # 19 of 24 equal stretches are Moderate: 19 / 24 = 0.7917
    summary = summarize(make_checkpoints([MODERATE] * 19 + [LOW] * 5 + [LOW]))
    assert summary.average_risk == 0.7917
