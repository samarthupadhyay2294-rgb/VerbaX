from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Any

import json


class UnicodeJSONResponse(JSONResponse):
    def render(self, content: Any) -> bytes:
        return json.dumps(
            content, ensure_ascii=False, allow_nan=False, separators=(",", ":")
        ).encode("utf-8")


from app.api.routes import engine, health, languages, translate, history
from app.config import get_settings
from app.core.logging import configure_logging
from app.database.connection import init_db
from app.core.exceptions import EngineError, TranslationError
from app.services.engine_manager import EngineManager
from app.utils.response import error_response, success_response

configure_logging()
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    em = EngineManager()
    app.state.engine_manager = em
    await em.ensure_ready()
    try:
        yield
    finally:
        await em.stop()


app = FastAPI(
    title="Language Translation Tool",
    version="1.0.0",
    description="Backend that manages a local LibreTranslate installation.",
    lifespan=lifespan,
    docs_url="/docs",
    openapi_url="/openapi.json",
    default_response_class=UnicodeJSONResponse,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api")
app.include_router(engine.router, prefix="/api")
app.include_router(languages.router, prefix="/api")
app.include_router(translate.router, prefix="/api")
app.include_router(history.router, prefix="/api")


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return UnicodeJSONResponse(
        status_code=exc.status_code,
        content=error_response("request_error", str(exc.detail)),
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return UnicodeJSONResponse(
        status_code=422,
        content=error_response("validation_error", "Invalid request input."),
    )


@app.exception_handler(EngineError)
async def engine_error_handler(request: Request, exc: EngineError):
    return UnicodeJSONResponse(
        status_code=502,
        content=error_response("engine_error", str(exc)),
    )


@app.exception_handler(TranslationError)
async def translation_error_handler(request: Request, exc: TranslationError):
    return UnicodeJSONResponse(
        status_code=400,
        content=error_response("translation_error", str(exc)),
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return UnicodeJSONResponse(
        status_code=500,
        content=error_response("internal_error", "An internal error occurred."),
    )
