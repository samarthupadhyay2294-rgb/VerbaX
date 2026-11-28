from fastapi import APIRouter, Request

from app.services.engine_manager import EngineManager
from app.utils.response import success_response

router = APIRouter(tags=["engine"])


@router.get("/engine/status")
async def engine_status(request: Request) -> dict:
    em: EngineManager = request.app.state.engine_manager
    return success_response(await em.status())


@router.get("/engine/health")
async def engine_health(request: Request) -> dict:
    em: EngineManager = request.app.state.engine_manager
    healthy = await em.is_running()
    return success_response({"healthy": healthy})
