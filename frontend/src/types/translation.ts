export interface Language {
  code: string
  name: string
  targets?: string[]
  nativeName?: string
  dir?: 'ltr' | 'rtl'
}

export interface LanguageDirection {
  from: Language
  to: Language
  installed: boolean
}

export interface TranslationError {
  code:
    | 'empty_text'
    | 'unsupported_language'
    | 'unsupported_language_pair'
    | 'same_language'
    | 'text_too_long'
    | 'engine_unavailable'
    | 'engine_timeout'
    | 'invalid_engine_response'
    | 'detection_failure'
    | 'unexpected'
  message: string
  severity: 'info' | 'warning' | 'error'
}

export interface DetectionResult {
  language: string
  confidence?: number
  alternatives?: Array<{ language: string; confidence: number }>
}

export interface TranslateRequest {
  q?: string
  text?: string
  source?: string
  source_language?: string
  target?: string
  target_language?: string
}

export interface TranslateResponse {
  success: boolean
  translatedText: string
  source: string
  target: string
  original_text?: string
  translated_text?: string
  source_language?: string
  target_language?: string
  detected_source_language?: string | null
}

export interface HealthResponse {
  status: string
  backend: string
  libretranslate_connected: boolean
  available_languages_count: number
  supported_pairs_count: number
  engine_status: string
}

export interface TranslationHistoryEntry {
  id: number | string
  source_text: string
  translated_text: string
  source_language: string
  target_language: string
  detected_language?: string | null
  created_at?: string | null
  character_count?: number
  // Convenience aliases for backward compatibility and UI convenience:
  originalText?: string
  translatedText?: string
  timestamp?: string
  sourceLanguage?: Language | { code: string; name: string }
  targetLanguage?: Language | { code: string; name: string }
}

export interface HistoryListResponse {
  history: TranslationHistoryEntry[]
  count: number
  page: number
  page_size: number
  total_pages: number
}

export interface HistoryStats {
  total_translations: number
  source_language_distribution: Record<string, number>
  target_language_distribution: Record<string, number>
}
