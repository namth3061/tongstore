"""
Base controller — thin glue between FastAPI router and service layer.
"""
from typing import Generic, TypeVar

Service = TypeVar("Service")


class BaseController(Generic[Service]):
    """Subclass and inject a concrete service in __init__."""

    def __init__(self, service: Service):
        self._svc = service
