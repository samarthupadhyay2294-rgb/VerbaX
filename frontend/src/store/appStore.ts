import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { apiService } from '@/services/api'
import type { Language, TranslationHistoryEntry } from '@/types/translation'

export type { Language, TranslationHistoryEntry }

export type EngineStatus = 'connected' | 'starting' | 'disconnected' | 'error'

export interface AppState {
  // Selected languages
  selectedSource: Language
  selectedTarget: Language

  // Translation text
  inputText: string
  translatedText: string

  // UI state
  isTranslating: boolean
  error: string | null
  loading: boolean

  // Engine status
  engineStatus: EngineStatus

  // Language lists
  availableLanguages: Language[]
  isLoadingLanguages: boolean

  // History
  translationHistory: TranslationHistoryEntry[]
}

export interface AppActions {
  setSelectedSource: (languageOrCode: Language | string) => void
  setSelectedTarget: (languageOrCode: Language | string) => void
  setInputText: (text: string) => void
  setTranslatedText: (text: string) => void
  setIsTranslating: (isTranslating: boolean) => void
  setError: (error: string | null) => void
  setLoading: (loading: boolean) => void
  setEngineStatus: (status: EngineStatus) => void
  setAvailableLanguages: (languages: Language[]) => void
  setIsLoadingLanguages: (isLoading: boolean) => void
  addToHistory: (entry: TranslationHistoryEntry) => void
  removeFromHistory: (indexOrId: number | string) => void
  clearHistory: () => void
  clearHistoryRemote: () => Promise<void>
  deleteHistoryItemRemote: (id: number | string) => Promise<void>
  refreshHistory: () => Promise<void>
  searchHistory: (query: string) => TranslationHistoryEntry[]
  filterHistory: (sourceLang: string, targetLang: string) => TranslationHistoryEntry[]
  getLanguageName: (code: string) => string
}

export type TranslationState = AppState & AppActions
export type TranslationEntry = TranslationHistoryEntry

const DEFAULT_LANGUAGES: Record<string, string> = {
  en: 'English',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  hi: 'Hindi',
  ar: 'Arabic',
  sq: 'Albanian',
  az: 'Azerbaijani',
  eu: 'Basque',
  zh: 'Chinese',
  ja: 'Japanese',
  ru: 'Russian',
  pt: 'Portuguese',
  it: 'Italian',
  uk: 'Ukrainian',
  pl: 'Polish',
  nl: 'Dutch',
  tr: 'Turkish',
  vi: 'Vietnamese',
  ta: 'Tamil',
  ko: 'Korean',
}

const resolveLanguage = (
  input: Language | string,
  available: Language[]
): Language => {
  if (typeof input === 'object' && input !== null && 'code' in input) {
    return input
  }
  const code = String(input)
  if (code === 'auto') {
    return { code: 'auto', name: 'Auto Detect' }
  }
  const found = available.find((l) => l.code === code)
  if (found) {
    return found
  }
  return {
    code,
    name: DEFAULT_LANGUAGES[code] || code,
  }
}

