import axios, { AxiosError } from 'axios'
import type {
  Language,
  TranslateRequest,
  TranslateResponse,
  HealthResponse,
  HistoryListResponse,
  HistoryStats,
  TranslationHistoryEntry,
} from '@/types/translation'

const apiClient = axios.create({
  baseURL: '',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export class ApiError extends Error {
  code?: string
  status?: number

  constructor(message: string, code?: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

function handleAxiosError(error: unknown, fallbackMessage: string): never {
  if (axios.isAxiosError(error)) {
    const err = error as AxiosError<{
      error?: { code?: string; message?: string } | string
      detail?: string
    }>

    const status = err.response?.status
    let backendMessage = ''
    let code: string | undefined

    if (err.response?.data) {
      const data = err.response.data
      if (typeof data.error === 'object' && data.error?.message) {
        backendMessage = data.error.message
        code = data.error.code
      } else if (typeof data.error === 'string') {
        backendMessage = data.error
      } else if (typeof data.detail === 'string') {
        backendMessage = data.detail
      }
    }

    if (status === 502 || status === 503) {
      throw new ApiError(
        'The translation engine is currently offline or starting up. Please verify the engine status.',
        'engine_unavailable',
        status
      )
    }

    if (err.code === 'ECONNABORTED' || status === 504) {
      throw new ApiError(
        'Translation request timed out. The engine may be under heavy load.',
        'engine_timeout',
        status
      )
    }

    if (backendMessage) {
      throw new ApiError(backendMessage, code, status)
    }
  }

  throw new ApiError(fallbackMessage)
}

export const apiService = {
  /**
   * Dynamically fetch available languages and their supported targets from the backend.
   */
  async getLanguages(): Promise<Language[]> {
    try {
      const response = await apiClient.get('/api/languages')
      if (response.data && response.data.success) {
        const languages = response.data.data?.languages || response.data.languages || []
        return languages
      }
      throw new ApiError(
        response.data?.error?.message || 'Failed to fetch available translation languages.'
      )
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }
      return handleAxiosError(error, 'Failed to fetch available translation languages.')
    }
  },

  /**
   * Submit text for translation.
   */
  async translateText(request: TranslateRequest): Promise<TranslateResponse> {
    const text = request.text || request.q || ''
    const source_language = request.source_language || request.source || 'auto'
    const target_language = request.target_language || request.target || 'en'

    const payload = {
      text,
      source_language,
      target_language,
    }

    try {
      const response = await apiClient.post('/api/translate', payload)
      if (response.data && response.data.success) {
        const data = response.data.data || response.data
        const translatedText = data.translatedText ?? data.translated_text
        if (typeof translatedText !== 'string' || !translatedText.trim()) {
          throw new ApiError(
            'Translation response did not include translated text.',
            'invalid_engine_response'
          )
        }
        return {
          success: true,
          translatedText,
          source: data.source || data.source_language || source_language,
          target: data.target || data.target_language || target_language,
          original_text: data.original_text || text,
          translated_text: data.translated_text || translatedText,
          source_language: data.source_language || source_language,
          target_language: data.target_language || target_language,
          detected_source_language: data.detected_source_language,
        }
      }
      throw new ApiError(
        response.data?.error?.message || 'Translation response did not report success.'
      )
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }
      return handleAxiosError(error, 'Translation request failed.')
    }
  },

  /**
   * Detect source language of given text.
   */
  async detectLanguage(text: string): Promise<string> {
    if (!text.trim()) return 'auto'
    try {
      const response = await apiClient.post('/api/translate/detect', { text })
      const detected =
        response.data?.data?.detected_source_language ||
        response.data?.detected_source_language ||
        'auto'
      return detected
    } catch {
      return 'auto'
    }
  },

  /**
   * Check backend and translation engine health.
   */
  async getHealth(): Promise<HealthResponse> {
    try {
      const response = await apiClient.get('/api/health')
      if (response.data && response.data.success) {
        return response.data.data
      }
      return {
        status: 'error',
        backend: 'unknown',
        libretranslate_connected: false,
        available_languages_count: 0,
        supported_pairs_count: 0,
        engine_status: 'disconnected',
      }
    } catch {
      return {
        status: 'unreachable',
        backend: 'down',
        libretranslate_connected: false,
        available_languages_count: 0,
        supported_pairs_count: 0,
        engine_status: 'disconnected',
      }
    }
  },

  async getHistory(params?: {
    page?: number
    page_size?: number
    search?: string
    source_lang?: string
    target_lang?: string
  }): Promise<HistoryListResponse> {
    const response = await apiClient.get('/api/history', { params })
    if (response.data?.success && response.data.data) {
      const data = response.data.data
      return {
        history: Array.isArray(data.history) ? data.history : [],
        count: Number(data.count) || 0,
        page: Number(data.page) || 1,
        page_size: Number(data.page_size) || 50,
        total_pages: Number(data.total_pages) || 0,
      }
    }
    return { history: [], count: 0, page: 1, page_size: 50, total_pages: 0 }
  },

  async getHistoryItem(id: number | string): Promise<TranslationHistoryEntry> {
    const response = await apiClient.get(`/api/history/${id}`)
    if (response.data?.success && response.data.data) {
      return response.data.data as TranslationHistoryEntry
    }
    throw new ApiError('History item not found.', 'not_found', 404)
  },

  async deleteHistoryItem(id: number | string): Promise<void> {
    await apiClient.delete(`/api/history/${id}`)
  },

  async clearHistory(): Promise<void> {
    await apiClient.delete('/api/history')
  },

  async getHistoryStats(): Promise<HistoryStats> {
    try {
      const response = await apiClient.get('/api/history/stats')
      if (response.data?.success && response.data.data) {
        return {
          total_translations: Number(response.data.data.total_translations) || 0,
          source_language_distribution:
            response.data.data.source_language_distribution ?? {},
          target_language_distribution:
            response.data.data.target_language_distribution ?? {},
        }
      }
    } catch {
      // non-fatal; stats are informational
    }
    return {
      total_translations: 0,
      source_language_distribution: {},
      target_language_distribution: {},
    }
  },
}
