from django.urls import path

from routing.api import HealthView, PlanView

urlpatterns = [
    path("api/health/", HealthView.as_view()),
    path("api/plan/", PlanView.as_view()),
]
