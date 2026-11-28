from __future__ import annotations

import time
from typing import Any

import httpx

from app.core.exceptions import EngineError
from app.core.logging import get_logger
from app.services.translation.model_manager import ModelManager

logger = get_logger(__name__)


class LanguageService:
    """Calls the LibreTranslate /languages endpoint and normalizes the result.

    Uses LibreTranslate dynamic discovery as the source of truth for language codes and names,
    and filters supported target directions against the installed translation models.
    Supports caching with TTL and refresh.
    """

    def __init__(self, base_url: str, client: httpx.AsyncClient | None = None) -> None:
        self.base_url = base_url.rstrip("/")
        self._owns_client = client is None
        self._client = client or httpx.AsyncClient(timeout=15.0)
        self._cache: list[dict[str, Any]] | None = None
        self._cache_at: float = 0.0
        self._ttl = 60.0
        self._supported_codes: set[str] | None = None
        self._model_manager = ModelManager(self.base_url)

    def _get_installed_pairs(self) -> set[tuple[str, str]]:
        return self._model_manager.get_installed_pairs()

    async def get_languages(self) -> list[dict[str, Any]]:
        now = time.monotonic()
        if self._cache is not None and (now - self._cache_at) < self._ttl:
            return self._cache

        try:
            resp = await self._client.get(f"{self.base_url}/languages")
        except Exception as exc:
            logger.error("Language request failed: %s", exc)
            raise EngineError("Translation engine is unreachable.") from exc

        if resp.status_code != 200:
            raise EngineError(f"Language endpoint responded with status {resp.status_code}.")

        data = resp.json()
        raw_list = data.get("value", data) if isinstance(data, dict) else data

        installed_pairs = self._get_installed_pairs()

        normalized: list[dict[str, Any]] = []
        for item in raw_list:
            code = str(item.get("code", "")).strip()
            name = item.get("name") or code
            raw_targets = item.get("targets", []) or []

            # Filter targets to installed directions (and exclude self-translation)
            if installed_pairs:
                filtered_targets = [
                    str(t) for t in raw_targets
                    if str(t) != code and (code, str(t)) in installed_pairs
                ]
            else:
                filtered_targets = [str(t) for t in raw_targets if str(t) != code]

            normalized.append(
                {
                    "code": code,
                    "name": name,
                    "targets": filtered_targets,
                }
            )

        self._cache = normalized
        self._cache_at = now
        self._supported_codes = {lang["code"] for lang in normalized}
        return normalized

    async def refresh(self) -> list[dict[str, Any]]:
        """Force refresh language metadata from the engine, bypassing cache."""
        self._cache = None
        self._supported_codes = None
        await self._model_manager.refresh()
        return await self.get_languages()

    async def is_direction_supported(self, source: str, target: str) -> bool:
        if source == target and source != "auto":
            return False

        languages = await self.get_languages()
        if source == "auto":
            # Any language that can be translated into is valid
            all_targets = set()
            for lang in languages:
                all_targets.update(lang.get("targets", []))
            return target in all_targets

        for lang in languages:
            if lang["code"] == source:
                return target in lang.get("targets", [])
        return False

    async def is_language_supported(self, code: str) -> bool:
        if code == "auto":
            return True
        if self._supported_codes is None:
            await self.get_languages()
        return bool(self._supported_codes and code in self._supported_codes)

    async def aclose(self) -> None:
        if self._owns_client and self._client is not None:
            await self._client.aclose()
        await self._model_manager.aclose()
