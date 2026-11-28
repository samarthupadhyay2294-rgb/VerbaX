import { describe, it, expect, beforeEach } from 'vitest'
import { useTranslationStore } from '@/store/appStore'

describe('useTranslationStore', () => {
  beforeEach(() => {
    useTranslationStore.setState({
      selectedSource: { code: 'en', name: 'English' },
      selectedTarget: { code: 'es', name: 'Spanish' },
      inputText: '',
      translatedText: '',
      isTranslating: false,
      error: null,
      loading: false,
      engineStatus: 'disconnected',
      availableLanguages: [
        { code: 'en', name: 'English', targets: ['es', 'fr', 'hi'] },
        { code: 'es', name: 'Spanish', targets: ['en'] },
      ],
      isLoadingLanguages: false,
      translationHistory: [],
    })
  })

  it('updates input text correctly', () => {
    const { setInputText } = useTranslationStore.getState()
    setInputText('Hello world')
    expect(useTranslationStore.getState().inputText).toBe('Hello world')
  })

  it('updates selected languages correctly', () => {
    const { setSelectedSource, setSelectedTarget } = useTranslationStore.getState()
    setSelectedSource('es')
    setSelectedTarget('en')
    expect(useTranslationStore.getState().selectedSource.code).toBe('es')
    expect(useTranslationStore.getState().selectedTarget.code).toBe('en')
  })

  it('manages translation history correctly', () => {
    const { addToHistory, clearHistory } = useTranslationStore.getState()
    addToHistory({
      id: 'test-1',
      source_text: 'Hello',
      translated_text: 'Hola',
      source_language: 'en',
      target_language: 'es',
    })

    expect(useTranslationStore.getState().translationHistory.length).toBe(1)
    expect(useTranslationStore.getState().translationHistory[0].source_text).toBe('Hello')

    clearHistory()
    expect(useTranslationStore.getState().translationHistory.length).toBe(0)
  })
})
