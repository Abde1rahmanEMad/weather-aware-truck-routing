import time

import requests

from routing.errors import VendorError, VendorTimeoutError

TIMEOUT_SECONDS = 8
RETRY_WAIT_SECONDS = 1


def get_json(vendor: str, url: str, params: dict, allowed: tuple[int, ...] = (200,)):
    """GET with a timeout and one retry when the vendor is busy, slow or unreachable.

    Messages never include the URL, because it can contain a token.
    """
    for is_last_try in (False, True):
        try:
            response = requests.get(url, params=params, timeout=TIMEOUT_SECONDS)
        except requests.Timeout:
            error = VendorTimeoutError(f"{vendor} took too long to answer.")
        except requests.RequestException:
            error = VendorError(f"{vendor} could not be reached.")
        else:
            if response.status_code in allowed:
                try:
                    return response.json()
                except ValueError:
                    raise VendorError(f"{vendor} sent an unreadable answer.") from None
            error = VendorError(f"{vendor} answered with status {response.status_code}.")
            if response.status_code != 429 and response.status_code < 500:
                raise error
        if is_last_try:
            raise error
        time.sleep(RETRY_WAIT_SECONDS)
