from fastapi import APIRouter, Request

from app.services.engine_manager import EngineManager
from app.services.language_service import LanguageService
from app.utils.response import success_response

router = APIRouter(tags=["health"])


@router.get("/health")
async def backend_health(request: Request) -> dict:
    em: EngineManager | None = getattr(request.app.state, "engine_manager", None)
    engine_running = False
    if em:
        try:
            engine_running = await em.is_running()
        except Exception:
            engine_running = False

    available_languages_count = 0
    supported_pairs_count = 0
    if em and engine_running:
        try:
            lang_svc = LanguageService(em.engine_url)
            langs = await lang_svc.get_languages()
            available_languages_count = len(langs)
            supported_pairs_count = sum(len(l.get("targets", [])) for l in langs)
            await lang_svc.aclose()
        except Exception:
            pass

    engine_status = "connected" if engine_running else "disconnected"

    return success_response(
        {
            "status": "ok",
            "backend": "healthy",
            "libretranslate_connected": engine_running,
            "available_languages_count": available_languages_count,
            "supported_pairs_count": supported_pairs_count,
            "engine_status": engine_status,
        }
    )
