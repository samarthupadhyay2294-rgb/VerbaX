from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

from app.config import get_settings
from app.core.exceptions import EngineError
from app.core.logging import get_logger

logger = get_logger(__name__)

# Ensure argostranslate can be imported even if installed in the engine's virtualenv
_HAS_ARGOS = False
try:
    import argostranslate.package  # type: ignore[import]
    _HAS_ARGOS = True
except ImportError:
    try:
        settings = get_settings()
        candidates = []
        if settings.libretranslate_install_dir:
            candidates.append(Path(settings.libretranslate_install_dir) / "venv" / "Lib" / "site-packages")
        if settings.libretranslate_python_executable:
            candidates.append(Path(settings.libretranslate_python_executable).resolve().parent.parent / "Lib" / "site-packages")
        # Standard default engine path on this machine
        candidates.append(Path("C:/Users/Samarth upadhyay/Translation-Engine/venv/Lib/site-packages"))

        for cand in candidates:
            if cand.exists() and str(cand) not in sys.path:
                sys.path.append(str(cand))
        import argostranslate.package  # type: ignore[import]
        _HAS_ARGOS = True
    except Exception:
        pass


class ModelManager:
    """Discovers installed translation capabilities without changing the engine installation.

    Uses Argos Translate's package management to report available language directions,
    detect missing models, and provide installation guidance.
    """

    def __init__(self, engine_url: str = "http://127.0.0.1:5000") -> None:
        self.engine_url = engine_url.rstrip("/")
        self._installed_packages: list[Any] | None = None
        self._available_packages: list[Any] | None = None

    async def refresh(self) -> None:
        """Refresh installed and available package metadata."""
        if not _HAS_ARGOS:
            logger.debug("argostranslate not available; model metadata refresh skipped")
            self._installed_packages = []
            self._available_packages = []
            return
        try:
            import argostranslate.package as package  # type: ignore[assignment]

            self._installed_packages = package.get_installed_packages()
            self._available_packages = package.get_available_packages()
        except Exception as exc:
            logger.error("Failed to refresh model metadata: %s", exc)
            self._installed_packages = []
            self._available_packages = []

    async def aclose(self) -> None:
        pass

    @property
    def installed_packages(self) -> list[Any]:
        if self._installed_packages is None:
            if _HAS_ARGOS:
                try:
                    import argostranslate.package as package
                    self._installed_packages = package.get_installed_packages()
                except Exception:
                    self._installed_packages = []
            else:
                self._installed_packages = []
        return self._installed_packages or []

    def get_installed_pairs(self) -> set[tuple[str, str]]:
        """Return a set of (from_code, to_code) tuples for all installed models."""
        packages = self.installed_packages
        pairs = set()
        for pkg in packages:
            from_c = getattr(pkg, "from_code", None)
            to_c = getattr(pkg, "to_code", None)
            if from_c and to_c:
                pairs.add((str(from_c), str(to_c)))
        return pairs

    def get_installed_direction(self, from_code: str, to_code: str) -> bool:
        return (from_code, to_code) in self.get_installed_pairs()

    def get_installed_languages(self) -> dict[str, str]:
        pairs = self.get_installed_pairs()
        codes: set[str] = set()
        for f, t in pairs:
            codes.add(f)
            codes.add(t)
        return {code: code for code in codes}

    def get_missing_directions(
        self, supported_from: list[str], supported_to: list[str]
    ) -> list[dict[str, str]]:
        installed_pairs = self.get_installed_pairs()
        missing: list[dict[str, str]] = []
        for f in supported_from:
            for t in supported_to:
                if (f, t) in installed_pairs:
                    missing.append({"from": f, "to": t, "installed": True})
                else:
                    missing.append({"from": f, "to": t, "installed": False})
        return missing

    def report(self) -> dict[str, Any]:
        packages = self.installed_packages
        installed_dirs = {
            f"{pkg.from_code} -> {pkg.to_code}": str(getattr(pkg, "package_path", ""))
            for pkg in packages
        }
        return {
            "installed_directions": installed_dirs,
            "total_installed": len(packages),
        }
