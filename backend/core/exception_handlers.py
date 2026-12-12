import logging
from sys import exception
from fastapi import HTTPException, Request
from fastapi.exception_handlers import http_exception_handler

logger = logging.getLogger("app.exceptions")


async def log_http_exception_handler(request: Request, exception: HTTPException):
    """
    Log HTTPException details before returning FastAPI's default JSON response.
    FastAPI exception handler middleware comes before out request_logging middleware. So
    we can't just use `except HTTPException` there, since if we do we no longer can handle that.
    """
    message = f"HTTP {exception.status_code} on {request.method} {request.url.path}: {exception.detail}"
    if exception.status_code >= 500:
        logger.exception(message)
    else:
        logger.warning(message)
    
    return await http_exception_handler(request, exception)
