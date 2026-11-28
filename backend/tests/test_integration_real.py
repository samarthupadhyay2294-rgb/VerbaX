"""Real integration tests against the existing local LibreTranslate installation.

Skipped if the engine is not reachable at http://127.0.0.1:5000.
Uses the real FastAPI app and the real engine; no mocks.
"""

import pytest
import httpx

from app.main import app, lifespan

ENGINE_URL = "http://127.0.0.1:5000"


async def _engine_reachable() -> bool:
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(f"{ENGINE_URL}/health", timeout=5.0)
        except Exception:
            return False
    return resp.status_code == 200


@pytest.fixture
async def require_engine():
    if not await _engine_reachable():
        pytest.skip(f"LibreTranslate engine not reachable at {ENGINE_URL}")


@pytest.fixture
async def running_app(require_engine):
    async with lifespan(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            yield client


@pytest.mark.asyncio
async def test_engine_reachable(require_engine):
    async with httpx.AsyncClient() as client:
        resp = await client.get(f"{ENGINE_URL}/health", timeout=5.0)
    assert resp.status_code == 200
    assert resp.json().get("status") == "ok"


@pytest.mark.asyncio
async def test_real_health_endpoint(running_app):
    resp = await running_app.get("/api/health", timeout=10.0)
    assert resp.status_code == 200
    body = resp.json()
    assert body["success"] is True
    data = body["data"]
    assert data["status"] == "ok"
    assert data["backend"] == "healthy"
    assert data["libretranslate_connected"] is True
    assert data["engine_status"] == "connected"
    assert data["available_languages_count"] == 11
    assert data["supported_pairs_count"] == 16


@pytest.mark.asyncio
async def test_real_languages_via_backend(running_app):
    resp = await running_app.get("/api/languages", timeout=10.0)
    assert resp.status_code == 200
    body = resp.json()
    assert body["success"] is True
    langs = body["data"]["languages"]
    lang_map = {l["code"]: l for l in langs}

    expected_codes = {"en", "hi", "es", "it", "fr", "de", "pt", "ar", "az", "eu", "sq"}
    assert set(lang_map.keys()) == expected_codes

    # English targets should be exactly the 6 installed outgoing models
    assert set(lang_map["en"]["targets"]) == {"hi", "es", "it", "fr", "de", "pt"}

    # Non-English languages should only target English
    for code in ["hi", "es", "it", "fr", "de", "pt", "ar", "az", "eu", "sq"]:
        assert lang_map[code]["targets"] == ["en"], f"Unexpected targets for {code}: {lang_map[code]['targets']}"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "source,target,sample_text",
    [
        ("en", "hi", "Hello, how are you?"),
        ("hi", "en", "नमस्ते, आप कैसे हैं?"),
        ("en", "es", "Good morning, my friend."),
        ("es", "en", "¡Hola! ¿Cómo estás hoy?"),
        ("en", "it", "Thank you very much."),
        ("it", "en", "Buongiorno, come stai?"),
        ("en", "fr", "The weather is nice today."),
        ("fr", "en", "Bonjour, comment ça va ?"),
        ("en", "de", "I am learning a new language."),
        ("de", "en", "Guten Tag, wie geht es Ihnen?"),
        ("en", "pt", "Welcome to our application."),
        ("pt", "en", "Olá, tudo bem com você?"),
        ("ar", "en", "مرحبا، كيف حالك؟"),
        ("az", "en", "Salam, necəsiniz?"),
        ("eu", "en", "Kaixo, zer moduz zaude?"),
        ("sq", "en", "Përshëndetje, si jeni?"),
    ],
)
async def test_all_16_supported_directions(running_app, source, target, sample_text):
    resp = await running_app.post(
        "/api/translate",
        json={"q": sample_text, "source": source, "target": target},
        timeout=30.0,
    )
    assert resp.status_code == 200, f"Failed {source}->{target}: {resp.text}"
    body = resp.json()
    assert body["success"] is True
    data = body["data"]
    assert data["source"] == source
    assert data["target"] == target
    assert isinstance(data["translatedText"], str)
    assert len(data["translatedText"].strip()) > 0
    assert data["translatedText"] != sample_text

    if target == "hi":
        # Verify Devanagari script characters
        assert any("\u0900" <= ch <= "\u097f" for ch in data["translatedText"])


@pytest.mark.asyncio
async def test_unsupported_directions_rejected(running_app):
    # en -> ar is not installed
    resp1 = await running_app.post(
        "/api/translate",
        json={"q": "Hello", "source": "en", "target": "ar"},
        timeout=10.0,
    )
    assert resp1.status_code == 400

    # ar -> hi is not installed as a direct model
    resp2 = await running_app.post(
        "/api/translate",
        json={"q": "مرحبا", "source": "ar", "target": "hi"},
        timeout=10.0,
    )
    assert resp2.status_code == 400

    # invalid code
    resp3 = await running_app.post(
        "/api/translate",
        json={"q": "Hello", "source": "xx", "target": "en"},
        timeout=10.0,
    )
    assert resp3.status_code == 400


@pytest.mark.asyncio
async def test_empty_text_rejected(running_app):
    resp = await running_app.post(
        "/api/translate",
        json={"q": "   ", "source": "en", "target": "hi"},
        timeout=10.0,
    )
    assert resp.status_code == 422
