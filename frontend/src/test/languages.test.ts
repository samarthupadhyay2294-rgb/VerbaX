import { createElement } from 'react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, renderHook } from '@testing-library/react'
import { useTranslationStore } from '@/store/appStore'
import { useLanguages } from '@/hooks/useLanguages'
import { apiService } from '@/services/api'
import TranslatorPage from '@/pages/TranslatorPage'

describe('useLanguages direction filtering', () => {
  beforeEach(() => {
    useTranslationStore.setState({
      availableLanguages: [
        { code: 'en', name: 'English', targets: ['hi', 'es', 'it', 'fr', 'de', 'pt'] },
        { code: 'sq', name: 'Albanian', targets: ['en'] },
        { code: 'ar', name: 'Arabic', targets: ['en'] },
        { code: 'az', name: 'Azerbaijani', targets: ['en'] },
        { code: 'eu', name: 'Basque', targets: ['en'] },
        { code: 'hi', name: 'Hindi', targets: ['en'] },
        { code: 'es', name: 'Spanish', targets: ['en'] },
      ],
    })
  })

  it('filters target languages strictly by source language targets', () => {
    const { result } = renderHook(() => useLanguages())

    const enTargets = result.current.getTargetsForSource('en').map((l) => l.code)
    expect(enTargets).toEqual(['hi', 'es'])

    for (const code of ['sq', 'ar', 'az', 'eu']) {
      const targets = result.current.getTargetsForSource(code).map((l) => l.code)
      expect(targets).toEqual(['en'])
    }
  })

  it('validates supported and unsupported translation directions for sq, ar, az, eu', () => {
    const { result } = renderHook(() => useLanguages())

    expect(result.current.isDirectionSupported('en', 'hi')).toBe(true)
    expect(result.current.isDirectionSupported('hi', 'en')).toBe(true)

    for (const code of ['sq', 'ar', 'az', 'eu']) {
      expect(result.current.isDirectionSupported(code, 'en')).toBe(true)
      // Reverse direction is NOT supported
      expect(result.current.isDirectionSupported('en', code)).toBe(false)
      // Pivot is NOT supported
      expect(result.current.isDirectionSupported(code, 'hi')).toBe(false)
    }

    // Same language is NOT supported
    expect(result.current.isDirectionSupported('en', 'en')).toBe(false)
  })

  it('refreshes stale cached source and target languages when availableLanguages updates', () => {
    useTranslationStore.setState({
      selectedSource: { code: 'sq', name: 'sq' },
      selectedTarget: { code: 'es', name: 'Spanish' },
    })

    useTranslationStore.getState().setAvailableLanguages([
      { code: 'en', name: 'English', targets: ['es'] },
      { code: 'sq', name: 'Albanian', targets: ['en'] },
      { code: 'es', name: 'Spanish', targets: ['en'] },
    ])

    const state = useTranslationStore.getState()
    expect(state.selectedSource).toEqual({ code: 'sq', name: 'Albanian', targets: ['en'] })
    expect(state.selectedTarget).toEqual({ code: 'en', name: 'English', targets: ['es'] })
  })
})

