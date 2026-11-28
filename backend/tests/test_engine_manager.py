import asyncio

import pytest
import httpx

import app.services.engine_manager as em_module
from app.services.engine_manager import EngineManager
from app.core.exceptions import EngineStartupError

from conftest import FakeProcess, FakeClient


def patch_clock(monkeypatch, em, timeout):
    clock = {"now": 0.0}
    em.startup_timeout = timeout
    em.shutdown_timeout = 0

    async def fake_sleep(secs):
        clock["now"] += secs

    monkeypatch.setattr(em_module.asyncio, "sleep", fake_sleep)
    monkeypatch.setattr(em_module.time, "monotonic", lambda: clock["now"])
    return clock


@pytest.mark.asyncio
async def test_is_running_when_healthy(em_with_exe):
    em = em_with_exe
    em._client = FakeClient(health=True)
    assert await em.is_running() is True


@pytest.mark.asyncio
async def test_is_running_when_unhealthy(em_with_exe):
    em = em_with_exe
    em._client = FakeClient(health=False)
    assert await em.is_running() is False


@pytest.mark.asyncio
async def test_start_reuses_existing_engine(em_with_exe, monkeypatch):
    em = em_with_exe
    em._client = FakeClient(health=True)
    launched = []

    async def fake_exec(*args, **kwargs):
        launched.append(args)
        return FakeProcess()

    monkeypatch.setattr(em_module.asyncio, "create_subprocess_exec", fake_exec)

    result = await em.start()

    assert result is True
    assert em.owned is False
    assert launched == []


@pytest.mark.asyncio
async def test_start_successful(em_with_exe, monkeypatch):
    em = em_with_exe
    em._client = FakeClient(health=False)
    launched = []

    async def fake_exec(*args, **kwargs):
        launched.append(args)
        em._client.health = True
        return FakeProcess(returncode=None)

    monkeypatch.setattr(em_module.asyncio, "create_subprocess_exec", fake_exec)
    patch_clock(monkeypatch, em, 5)

    result = await em.start()

    assert result is True
    assert em.owned is True
    assert em._process is not None
    assert len(launched) == 1
    assert em.startup_error is None


@pytest.mark.asyncio
async def test_start_process_exits_early(em_with_exe, monkeypatch):
    em = em_with_exe
    em._client = FakeClient(health=False)
    proc = FakeProcess(returncode=1)

    async def fake_exec(*args, **kwargs):
        return proc

    monkeypatch.setattr(em_module.asyncio, "create_subprocess_exec", fake_exec)
    patch_clock(monkeypatch, em, 5)

    with pytest.raises(EngineStartupError):
        await em.start()

    assert em._process is None
    assert em.owned is False
    assert em.startup_error is not None


@pytest.mark.asyncio
async def test_start_timeout(em_with_exe, monkeypatch):
    em = em_with_exe
    em._client = FakeClient(health=False)

    async def fake_exec(*args, **kwargs):
        return FakeProcess(returncode=None)

    monkeypatch.setattr(em_module.asyncio, "create_subprocess_exec", fake_exec)
    patch_clock(monkeypatch, em, 1)

    with pytest.raises(EngineStartupError):
        await em.start()

    assert em.owned is False
    assert em._process is None
    assert em.startup_error is not None
    assert "within" in em.startup_error.lower()


@pytest.mark.asyncio
async def test_duplicate_startup_prevention(em_with_exe, monkeypatch):
    em = em_with_exe
    em._client = FakeClient(health=False)
    launched = []

    async def fake_exec(*args, **kwargs):
        launched.append(args)
        em._client.health = True
        await asyncio.sleep(0.05)
        return FakeProcess(returncode=None)

    monkeypatch.setattr(em_module.asyncio, "create_subprocess_exec", fake_exec)
    patch_clock(monkeypatch, em, 5)

    results = await asyncio.gather(em.start(), em.start())

    assert len(launched) == 1
    assert all(r is True for r in results)


@pytest.mark.asyncio
async def test_stop_owned_engine(em_with_exe):
    em = em_with_exe
    em._owned = True
    proc = FakeProcess(returncode=None)
    em._process = proc

    await em.stop()

    assert proc.returncode == -1
    assert em.owned is False
    assert em._process is None


@pytest.mark.asyncio
async def test_stop_does_not_terminate_unowned_engine(em_with_exe):
    em = em_with_exe
    em._owned = False
    proc = FakeProcess(returncode=None)
    em._process = proc

    await em.stop()

    assert proc.returncode is None
    assert em._process is None


@pytest.mark.asyncio
async def test_graceful_then_force_shutdown(em_with_exe):
    em = em_with_exe
    em._owned = True

    class ForceProcess(FakeProcess):
        def terminate(self):
            pass

    proc = ForceProcess(returncode=None)
    em._process = proc

    await em.stop()

    assert proc.returncode == -9
    assert em._process is None


@pytest.mark.asyncio
async def test_status_shape(em_with_exe):
    em = em_with_exe
    em._owned = True
    em._process = FakeProcess(returncode=None)
    em._client = FakeClient(health=True)

    status = await em.status()

    assert status["running"] is True
    assert status["healthy"] is True
    assert status["owned"] is True
    assert status["engine_url"] == em.engine_url
    assert status["pid"] == 1234
    assert status["startup_error"] is None


@pytest.mark.asyncio
async def test_windows_path_with_spaces_preserved(em_with_exe, monkeypatch, tmp_path):
    em = em_with_exe
    spaced = tmp_path / "my program dir" / "libretranslate.exe"
    spaced.parent.mkdir(parents=True, exist_ok=True)
    spaced.write_text("")
    em.executable = spaced
    em.startup_timeout = 5

    em._client = FakeClient(health=False)
    captured = {}

    async def fake_exec(*args, **kwargs):
        captured["args"] = args
        em._client.health = True
        return FakeProcess(returncode=None)

    monkeypatch.setattr(em_module.asyncio, "create_subprocess_exec", fake_exec)
    patch_clock(monkeypatch, em, 5)

    await em.start()

    assert "args" in captured
    assert isinstance(captured["args"], (list, tuple))
    # The path with spaces must be a single argument, not shell-split.
    assert str(spaced) in captured["args"]
    assert captured["args"][0] == str(spaced)
