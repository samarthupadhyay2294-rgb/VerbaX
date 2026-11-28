from typing import Any


class TranslationError(Exception):
    """Raised when a translation request fails."""

    def __init__(self, message: str, detail: Any = None):
        super().__init__(message)
        self.detail = detail


class EngineError(Exception):
    """Raised when the LibreTranslate engine cannot be reached or managed."""

    def __init__(self, message: str, detail: Any = None):
        super().__init__(message)
        self.detail = detail


class EngineStartupError(EngineError):
    """Raised when the engine fails to start within the configured timeout."""


class UnsupportedLanguagePairError(TranslationError):
    """Raised when the requested source/target direction is not available."""


class UnsupportedLanguageError(TranslationError):
    """Raised when a language code is not available."""


class EmptyTextError(TranslationError):
    """Raised when the text to translate is empty."""


class SameLanguageError(TranslationError):
    """Raised when source and target languages are identical (and not auto)."""
