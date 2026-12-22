"""Open-Meteo adapter: hourly wind, rain and snow for many points at once."""

from collections.abc import Sequence
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime

from django.core.cache import cache

from routing.domain.heatmap import Forecast
from routing.domain.models import Point, Weather

from .http import get_json

URL = "https://api.open-meteo.com/v1/forecast"
POINTS_PER_CALL = 80
PARALLEL_CALLS = 4
CACHE_SECONDS = 30 * 60


def rounded(point: Point) -> Point:
    """About half a mile of precision. Nearby points then share one forecast."""
    return Point(round(point.lat, 2), round(point.lon, 2))


def parse_hours(hourly: dict) -> dict[datetime, Weather]:
    hours = {}
    for time, wind, rain, showers, snow in zip(
        hourly["time"],
        hourly["wind_speed_10m"],
        hourly["rain"],
        hourly["showers"],
        hourly["snowfall"],
        strict=True,
    ):
        if None in (wind, rain, showers, snow):
            continue  # past the end of the forecast
        moment = datetime.fromisoformat(time).replace(tzinfo=UTC)
        # Rounding removes float noise such as 0.1 + 0.2 = 0.30000000000000004
        hours[moment] = Weather(wind, round(rain + showers, 3), snow)
    return hours


class OpenMeteoWeather:
    simulated = False

    def forecast(self, points: Sequence[Point], start: datetime, end: datetime) -> Forecast:
        dates = (start.date().isoformat(), end.date().isoformat())
        keys = {self._cache_key(p, dates): p for p in map(rounded, points)}
        found = cache.get_many(keys)
        missing = [p for key, p in keys.items() if key not in found]

        chunks = [missing[i : i + POINTS_PER_CALL] for i in range(0, len(missing), POINTS_PER_CALL)]
        with ThreadPoolExecutor(PARALLEL_CALLS) as pool:
            for chunk, results in zip(
                chunks, pool.map(lambda c: self._fetch(c, dates), chunks), strict=True
            ):
                fresh = {
                    self._cache_key(p, dates): hours
                    for p, hours in zip(chunk, results, strict=True)
                }
                cache.set_many(fresh, CACHE_SECONDS)
                found.update(fresh)

        return {p: found[self._cache_key(rounded(p), dates)] for p in points}

    @staticmethod
    def _cache_key(point: Point, dates: tuple[str, str]) -> str:
        return f"weather:{point.lat}:{point.lon}:{dates[0]}:{dates[1]}"

    @staticmethod
    def _fetch(points: list[Point], dates: tuple[str, str]) -> list[dict[datetime, Weather]]:
        data = get_json(
            "Open-Meteo",
            URL,
            {
                "latitude": ",".join(str(p.lat) for p in points),
                "longitude": ",".join(str(p.lon) for p in points),
                "hourly": "wind_speed_10m,rain,showers,snowfall",
                "wind_speed_unit": "mph",
                "precipitation_unit": "inch",
                "timezone": "UTC",
                "start_date": dates[0],
                "end_date": dates[1],
            },
        )
        places = data if isinstance(data, list) else [data]  # one point comes back unwrapped
        return [parse_hours(place["hourly"]) for place in places]
