"""Errors that carry their own HTTP status, so the API can report them all the same way."""


class PlanError(Exception):
    status = 500
    code = "internal_error"


class NoRouteError(PlanError):
    status = 422
    code = "no_route"


class ForecastUnavailableError(PlanError):
    status = 422
    code = "forecast_unavailable"


class VendorError(PlanError):
    status = 502
    code = "vendor_error"


class VendorTimeoutError(PlanError):
    status = 504
    code = "vendor_timeout"
