from fastapi import APIRouter, HTTPException, Request

from app.config import get_settings
from app.services.engine_manager import EngineManager
from app.services.language_service import LanguageService
from app.services.translation.model_manager import ModelManager
from app.utils.response import error_response, success_response

router = APIRouter(tags=["languages"])


@router.get("/languages")
async def list_languages(request: Request) -> dict:
    em = request.app.state.engine_manager
    await em.ensure_ready()
    svc = LanguageService(em.engine_url)
    try:
        languages = await svc.get_languages()
    except Exception as exc:
        await svc.aclose()
        raise HTTPException(status_code=502, detail=str(exc))
    await svc.aclose()
    return success_response({"languages": languages})


@router.get("/languages/refresh")
async def refresh_languages(request: Request) -> dict:
    em = request.app.state.engine_manager
    await em.ensure_ready()
    model_mgr = ModelManager(em.engine_url)
    await model_mgr.refresh()
    await model_mgr.aclose()
    return success_response({"refreshed": True})


@router.get("/languages/pairs")
async def list_translation_pairs(request: Request) -> dict:
    em = request.app.state.engine_manager
    await em.ensure_ready()
    model_mgr = ModelManager(em.engine_url)
    await model_mgr.refresh()
    installed = model_mgr.installed_packages
    installed_dirs = {
        f"{pkg.from_code} -> {pkg.to_code}": {"installed": True}
        for pkg in installed
    }
    await model_mgr.aclose()
    return success_response({"pairs": installed_dirs})