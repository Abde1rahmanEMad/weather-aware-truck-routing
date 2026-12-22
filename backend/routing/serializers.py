"""Checks the request, and turns a finished plan into JSON."""

from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from .domain.models import Checkpoint, Point
from .planner import Plan, PlannedRoute, Trip

MAX_DAYS_AHEAD = 10  # the forecast covers 16 days, and we need 48 h after departure


class PlaceSerializer(serializers.Serializer):
    lat = serializers.FloatField(min_value=-90, max_value=90)
    lon = serializers.FloatField(min_value=-180, max_value=180)


class TripSerializer(serializers.Serializer):
    origin = PlaceSerializer()
    destination = PlaceSerializer()
    departure = serializers.DateTimeField()
    load_lb = serializers.FloatField(min_value=0, max_value=200_000)
    interval_miles = serializers.ChoiceField(choices=[10, 25, 50], default=25)
    scenario = serializers.ChoiceField(choices=["live", "storm"], default="live")
    storm_start = serializers.DateTimeField(required=False)

    def validate_departure(self, value):
        now = timezone.now()
        if value < now - timedelta(hours=1):
            raise serializers.ValidationError("Departure is in the past.")
        if value > now + timedelta(days=MAX_DAYS_AHEAD):
            raise serializers.ValidationError(
                f"Departure must be within the next {MAX_DAYS_AHEAD} days."
            )
        return value

    def validate(self, data):
        if data["origin"] == data["destination"]:
            raise serializers.ValidationError(
                {"destination": ["Destination must differ from origin."]}
            )
        return data

    def to_trip(self) -> Trip:
        data = self.validated_data
        return Trip(
            origin=Point(**data["origin"]),
            destination=Point(**data["destination"]),
            departure=data["departure"],
            load_lb=data["load_lb"],
            interval_miles=data["interval_miles"],
        )


def point_json(point: Point) -> list[float]:
    return [round(point.lon, 5), round(point.lat, 5)]  # map libraries expect [lon, lat]


def checkpoint_json(checkpoint: Checkpoint) -> dict:
    weather = checkpoint.weather
    return {
        "mile": round(checkpoint.mile, 1),
        "position": point_json(checkpoint.point),
        "eta": checkpoint.eta.isoformat(),
        "wind_mph": weather.wind_mph,
        "rain_in_hr": weather.rain_in_hr,
        "snow_in_hr": weather.snow_in_hr,
        "level": int(checkpoint.level),
        "reasons": checkpoint.reasons,
    }


def route_json(planned: PlannedRoute) -> dict:
    route, summary = planned.ranked.route, planned.ranked.summary
    return {
        "id": route.id,
        "distance_miles": round(route.distance_miles, 1),
        "duration_minutes": round(route.duration_minutes),
        "summary": {
            "miles_by_level": summary.miles_by_level,
            "no_travel_count": summary.no_travel_count,
            "severe_miles": summary.severe_miles,
            "high_miles": summary.high_miles,
            "average_risk": summary.average_risk,
            "worst_index": summary.worst_index,
            "blocked": summary.blocked,
        },
        "checkpoints": [checkpoint_json(c) for c in planned.checkpoints],
        "segments": [[point_json(p) for p in segment] for segment in planned.segments],
    }


def plan_json(plan: Plan) -> dict:
    return {
        "simulated": plan.simulated,
        "recommended_id": plan.routes[0].ranked.route.id,
        "all_blocked": all(p.ranked.summary.blocked for p in plan.routes),
        "explanation": plan.explanation,
        "routes": [route_json(p) for p in plan.routes],
        "departures": [
            {
                "departure": option.departure.isoformat(),
                "route_id": option.route_id,
                "level": int(option.level),
            }
            for option in plan.departures
        ],
        "best_departure": plan.best_departure,
        "heatmap": {
            "start": plan.heatmap_start.isoformat(),
            "points": [{"position": point_json(h.point), "levels": h.levels} for h in plan.heatmap],
        },
    }
