"""HTTP layer: read the request, call the planner, return JSON."""

from datetime import datetime

from django.conf import settings
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView, exception_handler

from .errors import PlanError
from .planner import Planner
from .providers.directions import MapboxRouting, OsrmRouting
from .providers.fakes import ScenarioWeather
from .providers.open_meteo import OpenMeteoWeather
from .serializers import TripSerializer, plan_json


def make_planner(scenario: str, storm_start: datetime | None) -> Planner:
    routing = MapboxRouting(settings.MAPBOX_TOKEN) if settings.MAPBOX_TOKEN else OsrmRouting()
    weather = ScenarioWeather(storm_start) if scenario == "storm" else OpenMeteoWeather()
    return Planner(routing, weather)


class HealthView(APIView):
    def get(self, request):
        return Response({"status": "ok"})


class PlanView(APIView):
    throttle_classes = [AnonRateThrottle]

    def post(self, request):
        serializer = TripSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        planner = make_planner(data["scenario"], data.get("storm_start"))
        return Response(plan_json(planner.plan(serializer.to_trip())))


def error_response(exc, context):
    """Every error has the same shape: {"error": {"code", "message", "fields"}}."""
    if isinstance(exc, PlanError):
        return Response(error_body(exc.code, str(exc)), status=exc.status)

    response = exception_handler(exc, context)
    if response is None:
        return None  # a real bug: let Django log it and answer 500
    if isinstance(exc, ValidationError):
        response.data = error_body("invalid_request", "Please check the trip details.", exc.detail)
    else:
        response.data = error_body(exc.default_code, str(exc.detail))
    return response


def error_body(code: str, message: str, fields=None) -> dict:
    return {"error": {"code": code, "message": message, "fields": fields or {}}}
