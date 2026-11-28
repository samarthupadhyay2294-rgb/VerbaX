import { useEffect, useCallback } from 'react'
import { useTranslationStore } from '@/store/appStore'
import { apiService, ApiError } from '@/services/api'
import type { DetectionResult } from '@/types/translation'

export type { DetectionResult }

export const useTranslation = () => {
  const selectedSource = useTranslationStore((state) => state.selectedSource)
  const selectedTarget = useTranslationStore((state) => state.selectedTarget)
  const setSelectedSource = useTranslationStore((state) => state.setSelectedSource)
  const setSelectedTarget = useTranslationStore((state) => state.setSelectedTarget)

  const inputText = useTranslationStore((state) => state.inputText)
  const setInputText = useTranslationStore((state) => state.setInputText)
  const translatedText = useTranslationStore((state) => state.translatedText)
  const setTranslatedText = useTranslationStore((state) => state.setTranslatedText)

  const isTranslating = useTranslationStore((state) => state.isTranslating)
  const setIsTranslating = useTranslationStore((state) => state.setIsTranslating)
  const error = useTranslationStore((state) => state.error)
  const setError = useTranslationStore((state) => state.setError)
  const loading = useTranslationStore((state) => state.loading)
  const setLoading = useTranslationStore((state) => state.setLoading)

  const engineStatus = useTranslationStore((state) => state.engineStatus)
  const setEngineStatus = useTranslationStore((state) => state.setEngineStatus)

  const availableLanguages = useTranslationStore((state) => state.availableLanguages)
  const setAvailableLanguages = useTranslationStore((state) => state.setAvailableLanguages)
  const isLoadingLanguages = useTranslationStore((state) => state.isLoadingLanguages)
  const setIsLoadingLanguages = useTranslationStore((state) => state.setIsLoadingLanguages)

  const translationHistory = useTranslationStore((state) => state.translationHistory)
  const addToHistory = useTranslationStore((state) => state.addToHistory)
  const clearHistory = useTranslationStore((state) => state.clearHistory)
  const removeFromHistory = useTranslationStore((state) => state.removeFromHistory)
  const refreshHistory = useTranslationStore((state) => state.refreshHistory)
  const searchHistory = useTranslationStore((state) => state.searchHistory)
  const filterHistory = useTranslationStore((state) => state.filterHistory)
  const getLanguageName = useTranslationStore((state) => state.getLanguageName)

  // Detect source language
  const detectLanguage = useCallback(
    async (text: string): Promise<DetectionResult> => {
      if (!text.trim()) {
        return { language: 'auto', confidence: 0 }
      }
      try {
        const detected = await apiService.detectLanguage(text)
        return { language: detected, confidence: 90 }
      } catch {
        return { language: 'auto', confidence: 0 }
      }
    },
    []
  )

  // Translate text via centralized API service
  const handleTranslate = useCallback(async (): Promise<void> => {
    const text = inputText.trim()

    if (!text) {
      setError('Please enter text to translate')
      return
    }

    if (
      selectedSource.code !== 'auto' &&
      selectedSource.code === selectedTarget.code
    ) {
      setError('Source and target languages must differ')
      return
    }

    if (selectedSource.code !== 'auto' && availableLanguages.length > 0) {
      const sourceLang = availableLanguages.find((l) => l.code === selectedSource.code)
      if (
        !sourceLang ||
        !Array.isArray(sourceLang.targets) ||
        !sourceLang.targets.includes(selectedTarget.code)
      ) {
        setError(
          `Translation direction ${selectedSource.code} -> ${selectedTarget.code} is not supported.`
        )
        return
      }
    }

    setIsTranslating(true)
    setLoading(true)
    setError(null)

    try {
      const result = await apiService.translateText({
        text,
        source_language: selectedSource.code,
        target_language: selectedTarget.code,
      })

      const translated = result.translatedText || result.translated_text || ''
      setTranslatedText(translated)
      // Backend persists history on successful /api/translate; refresh for authoritative rows.
      void refreshHistory()
      setError(null)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'An unexpected translation error occurred.'
        )
      }
      console.error('Translation failed:', err)
    } finally {
      setIsTranslating(false)
      setLoading(false)
    }
  }, [
    inputText,
    selectedSource,
    selectedTarget,
    availableLanguages,
    setError,
    setIsTranslating,
    setLoading,
    setTranslatedText,
    refreshHistory,
  ])

  // Monitor translation engine health
  useEffect(() => {
    let mounted = true

    const checkStatus = async () => {
      try {
        const health = await apiService.getHealth()
        if (mounted) {
          setEngineStatus(health.libretranslate_connected ? 'connected' : 'disconnected')
        }
      } catch {
        if (mounted) {
          setEngineStatus('disconnected')
        }
      }
    }

    checkStatus()
    const interval = setInterval(checkStatus, 15000)

    return () => {
      mounted = false
      clearInterval(interval)
    }
  }, [setEngineStatus])

  // Fetch supported languages on mount
  useEffect(() => {
    let mounted = true

    const fetchLanguages = async () => {
      setIsLoadingLanguages(true)
      try {
        const langs = await apiService.getLanguages()
        if (mounted) {
          if (langs.length > 0) {
            setAvailableLanguages(langs)
          } else {
            setError('No translation languages are currently available from the backend.')
          }
        }
      } catch (err) {
        console.error('Failed to fetch languages:', err)
        if (mounted) {
          setError(
            err instanceof ApiError
              ? err.message
              : err instanceof Error
                ? err.message
                : 'Failed to fetch available translation languages.'
          )
        }
      } finally {
        if (mounted) {
          setIsLoadingLanguages(false)
        }
      }
    }

    fetchLanguages()

    return () => {
      mounted = false
    }
  }, [setAvailableLanguages, setIsLoadingLanguages, setError])

  // Load translation history on mount
  useEffect(() => {
    refreshHistory()
  }, [refreshHistory])

  return {
    selectedSource,
    selectedTarget,
    inputText,
    setInputText,
    translatedText,
    setTranslatedText,
    isTranslating,
    setIsTranslating,
    error,
    setError,
    loading,
    setLoading,
    engineStatus,
    setEngineStatus,
    availableLanguages,
    isLoadingLanguages,
    translationHistory,
    addToHistory,
    clearHistory,
    removeFromHistory,
    refreshHistory,
    searchHistory,
    filterHistory,
    getLanguageName,
    handleTranslate,
    detectLanguage,
    setSelectedSource,
    setSelectedTarget,
  }
}