export const useTranslationStore = create<AppState & AppActions>()(
  persist(
    (set, get) => ({
      // Initial state
      selectedSource: { code: 'en', name: 'English' },
      selectedTarget: { code: 'es', name: 'Spanish' },
      inputText: '',
      translatedText: '',
      isTranslating: false,
      error: null,
      loading: false,
      engineStatus: 'disconnected',
      availableLanguages: [],
      isLoadingLanguages: false,
      translationHistory: [],

      // Actions
      setSelectedSource: (input: Language | string) => {
        const currentAvailable = get().availableLanguages
        const selectedSource = resolveLanguage(input, currentAvailable)
        set({ selectedSource })
      },

      setSelectedTarget: (input: Language | string) => {
        const currentAvailable = get().availableLanguages
        const selectedTarget = resolveLanguage(input, currentAvailable)
        set({ selectedTarget })
      },

      setInputText: (inputText: string) => set({ inputText }),
      setTranslatedText: (translatedText: string) => set({ translatedText }),
      setIsTranslating: (isTranslating: boolean) => set({ isTranslating }),
      setError: (error: string | null) => set({ error }),
      setLoading: (loading: boolean) => set({ loading }),
      setEngineStatus: (engineStatus: EngineStatus) => set({ engineStatus }),
      setAvailableLanguages: (availableLanguages: Language[]) => {
        if (availableLanguages.length === 0) {
          set({ availableLanguages })
          return
        }

        const currentSource = get().selectedSource
        const currentTarget = get().selectedTarget

        let nextSource: Language = currentSource
        if (currentSource.code === 'auto') {
          nextSource = { code: 'auto', name: 'Auto Detect' }
        } else {
          const matchedSource = availableLanguages.find((l) => l.code === currentSource.code)
          if (matchedSource) {
            nextSource = matchedSource
          } else {
            nextSource =
              availableLanguages.find((l) => l.code === 'en') || availableLanguages[0]
          }
        }

        let validTargetCodes: string[]
        if (nextSource.code === 'auto') {
          const allTargets = new Set<string>()
          for (const lang of availableLanguages) {
            if (Array.isArray(lang.targets)) {
              for (const t of lang.targets) {
                allTargets.add(t)
              }
            }
          }
          validTargetCodes = Array.from(allTargets)
        } else if (Array.isArray(nextSource.targets)) {
          validTargetCodes = nextSource.targets.filter((t) => t !== nextSource.code)
        } else {
          validTargetCodes = []
        }

        const matchedTarget = availableLanguages.find((l) => l.code === currentTarget.code)
        let nextTarget: Language
        if (
          matchedTarget &&
          (validTargetCodes.length === 0 || validTargetCodes.includes(matchedTarget.code))
        ) {
          nextTarget = matchedTarget
        } else if (validTargetCodes.length > 0) {
          nextTarget =
            availableLanguages.find((l) => l.code === validTargetCodes[0]) ||
            resolveLanguage(validTargetCodes[0], availableLanguages)
        } else {
          nextTarget = matchedTarget || currentTarget
        }

        set({
          availableLanguages,
          selectedSource: nextSource,
          selectedTarget: nextTarget,
        })
      },
      setIsLoadingLanguages: (isLoadingLanguages: boolean) => set({ isLoadingLanguages }),

      addToHistory: (entry: TranslationHistoryEntry) => {
        set((state) => {
          const maxEntries = 50
          const updated = [entry, ...state.translationHistory].slice(0, maxEntries)
          return { translationHistory: updated }
        })
      },

      removeFromHistory: (indexOrId: number | string) => {
        set((state) => {
          const updated = state.translationHistory.filter((entry, idx) => {
            if (typeof indexOrId === 'number') {
              return idx !== indexOrId
            }
            return String(entry.id) !== String(indexOrId)
          })
          return { translationHistory: updated }
        })
      },

      clearHistory: () => set({ translationHistory: [] }),

      clearHistoryRemote: async () => {
        try {
          await apiService.clearHistory()
          set({ translationHistory: [] })
        } catch (err) {
          console.error('Failed to clear history:', err)
        }
      },

      deleteHistoryItemRemote: async (id: number | string) => {
        try {
          await apiService.deleteHistoryItem(id)
          set((state) => ({
            translationHistory: state.translationHistory.filter(
              (entry) => String(entry.id) !== String(id)
            ),
          }))
        } catch (err) {
          console.error('Failed to delete history item:', err)
        }
      },

      refreshHistory: async () => {
        try {
          const data = await apiService.getHistory({ page_size: 50 })
          set({ translationHistory: data.history })
        } catch (err) {
          console.error('Failed to refresh history:', err)
        }
      },

      searchHistory: (query: string): TranslationHistoryEntry[] => {
        const history = get().translationHistory
        if (!query.trim()) return history
        const lower = query.toLowerCase()
        return history.filter((entry) => {
          const original = (entry.source_text || entry.originalText || '').toLowerCase()
          const translated = (entry.translated_text || entry.translatedText || '').toLowerCase()
          return original.includes(lower) || translated.includes(lower)
        })
      },

      filterHistory: (sourceLang: string, targetLang: string): TranslationHistoryEntry[] => {
        const history = get().translationHistory
        return history.filter((entry) => {
          const src = entry.source_language || (typeof entry.sourceLanguage === 'object' ? entry.sourceLanguage?.code : '')
          const tgt = entry.target_language || (typeof entry.targetLanguage === 'object' ? entry.targetLanguage?.code : '')
          return (
            (!sourceLang || src === sourceLang) &&
            (!targetLang || tgt === targetLang)
          )
        })
      },

      getLanguageName: (code: string): string => {
        if (code === 'auto') return 'Auto Detect'
        const found = get().availableLanguages.find((l) => l.code === code)
        if (found) return found.name
        return DEFAULT_LANGUAGES[code] || code
      },
    }),
    {
      name: 'translation-app-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        selectedSource: state.selectedSource,
        selectedTarget: state.selectedTarget,
      }),
    }
  )
)

export const useStore = useTranslationStore
