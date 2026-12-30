from fastapi import APIRouter,Request,status
from fastapi.responses import JSONResponse
from app.core.config import get_settings
from app.core.state import ServiceState
from app.db.pgvector import check_db

router = APIRouter(tags=["health"])

@router.get("/health/live")
async def health_live()->dict[str,str]:
    settings = get_settings()
    return {
        "status":"API berhasil terkoneksi",
        "service": settings.app_name,
        "version": settings.app_version,
    }

@router.get("/health")
async def health_check(request:Request) -> JSONResponse:
    settings = get_settings()
    state: ServiceState = request.app.state.service_state
    pgvector_status = await check_db(state.db_pool,configured=state.db_configured)
    state.pgvector_status = pgvector_status

    checks = {
        "pgvector": state.pgvector_status,
        "clip_model": state.clip_status,
        "ocr_engine": state.ocr_status,
        "reverse_search_api": state.reverse_search_status,
    }
    db_ready = state.pgvector_status == "up"
    models_ready = (
        state.clip_status == "loaded"
        and state.ocr_status in {"ready", "configured"}
    )
    hard_ready = db_ready and (models_ready if settings.strict_readiness else True)

    if not hard_ready:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "service": settings.app_name,
                "version": settings.app_version,
                "checks": checks,
            },
        )
    overall_status = (
        "degraded"
        if state.reverse_search_status in {"degraded","down"}
        else "ok"
    )
    return JSONResponse(
        status_code=status.HTTP_200_OK,
        content={
            "status": overall_status,
            "service": settings.app_name,
            "version": settings.app_version,
            "checks": checks,
        }
    )