describe('TranslatorPage four languages integration', () => {
  const sampleLanguages = [
    { code: 'en', name: 'English', targets: ['es', 'fr'] },
    { code: 'sq', name: 'Albanian', targets: ['en'] },
    { code: 'ar', name: 'Arabic', targets: ['en'] },
    { code: 'az', name: 'Azerbaijani', targets: ['en'] },
    { code: 'eu', name: 'Basque', targets: ['en'] },
    { code: 'es', name: 'Spanish', targets: ['en'] },
  ]

  beforeEach(() => {
    vi.restoreAllMocks()
    useTranslationStore.setState({
      selectedSource: { code: 'en', name: 'English', targets: ['es', 'fr'] },
      selectedTarget: { code: 'es', name: 'Spanish', targets: ['en'] },
      inputText: '',
      translatedText: '',
      isTranslating: false,
      error: null,
      loading: false,
      engineStatus: 'connected',
      availableLanguages: sampleLanguages,
      isLoadingLanguages: false,
      translationHistory: [],
    })
  })

  it('enables Translate for sq, ar, az, eu -> en, preserves Arabic RTL, and sends text/source_language/target_language', async () => {
    vi.spyOn(apiService, 'getLanguages').mockResolvedValue(sampleLanguages)
    vi.spyOn(apiService, 'getHealth').mockResolvedValue({
      status: 'ok',
      backend: 'fastapi',
      libretranslate_connected: true,
      available_languages_count: 6,
      supported_pairs_count: 6,
      engine_status: 'connected',
    })
    const translateSpy = vi.spyOn(apiService, 'translateText').mockResolvedValue({
      success: true,
      translatedText: 'Welcome to the world',
      source: 'ar',
      target: 'en',
      original_text: 'مرحبا بالعالم',
      translated_text: 'Welcome to the world',
      source_language: 'ar',
      target_language: 'en',
    })

    render(createElement(TranslatorPage))

    const selects = screen.getAllByRole('combobox')
    const sourceSelect = selects[0]
    const targetSelect = selects[1]

    // Select Arabic as source -> target should auto-adjust to English
    fireEvent.change(sourceSelect, { target: { value: 'ar' } })
    await waitFor(() => {
      expect((targetSelect as HTMLSelectElement).value).toBe('en')
    })

    const sourceInput = screen.getByLabelText('Source text input') as HTMLTextAreaElement
    expect(sourceInput.getAttribute('dir')).toBe('rtl')

    fireEvent.change(sourceInput, { target: { value: 'مرحبا بالعالم' } })

    const translateBtn = screen.getByRole('button', { name: 'Translate' }) as HTMLButtonElement
    expect(translateBtn.disabled).toBe(false)

    fireEvent.click(translateBtn)

    await waitFor(() => {
      expect(translateSpy).toHaveBeenCalledWith({
        text: 'مرحبا بالعالم',
        source_language: 'ar',
        target_language: 'en',
      })
    })

    const outputBox = screen.getByLabelText('Translated output') as HTMLTextAreaElement
    expect(outputBox.getAttribute('dir')).toBe('ltr')
    await waitFor(() => {
      expect(outputBox.value).toBe('Welcome to the world')
    })
  })

  it('supports sq, az, eu -> en and excludes unsupported reverse targets when en is selected', async () => {
    vi.spyOn(apiService, 'getLanguages').mockResolvedValue(sampleLanguages)
    vi.spyOn(apiService, 'getHealth').mockResolvedValue({
      status: 'ok',
      backend: 'fastapi',
      libretranslate_connected: true,
      available_languages_count: 6,
      supported_pairs_count: 6,
      engine_status: 'connected',
    })

    const cases = [
      { code: 'sq', input: 'Përshëndetje, si jeni?', output: 'Hello, how are you?' },
      { code: 'az', input: 'Salam, necəsiniz?', output: 'Hello, how are you?' },
      { code: 'eu', input: 'Kaixo, zer moduz zaude?', output: 'Hello, how are you?' },
    ]

    const translateSpy = vi.spyOn(apiService, 'translateText').mockImplementation(async (req) => ({
      success: true,
      translatedText: 'Hello, how are you?',
      source: req.source_language || 'auto',
      target: req.target_language || 'en',
      original_text: req.text || '',
      translated_text: 'Hello, how are you?',
      source_language: req.source_language || 'auto',
      target_language: req.target_language || 'en',
    }))

    render(createElement(TranslatorPage))

    const selects = screen.getAllByRole('combobox')
    const sourceSelect = selects[0] as HTMLSelectElement
    const targetSelect = selects[1] as HTMLSelectElement

    // When English is source, sq/ar/az/eu must NOT be in target options
    const enTargetValues = Array.from(targetSelect.options).map((o) => o.value)
    expect(enTargetValues).toEqual(['es'])
    for (const unsupported of ['sq', 'ar', 'az', 'eu']) {
      expect(enTargetValues).not.toContain(unsupported)
    }

    const sourceInput = screen.getByLabelText('Source text input') as HTMLTextAreaElement
    const outputBox = screen.getByLabelText('Translated output') as HTMLTextAreaElement
    const translateBtn = screen.getByRole('button', { name: 'Translate' }) as HTMLButtonElement

    for (const c of cases) {
      fireEvent.change(sourceSelect, { target: { value: c.code } })
      await waitFor(() => {
        expect(targetSelect.value).toBe('en')
      })
      expect(sourceInput.getAttribute('dir')).toBe('ltr')

      fireEvent.change(sourceInput, { target: { value: c.input } })
      expect(translateBtn.disabled).toBe(false)
      fireEvent.click(translateBtn)

      await waitFor(() => {
        expect(translateSpy).toHaveBeenCalledWith({
          text: c.input,
          source_language: c.code,
          target_language: 'en',
        })
      })
      await waitFor(() => {
        expect(outputBox.value).toBe(c.output)
      })
    }
  })
})
