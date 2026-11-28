import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.exceptions import EngineError, TranslationError
from app.core.logging import get_logger
from app.database.connection import get_db
from app.database.models import Translation
from app.schemas.translation import TranslateRequest
from app.services.language_service import LanguageService
from app.services.translation_service import TranslationService
from app.services.translation.model_manager import ModelManager
from app.utils.response import error_response, success_response

router = APIRouter(tags=["translate"])
logger = get_logger(__name__)


@router.post("/translate")
async def translate_text(
    request: Request, body: TranslateRequest, db: Session = Depends(get_db)
) -> dict:
    em = request.app.state.engine_manager
    await em.ensure_ready()
    source = body.source_language
    target = body.target_language

    if source == target and source != "auto":
        raise HTTPException(
            status_code=400,
            detail=error_response(
                "same_language", "Source and target languages must differ."
            )["error"],
        )

    lang_svc = LanguageService(em.engine_url)
    model_mgr = ModelManager(em.engine_url)
    tsvc = TranslationService(em.engine_url)

    try:
        if source != "auto" and not await lang_svc.is_language_supported(source):
            raise HTTPException(
                status_code=400,
                detail=error_response(
                    "unsupported_language", f"Unsupported source language: {source}"
                )["error"],
            )
        if not await lang_svc.is_language_supported(target):
            raise HTTPException(
                status_code=400,
                detail=error_response(
                    "unsupported_language", f"Unsupported target language: {target}"
                )["error"],
            )
        if source != "auto" and not await lang_svc.is_direction_supported(source, target):
            raise HTTPException(
                status_code=400,
                detail=error_response(
                    "unsupported_language_pair",
                    f"Unsupported translation direction: {source} -> {target}",
                )["error"],
            )

        translated = await tsvc.translate(body.text, source, target)
    finally:
        await tsvc.aclose()
        await lang_svc.aclose()
        await model_mgr.aclose()

    # Persist to history. A history failure must not fail the translation
    # response — translation already succeeded at this point.
    try:
        db.add(
            Translation(
                source_text=body.text,
                translated_text=translated,
                source_language=None if source == "auto" else source,
                target_language=target,
                detected_language=None,
                character_count=len(body.text),
            )
        )
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Failed to persist translation to history")

    return success_response(
        {
            "translatedText": translated,
            "source": source,
            "target": target,
            "original_text": body.text,
            "translated_text": translated,
            "source_language": source,
            "target_language": target,
            "success": True,
        }
    )


@router.post("/translate/detect")
async def detect_language(request: Request) -> dict:
    """Detect the source language of the given text.

    Request: { "text": "Hello, world" }
    """
    body = await request.json()
    text = body.get("text", "") if isinstance(body, dict) else ""
    if not text or not text.strip():
        raise HTTPException(
            status_code=400,
            detail=error_response(
                "empty_text", "Text to detect is empty."
            )["error"],
        )

    em = request.app.state.engine_manager
    await em.ensure_ready()

    detected_language = ""
    confidence = None

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                f"{em.engine_url}/detect", json={"q": text}
            )
            if resp.status_code == 200:
                data = resp.json()
                if data and isinstance(data, list) and len(data) > 0:
                    detected = data[0]
                    detected_language = detected.get("language", "")
                    confidence = detected.get("confidence")
    except Exception:
        detected_language = ""
        confidence = None

    return success_response(
        {
            "original_text": text,
            "translated_text": "",
            "source_language": detected_language or "auto",
            "target_language": "auto",
            "success": True,
            "detected_source_language": detected_language,
        }
    )