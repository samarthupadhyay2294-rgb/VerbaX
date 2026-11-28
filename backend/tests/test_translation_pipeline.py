import pytest
from pydantic import ValidationError
from app.schemas.translation import TranslateRequest, TranslateResponse
from app.services.language_service import LanguageService
from app.services.translation.model_manager import ModelManager


def test_translate_request_schema_supports_q_and_source_target():
    req = TranslateRequest.model_validate({
        "q": "Hello, how are you?",
        "source": "en",
        "target": "hi"
    })
    assert req.text == "Hello, how are you?"
    assert req.source_language == "en"
    assert req.target_language == "hi"


def test_translate_request_schema_supports_legacy_keys():
    req = TranslateRequest.model_validate({
        "text": "Hello world",
        "source_language": "en",
        "target_language": "es"
    })
    assert req.text == "Hello world"
    assert req.source_language == "en"
    assert req.target_language == "es"


def test_translate_request_rejects_empty():
    with pytest.raises(ValidationError):
        TranslateRequest.model_validate({
            "q": "   ",
            "source": "en",
            "target": "hi"
        })


def test_translate_response_schema_contains_required_fields():
    resp = TranslateResponse.model_validate({
        "translatedText": "नमस्कार",
        "source": "en",
        "target": "hi",
        "success": True,
        "original_text": "Hello",
        "translated_text": "नमस्कार",
        "source_language": "en",
        "target_language": "hi"
    })
    data = resp.model_dump()
    assert data["translatedText"] == "नमस्कार"
    assert data["source"] == "en"
    assert data["target"] == "hi"
    assert data["success"] is True


@pytest.mark.asyncio
async def test_language_service_filters_targets_to_installed_directions(monkeypatch):
    class FakeClient:
        async def get(self, url):
            class FakeResp:
                status_code = 200
                def json(self):
                    return [
                        {"code": "en", "name": "English", "targets": ["de", "en", "es", "fr", "hi", "it", "pt"]},
                        {"code": "ar", "name": "Arabic", "targets": ["ar", "de", "en", "es", "fr", "hi", "it", "pt"]},
                        {"code": "hi", "name": "Hindi", "targets": ["de", "en", "es", "fr", "hi", "it", "pt"]},
                    ]
            return FakeResp()

        async def aclose(self):
            pass

    client = FakeClient()
    svc = LanguageService("http://test-engine", client=client)

    # Mock ModelManager installed directions to strictly installed pairs:
    # en->hi, hi->en, ar->en
    monkeypatch.setattr(
        svc,
        "_get_installed_pairs",
        lambda: {("en", "hi"), ("hi", "en"), ("ar", "en")}
    )

    languages = await svc.get_languages()
    lang_map = {l["code"]: l for l in languages}

    # 'ar' must only have 'en' as target because ar->hi / ar->de are not installed
    assert lang_map["ar"]["targets"] == ["en"]
    # 'hi' must only have 'en' as target
    assert lang_map["hi"]["targets"] == ["en"]
    # 'en' must only have 'hi' as target (from mock)
    assert lang_map["en"]["targets"] == ["hi"]

    assert await svc.is_direction_supported("ar", "en") is True
    assert await svc.is_direction_supported("ar", "hi") is False
    assert await svc.is_direction_supported("en", "ar") is False


@pytest.mark.asyncio
async def test_health_endpoint_reports_required_fields(app_client, controlled_app):
    controlled_app(healthy=True)
    resp = await app_client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["success"] is True
    data = body["data"]
    assert "status" in data
    assert "backend" in data
    assert "libretranslate_connected" in data
    assert "available_languages_count" in data
    assert "engine_status" in data
