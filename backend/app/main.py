import asyncio
import logging
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .auth_provider import AuthProblem
from .config import Settings
from .connectors.github_org import GitHubOrgConnector
from .db import create_database_engine
from .mail_capture import CapturedInbox
from .routers.auth import RecoveryRateLimit, router as auth_router
from .routers.connectors import router as connector_router
from .routers.deliveries import router as delivery_router
from .routers.employees import router as employee_router
from .supabase_auth import SupabaseAuth
from .test_auth import DemoAuth
from .worker.outbox import OutboxWorker

logger = logging.getLogger(__name__)
LOOPBACK = {"localhost", "127.0.0.1", "::1"}


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    inbox = (
        CapturedInbox(settings.dev_mail_directory, settings.reset_url)
        if settings.dev_mail_capture else None
    )

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if settings.auth_mode == "test":
            app.state.auth_provider = DemoAuth(settings.dev_test_password.get_secret_value(), inbox)
            yield
        elif settings.live_auth_configured:
            engine = create_database_engine(settings.database_url.get_secret_value())
            app.state.database = engine
            try:
                async with httpx.AsyncClient(
                    base_url=f"{settings.supabase_url.rstrip('/')}/auth/v1/", timeout=10.0
                ) as client, httpx.AsyncClient(timeout=5.0, trust_env=False) as github_client:
                    app.state.auth_provider = SupabaseAuth(settings, client, engine, inbox)
                    github = GitHubOrgConnector(
                        github_client, settings.github_test_org, settings.github_org_token.get_secret_value(),
                    )
                    outbox_worker = OutboxWorker(engine, github)
                    app.state.outbox_worker = outbox_worker
                    worker = asyncio.create_task(outbox_worker.run()) if settings.outbox_worker_enabled else None
                    try:
                        yield
                    finally:
                        app.state.outbox_worker = None
                        if worker is not None:
                            worker.cancel()
                            await asyncio.gather(worker, return_exceptions=True)
            finally:
                app.state.database = None
                await engine.dispose()
        else:
            logger.warning("Supabase auth is unavailable until the backend configuration is complete.")
            yield

    app = FastAPI(title="Employee Lifecycle Hub", version="1.0.0", lifespan=lifespan)
    app.state.auth_provider = None
    app.state.database = None
    app.state.outbox_worker = None
    app.state.outbox_inline_drain = settings.outbox_inline_drain
    app.state.recovery_limit = RecoveryRateLimit()
    app.include_router(auth_router)
    app.include_router(employee_router)
    app.include_router(connector_router)
    app.include_router(delivery_router)

    @app.middleware("http")
    async def protect_private_responses(request: Request, call_next):
        if settings.auth_mode == "test" or settings.dev_mail_capture:
            if not request.client or request.client.host not in LOOPBACK:
                return JSONResponse({"detail": "This mode is available on localhost only."}, status_code=403)
        response = await call_next(request)
        if request.url.path.startswith(("/api/auth/", "/api/employees", "/api/connectors", "/api/deliveries", "/api/events")):
            response.headers["Cache-Control"] = "no-store"
            response.headers["Referrer-Policy"] = "no-referrer"
        return response

    if settings.auth_mode == "test" or settings.dev_mail_capture:
        app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "[::1]"])
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_origin],
        allow_methods=["GET", "POST"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.exception_handler(AuthProblem)
    async def auth_error(request: Request, exc: AuthProblem) -> JSONResponse:
        return JSONResponse(
            {"detail": exc.public_message}, status_code=exc.status, headers=exc.headers
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
        # FastAPI's default 422 payload can echo submitted passwords and recovery credentials.
        return JSONResponse({"detail": "Check the submitted fields and try again."}, status_code=422)

    @app.exception_handler(SQLAlchemyError)
    async def database_error(request: Request, exc: SQLAlchemyError) -> JSONResponse:
        logger.error("A database operation failed.")
        return JSONResponse({"detail": "The database operation failed."}, status_code=500)

    @app.get("/api/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
