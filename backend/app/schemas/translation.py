from typing import Any
from pydantic import BaseModel, Field, model_validator


class TranslateRequest(BaseModel):
    text: str = Field(..., description="Text to translate.")
    source_language: str = Field(
        ..., description="Source language code (e.g. 'en'), or 'auto' for detection."
    )
    target_language: str = Field(
        ..., description="Target language code (e.g. 'hi')."
    )

    @model_validator(mode="before")
    @classmethod
    def populate_aliases(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "text" not in data and "q" in data:
                data["text"] = data["q"]
            if "source_language" not in data and "source" in data:
                data["source_language"] = data["source"]
            if "target_language" not in data and "target" in data:
                data["target_language"] = data["target"]

            if "text" in data and isinstance(data["text"], str):
                data["text"] = data["text"].strip()
                if not data["text"]:
                    raise ValueError("Text to translate cannot be empty.")
        return data


class TranslateResponse(BaseModel):
    translatedText: str
    source: str
    target: str
    success: bool = True
    original_text: str
    translated_text: str
    source_language: str
    target_language: str
    detected_source_language: str | None = Field(
        None, description="Detected source language, if applicable."
    )

    @model_validator(mode="before")
    @classmethod
    def populate_fields(cls, data: Any) -> Any:
        if isinstance(data, dict):
            t_text = data.get("translatedText") or data.get("translated_text") or ""
            data["translatedText"] = t_text
            data["translated_text"] = t_text
            s_lang = data.get("source") or data.get("source_language") or ""
            data["source"] = s_lang
            data["source_language"] = s_lang
            t_lang = data.get("target") or data.get("target_language") or ""
            data["target"] = t_lang
            data["target_language"] = t_lang
            if "original_text" not in data and "q" in data:
                data["original_text"] = data["q"]
            if "original_text" not in data and "text" in data:
                data["original_text"] = data["text"]
        return data
