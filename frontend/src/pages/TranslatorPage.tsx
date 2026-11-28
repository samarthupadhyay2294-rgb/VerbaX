import { useState, useMemo, useEffect } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { useLanguages } from '@/hooks/useLanguages'
import { useTranslationStore } from '@/store/appStore'
import type { Language } from '@/types/translation'
import LanguagePanel from '@/components/translator/LanguagePanel'
import {
  Languages,
  Eraser,
  Copy,
  Check,
  Play,
  Square,
} from 'lucide-react'

export interface TranslatorPageProps {
  selectedSource?: Language
  setSelectedSource?: (code: string) => void
  selectedTarget?: Language
  setSelectedTarget?: (code: string) => void
  inputText?: string
  setInputText?: (text: string) => void
  translatedText?: string
  setTranslatedText?: (text: string) => void
  engineStatus?: string
  setEngineStatus?: (status: any) => void
  isTranslating?: boolean
  setIsTranslating?: (val: boolean) => void
  error?: string | null
  setError?: (err: string | null) => void
  loading?: boolean
  setLoading?: (val: boolean) => void
  [key: string]: unknown
}

export default function TranslatorPage(props: TranslatorPageProps) {
  const store = useTranslationStore()
  const { handleTranslate } = useTranslation()
  const { availableLanguages, isDirectionSupported, getTargetsForSource } = useLanguages()

  const selectedSource = (props.selectedSource ?? store.selectedSource) as Language
  const selectedTarget = (props.selectedTarget ?? store.selectedTarget) as Language
  const setSelectedSource = props.setSelectedSource ?? store.setSelectedSource
  const setSelectedTarget = props.setSelectedTarget ?? store.setSelectedTarget

  const inputText = typeof props.inputText === 'string' ? props.inputText : store.inputText
  const setInputText = props.setInputText ?? store.setInputText
  const translatedText =
    typeof props.translatedText === 'string' ? props.translatedText : store.translatedText
  const isTranslating =
    typeof props.isTranslating === 'boolean' ? props.isTranslating : store.isTranslating
  const error = props.error !== undefined ? props.error : store.error

  const [copied, setCopied] = useState(false)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)

  // Character count
  const charCount = inputText.length
  const maxChars = 5000
  const isAtLimit = charCount >= maxChars * 0.9
  const warningStyle = isAtLimit ? 'text-destructive font-medium' : 'text-muted-foreground'

  // Placeholder text
  const sourcePlaceholder =
    selectedSource.code === 'auto'
      ? 'Type or paste text to translate...'
      : `Enter text to translate from ${selectedSource.name}...`

  // Source languages: languages that have at least one supported target
  const sourceLanguages = useMemo(
    () =>
      availableLanguages.filter(
        (l) => !Array.isArray(l.targets) || l.targets.length > 0
      ),
    [availableLanguages]
  )

  // Valid target languages for the currently selected source
  const validTargets = useMemo(
    () => getTargetsForSource(selectedSource.code),
    [selectedSource.code, getTargetsForSource]
  )

  // Auto-adjust target when source changes and current target is no longer valid
  useEffect(() => {
    if (validTargets.length === 0) return

    const isCurrentTargetValid = validTargets.some(
      (t) => t.code === selectedTarget.code
    )

    if (!isCurrentTargetValid) {
      // Pick first valid target
      setSelectedTarget(validTargets[0].code)
    }
  }, [selectedSource.code, validTargets, selectedTarget.code, setSelectedTarget])

  // Swap validation: reverse direction must exist
  const canSwap = useMemo(() => {
    if (selectedSource.code === 'auto' || selectedTarget.code === 'auto') {
      return false
    }
    return isDirectionSupported(selectedTarget.code, selectedSource.code)
  }, [selectedSource.code, selectedTarget.code, isDirectionSupported])

  // Check if the current direction is valid (for disabling Translate button)
  const isDirectionValid = useMemo(() => {
    if (selectedSource.code === 'auto') return true
    return isDirectionSupported(selectedSource.code, selectedTarget.code)
  }, [selectedSource.code, selectedTarget.code, isDirectionSupported])

  const handleSwap = () => {
    if (!canSwap) return
    const prevSource = selectedSource.code
    setSelectedSource(selectedTarget.code)
    setSelectedTarget(prevSource)
  }

  const handleCopy = async () => {
    if (!translatedText) return
    try {
      await navigator.clipboard.writeText(translatedText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy text:', err)
    }
  }

  const handlePlaySpeech = () => {
    if (!translatedText || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(translatedText)
    if (selectedTarget.code && selectedTarget.code !== 'auto') {
      utterance.lang = selectedTarget.code
    }
    utterance.onend = () => setIsPlayingAudio(false)
    utterance.onerror = () => setIsPlayingAudio(false)
    setIsPlayingAudio(true)
    window.speechSynthesis.speak(utterance)
  }

  const handleStopSpeech = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      setIsPlayingAudio(false)
    }
  }

  return (
    <section id="translator" className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">VerbaX</h1>
        <p className="text-sm text-muted-foreground">
          Translate Without Limits.
        </p>
      </div>

      {/* Error alert banner */}
      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-lg p-3">
          {error}
        </div>
      )}

      {/* Language Selector Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-card p-4 rounded-xl border shadow-sm">
          <LanguagePanel
            languages={sourceLanguages}
            selectedLanguage={selectedSource}
            setSelectedLanguage={(code) => setSelectedSource(code)}
            direction="source"
            canSwap={canSwap}
            onSwap={handleSwap}
            placeholder={sourcePlaceholder}
          />
        </div>

        <div className="bg-card p-4 rounded-xl border shadow-sm">
          <LanguagePanel
            languages={validTargets}
            selectedLanguage={selectedTarget}
            setSelectedLanguage={(code) => setSelectedTarget(code)}
            direction="target"
            canSwap={canSwap}
            onSwap={handleSwap}
          />
        </div>
      </div>

      {/* Translation Text Areas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Source Text Box */}
        <div className="bg-card rounded-xl border shadow-sm flex flex-col min-h-[220px]">
          <div className="p-3 border-b flex items-center justify-between text-xs text-muted-foreground">
            <span>{selectedSource.name}</span>
            <div className="flex items-center gap-2">
              <span className={warningStyle}>
                {charCount} / {maxChars}
              </span>
              {charCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setInputText('')
                    store.setTranslatedText('')
                    store.setError(null)
                  }}
                  className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                  title="Clear text"
                  aria-label="Clear text"
                >
                  <Eraser className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.ctrlKey && e.key === 'Enter') {
                e.preventDefault()
                handleTranslate()
              }
            }}
            dir={
              selectedSource.code === 'ar'
                ? 'rtl'
                : selectedSource.code === 'auto'
                  ? 'auto'
                  : 'ltr'
            }
            placeholder={sourcePlaceholder}
            className="flex-1 w-full p-4 bg-transparent resize-none focus:outline-none text-base placeholder:text-muted-foreground"
            rows={7}
            maxLength={maxChars}
            aria-label="Source text input"
          />
        </div>

        {/* Target Translated Text Box */}
        <div className="bg-card rounded-xl border shadow-sm flex flex-col min-h-[220px]">
          <div className="p-3 border-b flex items-center justify-between text-xs text-muted-foreground">
            <span>{selectedTarget.name}</span>
            <div className="flex items-center gap-2">
              {translatedText && (
                <>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground flex items-center gap-1"
                    title="Copy translation"
                    aria-label="Copy translation"
                  >
                    {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                  </button>
                  {isPlayingAudio ? (
                    <button
                      type="button"
                      onClick={handleStopSpeech}
                      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                      title="Stop audio"
                      aria-label="Stop audio"
                    >
                      <Square className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePlaySpeech}
                      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                      title="Listen"
                      aria-label="Listen"
                    >
                      <Play className="h-4 w-4" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
          <textarea
            value={translatedText}
            readOnly
            dir={selectedTarget.code === 'ar' ? 'rtl' : 'ltr'}
            placeholder="Translation will appear here..."
            className="flex-1 w-full p-4 bg-transparent resize-none focus:outline-none text-base placeholder:text-muted-foreground"
            rows={7}
            aria-label="Translated output"
          />
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground hidden sm:inline">
          Tip: Press <kbd className="px-1.5 py-0.5 rounded border bg-muted font-mono">Ctrl + Enter</kbd> to translate
        </span>
        <button
          type="button"
          onClick={handleTranslate}
          disabled={isTranslating || charCount === 0 || charCount > maxChars || !isDirectionValid}
          className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-lg font-medium text-sm transition-all shadow-sm ${
            isTranslating || charCount === 0 || charCount > maxChars || !isDirectionValid
              ? 'bg-primary/50 text-primary-foreground cursor-not-allowed opacity-60'
              : 'bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95'
          }`}
          aria-label="Translate"
        >
          {isTranslating ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="3"
                  fill="none"
                  className="opacity-25"
                />
                <path
                  fill="currentColor"
                  className="opacity-75"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span>Translating...</span>
            </>
          ) : (
            <>
              <Languages className="h-4 w-4" />
              <span>Translate</span>
            </>
          )}
        </button>
      </div>
    </section>
  )
}
