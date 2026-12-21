"""Weather to risk level. Each hazard is one rule (Strategy pattern)."""

from collections.abc import Sequence
from typing import Protocol

from .models import RiskLevel, Weather

HEAVY_LOAD_LB = 30_000
VERY_HEAVY_LOAD_LB = 40_000


class RiskRule(Protocol):
    def assess(self, weather: Weather, load_lb: float) -> tuple[RiskLevel, str]:
        """Return the level and a short reason."""
        ...


def band(value: float, lower_bounds: Sequence[float]) -> RiskLevel:
    """Count how many lower bounds the value has reached (a bound belongs to the upper band)."""
    return RiskLevel(sum(value >= bound for bound in lower_bounds))


class WindRule:
    def assess(self, weather: Weather, load_lb: float) -> tuple[RiskLevel, str]:
        wind = weather.wind_mph
        base = band(wind, (25, 35, 45, 55))
        level = base
        if base == RiskLevel.SEVERE and load_lb > HEAVY_LOAD_LB:
            level = RiskLevel.NO_TRAVEL
        elif base == RiskLevel.HIGH and load_lb > VERY_HEAVY_LOAD_LB:
            level = RiskLevel.SEVERE

        reason = f"Wind {wind:.0f} mph: {level.label}"
        if level > base:
            reason += f" (raised from {base.label} by the {load_lb:,.0f} lb load)"
        return level, reason


class RainRule:
    def assess(self, weather: Weather, load_lb: float) -> tuple[RiskLevel, str]:
        rain = weather.rain_in_hr
        level = RiskLevel.NO_TRAVEL if rain > 1.0 else band(rain, (0.10, 0.25, 0.50))
        return level, f"Rain {rain:.2f} in/hr: {level.label}"


class SnowRule:
    def assess(self, weather: Weather, load_lb: float) -> tuple[RiskLevel, str]:
        snow = weather.snow_in_hr
        level = RiskLevel.NO_TRAVEL if snow > 3.0 else band(snow, (0.5, 1.0, 2.0))
        return level, f"Snow {snow:.1f} in/hr: {level.label}"


RULES: tuple[RiskRule, ...] = (WindRule(), RainRule(), SnowRule())


def assess_risk(weather: Weather, load_lb: float) -> tuple[RiskLevel, tuple[str, ...]]:
    """The worst hazard decides the level. Reasons list every hazard above Low."""
    results = [rule.assess(weather, load_lb) for rule in RULES]
    level = max(level for level, _ in results)
    reasons = tuple(reason for level, reason in results if level > RiskLevel.LOW)
    return level, reasons
