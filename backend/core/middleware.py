import logging
import time
from fastapi import Request

logger = logging.getLogger("app.requests")


async def log_requests(request: Request, call_next):
    """Log each HTTP request's duration, status code, and any unhandled errors."""
    start = time.perf_counter()
    try:
        response = await call_next(request)
        elapsed = time.perf_counter() - start
        logger.info(
            f"{request.method} {request.url.path} {response.status_code} {elapsed:.3f}s"
        )
        return response
    except Exception:
        elapsed = time.perf_counter() - start
        logger.exception(
            f"Error occurred for {request.method} {request.url.path} ({elapsed:.3f}s)"
        )
        raise
