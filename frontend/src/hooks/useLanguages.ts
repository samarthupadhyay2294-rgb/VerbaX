import { useCallback } from 'react'
import { useTranslationStore } from '@/store/appStore'
import { apiService } from '@/services/api'
import type { Language } from '@/types/translation'

export type { Language }

export const useLanguages = () => {
  const availableLanguages = useTranslationStore((state) => state.availableLanguages)
  const isLoadingLanguages = useTranslationStore((state) => state.isLoadingLanguages)
  const setAvailableLanguages = useTranslationStore((state) => state.setAvailableLanguages)
  const setIsLoadingLanguages = useTranslationStore((state) => state.setIsLoadingLanguages)
  const getLanguageNameStore = useTranslationStore((state) => state.getLanguageName)

  // Fetch languages from backend
  const refreshLanguages = useCallback(async () => {
    setIsLoadingLanguages(true)
    try {
      const languages = await apiService.getLanguages()
      setAvailableLanguages(languages)
    } catch (err) {
      console.error('Failed to refresh languages', err)
    } finally {
      setIsLoadingLanguages(false)
    }
  }, [setAvailableLanguages, setIsLoadingLanguages])

  // Search languages by name or code
  const searchLanguages = useCallback(
    (query: string): Language[] => {
      if (!query.trim()) return availableLanguages
      const lowercaseQuery = query.toLowerCase()
      return availableLanguages.filter(
        (lang) =>
          lang.name.toLowerCase().includes(lowercaseQuery) ||
          lang.code.toLowerCase().includes(lowercaseQuery) ||
          (lang.nativeName && lang.nativeName.toLowerCase().includes(lowercaseQuery))
      )
    },
    [availableLanguages]
  )

  // Get valid target languages for a given source language code
  const getTargetsForSource = useCallback(
    (sourceCode: string): Language[] => {
      if (sourceCode === 'auto') {
        // When auto-detect is chosen, all languages that appear as a target somewhere
        const allTargetCodes = new Set<string>()
        for (const lang of availableLanguages) {
          if (Array.isArray(lang.targets)) {
            for (const t of lang.targets) {
              allTargetCodes.add(t)
            }
          }
        }
        return availableLanguages.filter((l) => allTargetCodes.has(l.code))
      }

      const sourceLang = availableLanguages.find((l) => l.code === sourceCode)
      if (!sourceLang || !Array.isArray(sourceLang.targets) || sourceLang.targets.length === 0) {
        return []
      }

      return availableLanguages.filter(
        (l) => l.code !== sourceCode && sourceLang.targets!.includes(l.code)
      )
    },
    [availableLanguages]
  )

  // Check if a translation direction is supported
  const isDirectionSupported = useCallback(
    (fromCode: string, toCode: string): boolean => {
      if (fromCode === 'auto') {
        if (availableLanguages.length === 0) return true
        return getTargetsForSource('auto').some((l) => l.code === toCode)
      }
      if (fromCode === toCode) return false
      const fromLang = availableLanguages.find((l) => l.code === fromCode)
      if (!fromLang) return false
      if (Array.isArray(fromLang.targets) && fromLang.targets.length > 0) {
        return fromLang.targets.includes(toCode)
      }
      return false
    },
    [availableLanguages, getTargetsForSource]
  )

  // Get language by code
  const getLanguageByCode = useCallback(
    (code: string): Language | undefined => {
      return availableLanguages.find((l) => l.code === code)
    },
    [availableLanguages]
  )

  return {
    availableLanguages,
    isLoadingLanguages,
    refreshLanguages,
    searchLanguages,
    isDirectionSupported,
    getLanguageByCode,
    getLanguageName: getLanguageNameStore,
    getTargetsForSource,
  }
}
