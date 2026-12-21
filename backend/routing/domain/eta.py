"""Arrival times and the forecast hour that belongs to them."""

from datetime import UTC, datetime, timedelta


def eta_at(departure: datetime, duration_minutes: float, mile: float, total: float) -> datetime:
    """Assume steady speed: halfway in miles is halfway in time."""
    share = mile / total if total else 0.0
    return departure + timedelta(minutes=duration_minutes * share)


def forecast_hour(moment: datetime) -> datetime:
    """Nearest UTC hour, half an hour rounds up."""
    shifted = moment.astimezone(UTC) + timedelta(minutes=30)
    return shifted.replace(minute=0, second=0, microsecond=0)
