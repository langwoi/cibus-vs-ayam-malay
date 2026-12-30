from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.api.routes.health import router as health_router
from app.core.config import get_settings
from app.core.state import ServiceState
from app.db.pgvector import close_db, init_db
from app.api.routes.audit import router as audit_router
from app.services.ocr import getClient
import os
from fastapi.middleware.cors import CORSMiddleware


raw_origins = os.getenv(
    "CORS_ORIGIN",
    "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173",
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    state = ServiceState(
        db_configured = bool(settings.database_url.strip()),
        ocr_status="configured" if _gemini_is_configured() else "not_configured",
        reverse_search_status=(
            "configured"
            if settings.reverse_search_api_key.strip()
            else "not_configured"
        ),
    )
    pool,pg_status = await init_db(
        database_url=settings.database_url,
        min_size=settings.db_pool_min_size,
        max_size=settings.db_pool_max_size,
        timeout_sec=settings.db_connect_timeout_sec
    )
    state.db_pool = pool
    state.pgvector_status = pg_status
    app.state.service_state = state
    try:
        yield
    finally:
        await close_db(state.db_pool)

settings = get_settings()


def _gemini_is_configured() -> bool:
    try:
        getClient()
    except RuntimeError:
        return False
    return True


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
)
alowed_origin = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=alowed_origin,
    allow_credentials= True,
    allow_methods=["*"],
    allow_headers=["*"]
)
app.include_router(health_router)
app.include_router(audit_router)