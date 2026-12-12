import logging
from asgi_correlation_id import CorrelationIdMiddleware
from fastapi import FastAPI, HTTPException, status

from core.exception_handlers import log_http_exception_handler
from core.logging import setup_logging
from core.middleware import log_requests

setup_logging()
logger = logging.getLogger(__name__)

app = FastAPI()

app.add_exception_handler(HTTPException, log_http_exception_handler)
app.middleware("http")(log_requests)
app.add_middleware(CorrelationIdMiddleware)  # Last = outermost layer (sets ID first)


@app.get("/")
async def main():
    logger.info("Server up and running..")
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Sorry")
    return {"message": "Pluto is up and running!!!"}
