"""Routing adapters. Mapbox and OSRM answer in the same format, so they share one parser."""

from routing.domain.models import Point, Route
from routing.errors import NoRouteError, VendorError

from .http import get_json

METRES_PER_MILE = 1609.344
MAX_ROUTES = 3
MAX_SNAP_METRES = 20_000  # how far a place may be from the nearest road


def parse_routes(vendor: str, data: dict) -> list[Route]:
    code = data.get("code")
    if code in ("NoRoute", "NoSegment"):
        raise NoRouteError("No road route was found between these places.")
    if code != "Ok":
        raise VendorError(f"{vendor} could not plan this trip.")

    # Vendors silently move a place to the nearest road, even across an ocean.
    if any(place.get("distance", 0) > MAX_SNAP_METRES for place in data.get("waypoints", [])):
        raise NoRouteError("One of the places is too far from any road we can reach.")

    routes = [
        Route(
            id=route_id,
            path=tuple(Point(lat, lon) for lon, lat in raw["geometry"]["coordinates"]),
            distance_miles=raw["distance"] / METRES_PER_MILE,
            duration_minutes=raw["duration"] / 60,
        )
        for route_id, raw in zip("ABC", data["routes"][:MAX_ROUTES], strict=False)
        if raw["distance"] > 0
    ]
    if not routes:
        raise NoRouteError("Origin and destination are at the same place.")
    return routes


class OsrmRouting:
    vendor = "OSRM"
    url = "https://router.project-osrm.org/route/v1/driving/"

    def params(self) -> dict:
        return {"alternatives": "3", "overview": "full", "geometries": "geojson"}

    def routes(self, origin: Point, destination: Point) -> list[Route]:
        stops = f"{origin.lon},{origin.lat};{destination.lon},{destination.lat}"
        data = get_json(self.vendor, self.url + stops, self.params(), allowed=(200, 400, 422))
        return parse_routes(self.vendor, data)


class MapboxRouting(OsrmRouting):
    vendor = "Mapbox"
    url = "https://api.mapbox.com/directions/v5/mapbox/driving/"

    def __init__(self, token: str):
        self.token = token

    def params(self) -> dict:
        return {**super().params(), "alternatives": "true", "access_token": self.token}
