import asyncio
from pathlib import Path

import pytest
import httpx

from app.main import app as real_app
from app.services.engine_manager import EngineManager


TESTS_DIR = Path(__file__).resolve().parent
DUMMY_EXE = TESTS_DIR / "_dummy_exe.exe"


class FakeProcess:
    def __init__(self, returncode=None, pid=1234):
        self.returncode = returncode
        self._pid = pid

    @property
    def pid(self):
        return self._pid

    async def wait(self):
        return self.returncode

    def terminate(self):
        self.returncode = self.returncode if self.returncode is not None else -1

    def kill(self):
        self.returncode = self.returncode if self.returncode is not None else -9


class FakeResponse:
    def __init__(self, status_code=200, json_data=None, text=""):
        self.status_code = status_code
        self._json = json_data or {}
        self.text = text

    def json(self):
        return dict(self._json)

    def raise_for_status(self):
        if self.status_code >= 400:
            raise httpx.HTTPStatusError("error", request=None, response=self)


class FakeClient:
    def __init__(self, health=True):
        self.health = health
        self.get_calls = 0

    async def get(self, url, **kwargs):
        self.get_calls += 1
        if self.health:
            return FakeResponse(200, {"status": "ok"})
        raise httpx.ConnectError("cannot connect")

    async def post(self, url, **kwargs):
        return FakeResponse(200, {"translatedText": "mocked translation"})

    async def aclose(self):
        pass


class MockEngineManager:
    def __init__(self, healthy=True, owned=False, url="http://127.0.0.1:5000"):
        self.healthy = healthy
        self.owned = owned
        self.engine_url = url
        self.stopped = False
        self.status_data = {
            "running": healthy,
            "healthy": healthy,
            "owned": owned,
            "engine_url": url,
            "pid": 1234 if owned else None,
            "startup_error": None,
        }

    async def status(self):
        return dict(self.status_data)

    async def is_running(self):
        return self.healthy

    async def ensure_ready(self):
        pass

    async def stop(self):
        self.stopped = True


@pytest.fixture(autouse=True)
def isolated_db(monkeypatch, tmp_path):
    """Route every test onto a per-test temporary SQLite database.

    Prevents tests (e.g. translate-history persistence) from reading or
    writing the developer database at backend/data/app.db.
    """
    import app.database.connection as conn
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    db_file = tmp_path / "test.db"
    engine = create_engine(
        f"sqlite:///{db_file}", connect_args={"check_same_thread": False}
    )
    session_factory = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    monkeypatch.setattr(conn, "_engine", engine)
    monkeypatch.setattr(conn, "_SessionLocal", session_factory)
    conn.init_db()
    yield
    engine.dispose()


@pytest.fixture
def any_em():
    return EngineManager()


@pytest.fixture
def em_with_exe(any_em):
    any_em.executable = DUMMY_EXE
    any_em.install_dir = TESTS_DIR
    any_em.startup_timeout = 0
    any_em.shutdown_timeout = 0
    return any_em


@pytest.fixture
async def app_client():
    transport = httpx.ASGITransport(app=real_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
async def controlled_app(app_client, monkeypatch):
    mock = MockEngineManager(healthy=True, owned=False)
    real_app.state.engine_manager = mock

    def _make(healthy=True, owned=False):
        nonlocal mock
        mock = MockEngineManager(healthy=healthy, owned=owned)
        real_app.state.engine_manager = mock
        return mock

    yield _make
    real_app.state.engine_manager = MockEngineManager(healthy=True, owned=False)
