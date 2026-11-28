from __future__ import annotations

from typing import Any

import httpx

from app.core.exceptions import (
    EmptyTextError,
    EngineError,
    SameLanguageError,
    TranslationError,
    UnsupportedLanguageError,
    UnsupportedLanguagePairError,
)
from app.core.logging import get_logger

logger = get_logger(__name__)


class TranslationEngine:
    """Wraps LibreTranslate HTTP communication.

    Responsible for:
    - Sending translation requests to the engine.
    - Processing engine responses.
    - Raising appropriate exceptions on failure.
    - Isolating engine communication from business logic.
    """

    def __init__(self, base_url: str, client: httpx.AsyncClient | None = None) -> None:
        self.base_url = base_url.rstrip("/")
        self._owns_client = client is None
        self._client = client or httpx.AsyncClient(timeout=30.0)

    async def translate(
        self,
        text: str,
        source_language: str,
        target_language: str,
    ) -> str:
        """Translate text from source to target language.

        Args:
            text: The text to translate.
            source_language: Source language code (or "auto").
            target_language: Target language code.

        Returns:
            The translated text.

        Raises:
            EmptyTextError: If text is empty or whitespace.
            UnsupportedLanguageError: If source or target is invalid.
            UnsupportedLanguagePairError: If the direction is unsupported.
            TranslationError: If the engine returns an error.
            EngineError: If the engine is unreachable.
        """
        if not text or not text.strip():
            raise EmptyTextError("Text to translate is empty.")

        payload: dict[str, Any] = {
            "q": text,
            "source": source_language,
            "target": target_language,
            "format": "text",
        }

        try:
            resp = await self._client.post(f"{self.base_url}/translate", json=payload)
        except Exception as exc:
            logger.error("Translation request failed: %s", exc)
            raise EngineError("Translation engine is unreachable.") from exc

        if resp.status_code == 400:
            body = self._error_body(resp)
            msg = body.get("error", "Invalid translation request.") if body else ""
            low = msg.lower()
            if "source" in low and "target" in low:
                raise UnsupportedLanguagePairError(
                    f"Unsupported translation direction: {source_language} -> {target_language}"
                )
            if "source" in low:
                raise UnsupportedLanguageError(f"Unsupported source language: {source_language}")
            if "target" in low:
                raise UnsupportedLanguageError(f"Unsupported target language: {target_language}")
            raise TranslationError(msg or "Translation request was rejected by the engine.")

        if resp.status_code >= 500:
            raise EngineError("Translation engine returned an error.")

        if resp.status_code != 200:
            raise EngineError(f"Translation engine responded with status {resp.status_code}.")

        data = resp.json()
        translated = data.get("translatedText", "")
        if translated is None:
            translated = ""
        return str(translated)

    @staticmethod
    def _error_body(resp: httpx.Response) -> dict[str, Any]:
        try:
            return resp.json()
        except Exception:
            return {}

    async def health(self) -> bool:
        """Check engine health via /health endpoint."""
        try:
            resp = await self._client.get(f"{self.base_url}/health")
            return resp.status_code == 200
        except Exception:
            return False

    async def aclose(self) -> None:
        if self._owns_client:
            await self._client.aclose()