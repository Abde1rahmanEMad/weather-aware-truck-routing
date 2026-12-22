import os

import django
import pytest

os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings"
os.environ["MAPBOX_TOKEN"] = ""
os.environ["DJANGO_ALLOWED_HOSTS"] = "testserver"
django.setup()


@pytest.fixture(autouse=True)
def clean_cache():
    from django.core.cache import cache

    cache.clear()


@pytest.fixture(autouse=True)
def no_network(monkeypatch):
    """Tests must never call a real vendor, and never wait for a retry."""

    def refuse(*args, **kwargs):
        raise AssertionError("A test tried to use the network")

    monkeypatch.setattr("requests.get", refuse)
    monkeypatch.setattr("time.sleep", lambda seconds: None)
