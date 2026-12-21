"""Order routes from best to worst and explain the winner in one sentence."""

from collections.abc import Sequence
from dataclasses import dataclass

from .models import Route
from .summary import RouteSummary


@dataclass(frozen=True)
class RankedRoute:
    route: Route
    summary: RouteSummary


# Compared in this order, lower is better: (wording, how to read it, how to print it)
CRITERIA = (
    ("fewer no-travel checkpoints", lambda r: r.summary.no_travel_count, "{:.0f}"),
    ("fewer severe miles", lambda r: r.summary.severe_miles, "{:.1f}"),
    ("fewer high-risk miles", lambda r: r.summary.high_miles, "{:.1f}"),
    ("lower average risk", lambda r: r.summary.average_risk, "{:.2f}"),
    ("fewer driving minutes", lambda r: round(r.route.duration_minutes), "{:.0f}"),
)


def ranking_key(item: RankedRoute) -> tuple:
    return (*(read(item) for _, read, _ in CRITERIA), item.route.id)


def rank(routes: Sequence[RankedRoute]) -> list[RankedRoute]:
    return sorted(routes, key=ranking_key)


def explain(ranked: Sequence[RankedRoute]) -> str:
    """Uses the first criterion on which the best two routes differ."""
    best = ranked[0]
    if best.summary.blocked:
        start = f"Every route has no-travel conditions. Route {best.route.id} is the least risky"
    else:
        start = f"Route {best.route.id} is recommended"

    if len(ranked) == 1:
        return f"{start}: it is the only route available."

    second = ranked[1]
    for name, read, fmt in CRITERIA:
        a, b = read(best), read(second)
        if a != b:
            other = second.route.id
            return f"{start}: {name} than Route {other} ({fmt.format(a)} vs {fmt.format(b)})."
    return f"{start}: it ties with Route {second.route.id} on every measure."
