from __future__ import annotations

import asyncio
import os
import time
from pathlib import Path
from typing import Any

import httpx

from app.config import get_settings
from app.core.exceptions import (
    EngineError,
    EngineStartupError,
)
from app.core.logging import get_logger

logger = get_logger(__name__)


class EngineManager:
    """Manages the LibreTranslate process lifecycle.

    Detects an already-running engine and reuses it. Otherwise launches the
    existing LibreTranslate installation and owns that process for the lifetime
    of this backend instance.
    """

    def __init__(self) -> None:
        settings = get_settings()
        self.engine_url = settings.libretranslate_url.rstrip("/")
        self.host = settings.libretranslate_host
        self.port = settings.libretranslate_port
        self.startup_timeout = settings.engine_startup_timeout
        self.shutdown_timeout = settings.engine_shutdown_timeout

        self.executable: Path | None = None
        if settings.libretranslate_executable_path:
            self.executable = Path(settings.libretranslate_executable_path)
        self.install_dir: Path | None = settings.libretranslate_install_dir

        self._process: asyncio.subprocess.Process | None = None
        self._owned = False
        self._startup_error: str | None = None
        self._lock = asyncio.Lock()
        self._client: httpx.AsyncClient | None = None

    @property
    def owned(self) -> bool:
        return self._owned

    @property
    def startup_error(self) -> str | None:
        return self._startup_error

    @property
    def pid(self) -> int | None:
        if self._process is None:
            return None
        return self._process.pid

    def _client_instance(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(timeout=5.0)
        return self._client

    async def _health(self) -> bool:
        try:
            resp = await self._client_instance().get(f"{self.engine_url}/health")
            return resp.status_code == 200
        except Exception:
            return False

    async def is_running(self) -> bool:
        return await self._health()

    async def _read_stderr_tail(self, log_path: Path, lines: int = 30) -> str:
        try:
            text = log_path.read_text(encoding="utf-8", errors="replace")
        except Exception:
            return ""
        kept = text.splitlines()[-lines:]
        return "\n".join(kept)

    async def start(self) -> bool:
        """Start the engine if not already running. Returns True when ready."""
        async with self._lock:
            if self._process is not None or await self._health():
                # Already running (pre-existing or started by us). Reuse.
                self._owned = False
                self._startup_error = None
                logger.info("Engine already running at %s", self.engine_url)
                return True

            if self.executable is None or not self.executable.exists():
                self._startup_error = f"LibreTranslate executable not found: {self.executable}"
                logger.error(self._startup_error)
                raise EngineStartupError(self._startup_error)

            log_dir = Path("data")
            log_dir.mkdir(parents=True, exist_ok=True)
            err_log = log_dir / "engine_stderr.log"

            args = [
                str(self.executable),
                "--host",
                self.host,
                "--port",
                str(self.port),
            ]
            logger.info("Starting LibreTranslate: %s", " ".join(args))

            err_file = open(err_log, "ab", buffering=0)
            try:
                self._process = await asyncio.create_subprocess_exec(
                    *args,
                    cwd=str(self.install_dir) if self.install_dir else None,
                    env=os.environ.copy(),
                    stdout=asyncio.subprocess.DEVNULL,
                    stderr=err_file,
                )
            except Exception as exc:
                err_file.close()
                self._startup_error = f"Failed to launch LibreTranslate: {exc}"
                logger.error(self._startup_error)
                raise EngineStartupError(self._startup_error) from exc

            self._owned = True
            self._startup_error = None

            deadline = time.monotonic() + self.startup_timeout
            while time.monotonic() < deadline:
                # Detect early process termination.
                if self._process.returncode is not None:
                    tail = await self._read_stderr_tail(err_log)
                    self._startup_error = (
                        f"LibreTranslate exited during startup (code "
                        f"{self._process.returncode}). Last stderr: {tail}"
                    )
                    logger.error(self._startup_error)
                    err_file.close()
                    self._process = None
                    self._owned = False
                    raise EngineStartupError(self._startup_error)

                if await self._health():
                    logger.info("Engine ready at %s (pid=%s)", self.engine_url, self.pid)
                    err_file.close()
                    return True

                await asyncio.sleep(1.0)

            # Timeout: stop the process we started.
            self._startup_error = (
                f"Engine did not become healthy within {self.startup_timeout}s"
            )
            logger.error(self._startup_error)
            await self._stop_process(force=True)
            self._owned = False
            err_file.close()
            raise EngineStartupError(self._startup_error)

    async def _stop_process(self, force: bool = False) -> None:
        if self._process is None:
            return
        proc = self._process
        try:
            if force or proc.returncode is not None:
                return
            proc.terminate()
            try:
                await asyncio.wait_for(proc.wait(), timeout=self.shutdown_timeout)
            except asyncio.TimeoutError:
                proc.kill()
                await proc.wait()
        except Exception as exc:
            logger.warning("Error stopping engine process: %s", exc)
        finally:
            self._process = None

    async def stop(self) -> None:
        """Stop only the engine process owned by this backend."""
        async with self._lock:
            if not self._owned:
                logger.info("Engine not owned by backend; leaving it running")
                self._process = None
                return
            await self._stop_process(force=False)
            self._owned = False
            self._process = None
            logger.info("Engine stopped")
        await self._close_client()

    async def _close_client(self) -> None:
        if self._client is not None:
            await self._client.aclose()
            self._client = None

    async def status(self) -> dict[str, Any]:
        healthy = await self._health()
        running = self._process is not None or healthy
        return {
            "running": running,
            "healthy": healthy,
            "owned": self._owned,
            "engine_url": self.engine_url,
            "pid": self.pid,
            "startup_error": self._startup_error,
        }

    async def ensure_ready(self) -> None:
        if not await self._health():
            await self.start()
        else:
            self._owned = False
            self._startup_error = None
