import pytest

from routing.domain.models import RiskLevel, Weather
from routing.domain.risk import assess_risk

LOW, MODERATE, HIGH, SEVERE, NO_TRAVEL = RiskLevel

# wind, rain, snow, load, expected
BOUNDARY_CASES = [
    (24.9, 0, 0, 20_000, LOW),
    (25, 0, 0, 20_000, MODERATE),
    (34.9, 0, 0, 20_000, MODERATE),
    (35, 0, 0, 20_000, HIGH),
    (44.9, 0, 0, 20_000, HIGH),
    (45, 0, 0, 20_000, SEVERE),
    (54.9, 0, 0, 20_000, SEVERE),
    (55, 0, 0, 0, NO_TRAVEL),
    (0, 0.09, 0, 20_000, LOW),
    (0, 0.10, 0, 20_000, MODERATE),
    (0, 0.24, 0, 20_000, MODERATE),
    (0, 0.25, 0, 20_000, HIGH),
    (0, 0.50, 0, 20_000, SEVERE),
    (0, 1.00, 0, 20_000, SEVERE),
    (0, 1.01, 0, 20_000, NO_TRAVEL),
    (0, 0, 0.4, 20_000, LOW),
    (0, 0, 0.5, 20_000, MODERATE),
    (0, 0, 0.9, 20_000, MODERATE),
    (0, 0, 1.0, 20_000, HIGH),
    (0, 0, 2.0, 20_000, SEVERE),
    (0, 0, 3.0, 20_000, SEVERE),
    (0, 0, 3.1, 20_000, NO_TRAVEL),
    (45, 0, 0, 30_000, SEVERE),
    (45, 0, 0, 30_001, NO_TRAVEL),
    (35, 0, 0, 40_000, HIGH),
    (35, 0, 0, 40_001, SEVERE),
    (34.9, 0, 0, 80_000, MODERATE),
]


@pytest.mark.parametrize("wind, rain, snow, load, expected", BOUNDARY_CASES)
def test_boundaries(wind, rain, snow, load, expected):
    assert assess_risk(Weather(wind, rain, snow), load)[0] == expected


def test_there_are_27_boundary_cases():
    assert len(BOUNDARY_CASES) == 27


def test_worst_hazard_wins_and_all_reasons_are_listed():
    level, reasons = assess_risk(Weather(30, 0.6, 0), 20_000)
    assert level == SEVERE
    assert reasons == ("Wind 30 mph: Moderate", "Rain 0.60 in/hr: Severe")


def test_reason_mentions_the_load_when_it_raises_the_level():
    _, reasons = assess_risk(Weather(47, 0, 0), 35_000)
    assert reasons == ("Wind 47 mph: No Travel (raised from Severe by the 35,000 lb load)",)


def test_load_does_not_affect_rain_or_snow():
    assert assess_risk(Weather(0, 0.6, 2.5), 80_000)[0] == SEVERE


def test_risk_never_falls_as_wind_or_load_rises():
    winds = range(0, 70)
    loads = range(0, 80_001, 5_000)
    grid = [[assess_risk(Weather(w, 0, 0), load)[0] for load in loads] for w in winds]
    for row in grid:
        assert row == sorted(row)
    for column in zip(*grid, strict=True):
        assert list(column) == sorted(column)
