from routing.domain.models import Point, RiskLevel, Route
from routing.domain.ranking import RankedRoute, explain, rank
from routing.domain.summary import summarize
from tests.test_summary import make_checkpoints

LOW, MODERATE, HIGH, SEVERE, NO_TRAVEL = RiskLevel


def ranked(route_id, levels, minutes=60):
    route = Route(route_id, (Point(0, 0), Point(1, 1)), 100, minutes)
    return RankedRoute(route, summarize(make_checkpoints([*levels, LOW])))


def order(*routes):
    return "".join(r.route.id for r in rank(routes))


def test_blocked_route_is_last_even_if_faster():
    assert order(ranked("A", [NO_TRAVEL, LOW], 10), ranked("B", [SEVERE, SEVERE], 90)) == "BA"


def test_each_criterion_in_order():
    assert order(ranked("A", [SEVERE, LOW]), ranked("B", [HIGH, HIGH])) == "BA"
    assert order(ranked("A", [HIGH, LOW]), ranked("B", [MODERATE, MODERATE])) == "BA"
    assert order(ranked("A", [MODERATE, LOW]), ranked("B", [LOW, LOW])) == "BA"
    assert order(ranked("A", [LOW], 61), ranked("B", [LOW], 60)) == "BA"


def test_full_tie_uses_the_id():
    assert order(ranked("B", [LOW]), ranked("A", [LOW])) == "AB"


def test_explanation_uses_first_difference():
    routes = rank([ranked("A", [SEVERE, LOW], 10), ranked("B", [HIGH, LOW], 90)])
    assert explain(routes) == (
        "Route B is recommended: fewer severe miles than Route A (0.0 vs 25.0)."
    )


def test_explanation_when_everything_is_blocked():
    routes = rank([ranked("A", [NO_TRAVEL, NO_TRAVEL]), ranked("B", [NO_TRAVEL, LOW])])
    text = explain(routes)
    assert text.startswith("Every route has no-travel conditions. Route B is the least risky")


def test_explanation_for_single_route_and_tie():
    assert "only route" in explain([ranked("A", [LOW])])
    assert "ties with Route B" in explain(rank([ranked("A", [LOW]), ranked("B", [LOW])]))
