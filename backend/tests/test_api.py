import pytest

from app.core.exceptions import EngineError


@pytest.mark.asyncio
async def test_backend_health(app_client):
    resp = await app_client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["success"] is True
    assert body["data"]["status"] == "ok"


@pytest.mark.asyncio
async def test_engine_status_healthy(app_client, controlled_app):
    controlled_app(healthy=True, owned=True)
    resp = await app_client.get("/api/engine/status")
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["running"] is True
    assert data["healthy"] is True
    assert data["owned"] is True


@pytest.mark.asyncio
async def test_engine_status_unhealthy(app_client, controlled_app):
    controlled_app(healthy=False, owned=False)
    resp = await app_client.get("/api/engine/status")
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["running"] is False
    assert data["healthy"] is False
    assert data["owned"] is False


@pytest.mark.asyncio
async def test_engine_health(app_client, controlled_app):
    controlled_app(healthy=True)
    resp = await app_client.get("/api/engine/health")
    assert resp.json()["data"]["healthy"] is True

    controlled_app(healthy=False)
    resp = await app_client.get("/api/engine/health")
    assert resp.json()["data"]["healthy"] is False


@pytest.mark.asyncio
async def test_languages(app_client, controlled_app, monkeypatch):
    import app.api.routes.languages as l_mod

    class FakeLS:
        def __init__(self, base_url, client=None):
            pass

        async def get_languages(self):
            return [
                {"code": "en", "name": "English", "targets": ["en", "hi"]},
                {"code": "hi", "name": "Hindi", "targets": ["en", "hi"]},
            ]

        async def aclose(self):
            pass

    monkeypatch.setattr(l_mod, "LanguageService", FakeLS)
    resp = await app_client.get("/api/languages")
    assert resp.status_code == 200
    langs = resp.json()["data"]["languages"]
    assert langs[0]["code"] == "en"
    assert "hi" in langs[0]["targets"]


@pytest.mark.asyncio
async def test_translate_success(app_client, controlled_app, monkeypatch):
    import app.api.routes.translate as tr_mod

    class FakeTS:
        def __init__(self, base_url, client=None):
            pass

        async def translate(self, text, source, target):
            assert text == "Hello, world"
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

    resp = await app_client.post(
        "/api/translate",
        json={"text": "Hello, world", "source_language": "en", "target_language": "hi"},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["original_text"] == "Hello, world"
    assert data["translated_text"] == "नमस्ते, दुनिया"
    assert data["source_language"] == "en"
    assert data["target_language"] == "hi"
    assert data["success"] is True


@pytest.mark.asyncio
async def test_translate_empty_text(app_client, controlled_app):
    resp = await app_client.post(
        "/api/translate",
        json={"text": "", "source_language": "en", "target_language": "hi"},
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_translate_same_language(app_client, controlled_app):
    resp = await app_client.post(
        "/api/translate",
        json={"text": "Hi", "source_language": "en", "target_language": "en"},
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_translate_unsupported_source(app_client, controlled_app, monkeypatch):
    import app.api.routes.translate as tr_mod

    class FakeTS:
        def __init__(self, base_url, client=None):
            pass

        async def translate(self, text, source, target):
            return "x"
        async def aclose(self):
            pass

    class FakeLS:
        def __init__(self, base_url, client=None):
            pass
        async def is_language_supported(self, code):
            return code == "hi"
        async def is_direction_supported(self, source, target):
            return True
        async def aclose(self):
            pass

    monkeypatch.setattr(tr_mod, "TranslationService", FakeTS)
    monkeypatch.setattr(tr_mod, "LanguageService", FakeLS)

    resp = await app_client.post(
        "/api/translate",
        json={"text": "Hi", "source_language": "xx", "target_language": "hi"},
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_translate_unsupported_direction(app_client, controlled_app, monkeypatch):
    import app.api.routes.translate as tr_mod

    class FakeTS:
        def __init__(self, base_url, client=None):
            pass

        async def translate(self, text, source, target):
            return "x"
        async def aclose(self):
            pass

    class FakeLS:
        def __init__(self, base_url, client=None):
            pass
        async def is_language_supported(self, code):
            return True
        async def is_direction_supported(self, source, target):
            return False
        async def aclose(self):
            pass

    monkeypatch.setattr(tr_mod, "TranslationService", FakeTS)
    monkeypatch.setattr(tr_mod, "LanguageService", FakeLS)

    resp = await app_client.post(
        "/api/translate",
        json={"text": "Hi", "source_language": "en", "target_language": "xx"},
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_translate_engine_unavailable(app_client, controlled_app, monkeypatch):
    import app.api.routes.translate as tr_mod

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

    resp = await app_client.post(
        "/api/translate",
        json={"text": "Hi", "source_language": "en", "target_language": "hi"},
    )
    assert resp.status_code == 502


@pytest.mark.asyncio
async def test_translate_unicode_emoji_newlines(app_client, controlled_app, monkeypatch):
    import app.api.routes.translate as tr_mod

    class FakeTS:
        def __init__(self, base_url, client=None):
            pass

        async def translate(self, text, source, target):
            assert "\n" in text
            assert "😀" in text
            assert "العربية" in text
            return "ترجمة\nمع إيموجي 😀"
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

    text = "Hello 😀\nالعربية"
    resp = await app_client.post(
        "/api/translate",
        json={"text": text, "source_language": "en", "target_language": "ar"},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert "\U0001f600" in data["translated_text"]
    assert "\u062a\u0631\u062c\u0645\u0629" in data["translated_text"]
    assert "\n" in data["translated_text"]
    # Response must contain literal UTF-8 (not escaped/mojibake).
    assert "ترجمة" in resp.text
    assert "😀" in resp.text
