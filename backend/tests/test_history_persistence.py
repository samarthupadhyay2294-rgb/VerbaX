"""TDD tests: history persistence, stats endpoint, engine-free history, detect fix.

These tests define the required behavior:
1. Successful POST /api/translate persists a history row.
2. Failed translation does NOT persist a history row.
3. GET /api/history/stats is reachable (not shadowed by /history/{id}).
4. History routes do not require a healthy translation engine.
5. POST /api/translate/detect actually calls the engine detect endpoint.
"""

import pytest


@pytest.fixture
async def history_client(app_client, controlled_app):
    """ASGI client with mock engine manager; isolated_db provides a temp DB."""
    yield app_client


def _patch_translate_ok(monkeypatch):
    import app.api.routes.translate as tr_mod

    class FakeTS:
        def __init__(self, base_url, client=None):
            pass

        async def translate(self, text, source, target):
            return "नमस्ते, दुनिया"

        async def aclose(self):
            pass

    class FakeLS:
        def __init__(self, base_url, client=None):
            pass

        async def is_language_supported(self, code):
            return code in ("en", "hi", "auto")

        async def is_direction_supported(self, source, target):
            return True

        async def aclose(self):
            pass

    monkeypatch.setattr(tr_mod, "TranslationService", FakeTS)
    monkeypatch.setattr(tr_mod, "LanguageService", FakeLS)


@pytest.mark.asyncio
async def test_translate_persists_history(history_client, monkeypatch):
    _patch_translate_ok(monkeypatch)

    resp = await history_client.post(
        "/api/translate",
        json={"text": "Hello, world", "source_language": "en", "target_language": "hi"},
    )
    assert resp.status_code == 200

    hist = await history_client.get("/api/history")
    assert hist.status_code == 200
    data = hist.json()["data"]
    assert data["count"] == 1
    row = data["history"][0]
    assert row["source_text"] == "Hello, world"
    assert row["translated_text"] == "नमस्ते, दुनिया"
    assert row["source_language"] == "en"
    assert row["target_language"] == "hi"
    assert row["character_count"] == len("Hello, world")
    assert row["created_at"] is not None


@pytest.mark.asyncio
async def test_failed_translate_does_not_persist_history(history_client, monkeypatch):
    import app.api.routes.translate as tr_mod
    from app.core.exceptions import EngineError

    class FakeTS:
        def __init__(self, base_url, client=None):
            pass

        async def translate(self, text, source, target):
            raise EngineError("engine is down")

        async def aclose(self):
            pass

    class FakeLS:
        def __init__(self, base_url, client=None):
            pass

        async def is_language_supported(self, code):
            return True

        async def is_direction_supported(self, source, target):
            return True

        async def aclose(self):
            pass

    monkeypatch.setattr(tr_mod, "TranslationService", FakeTS)
    monkeypatch.setattr(tr_mod, "LanguageService", FakeLS)

    resp = await history_client.post(
        "/api/translate",
        json={"text": "Hi", "source_language": "en", "target_language": "hi"},
    )
    assert resp.status_code == 502

    hist = await history_client.get("/api/history")
    assert hist.status_code == 200
    assert hist.json()["data"]["count"] == 0


@pytest.mark.asyncio
async def test_history_stats_is_reachable(history_client, monkeypatch):
    _patch_translate_ok(monkeypatch)

    await history_client.post(
        "/api/translate",
        json={"text": "Hello", "source_language": "en", "target_language": "hi"},
    )

    resp = await history_client.get("/api/history/stats")
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["total_translations"] == 1
    assert data["source_language_distribution"] == {"en": 1}
    assert data["target_language_distribution"] == {"hi": 1}


@pytest.mark.asyncio
async def test_history_list_does_not_require_engine(history_client, monkeypatch):
    class ExplodingEngine:
        engine_url = "http://127.0.0.1:5000"

        async def ensure_ready(self):
            raise RuntimeError("engine should not be needed for history reads")

        async def status(self):
            return {}

    # Replace the engine manager with one that fails if ensure_ready is called.
    import app.main as main_mod

    original = main_mod.app.state.engine_manager
    main_mod.app.state.engine_manager = ExplodingEngine()
    try:
        resp = await history_client.get("/api/history")
        assert resp.status_code == 200

        resp = await history_client.get("/api/history/stats")
        assert resp.status_code == 200

        resp = await history_client.delete("/api/history")
        assert resp.status_code == 200
    finally:
        main_mod.app.state.engine_manager = original


@pytest.mark.asyncio
async def test_detect_calls_engine_detect(history_client, monkeypatch):
    import app.api.routes.translate as tr_mod

    class FakeDetectResponse:
        status_code = 200

        def json(self):
            return [{"language": "hi", "confidence": 0.98}]

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, **kwargs):
            assert url.endswith("/detect")
            assert kwargs["json"] == {"q": "नमस्ते"}
            return FakeDetectResponse()

    class FakeHttpx:
        AsyncClient = FakeAsyncClient

    # Faithful reproduction: real code never imports httpx into this module,
    # so this setattr must fail (AttributeError) until the fix lands.
    monkeypatch.setattr(tr_mod, "httpx", FakeHttpx)

    resp = await history_client.post(
        "/api/translate/detect", json={"text": "नमस्ते"}
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["detected_source_language"] == "hi"
    assert data["source_language"] == "hi"
