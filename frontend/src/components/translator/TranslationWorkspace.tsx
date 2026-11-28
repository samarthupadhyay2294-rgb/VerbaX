import { useState, useMemo, useEffect, useRef } from 'react'
import { ArrowLeftRight, Copy, Check, Eraser, Loader2, Languages } from 'lucide-react'
import { useTranslationStore } from '@/store/appStore'
import { useLanguages } from '@/hooks/useLanguages'
import { apiService, ApiError } from '@/services/api'
import { cn } from '@/lib/utils'

const MAX_CHARS = 5000

export default function TranslationWorkspace() {
  const selectedSource = useTranslationStore((s) => s.selectedSource)
  const selectedTarget = useTranslationStore((s) => s.selectedTarget)
  const setSelectedSource = useTranslationStore((s) => s.setSelectedSource)
  const setSelectedTarget = useTranslationStore((s) => s.setSelectedTarget)
  const inputText = useTranslationStore((s) => s.inputText)
  const setInputText = useTranslationStore((s) => s.setInputText)
  const translatedText = useTranslationStore((s) => s.translatedText)
  const setTranslatedText = useTranslationStore((s) => s.setTranslatedText)
  const error = useTranslationStore((s) => s.error)
  const setError = useTranslationStore((s) => s.setError)
  const refreshHistory = useTranslationStore((s) => s.refreshHistory)

  const { availableLanguages, getTargetsForSource, isDirectionSupported } = useLanguages()
  const [isTranslating, setIsTranslating] = useState(false)
  const [copied, setCopied] = useState(false)
  const inFlight = useRef(false)

  const sourceLanguages = useMemo(
    () => availableLanguages.filter((l) => !Array.isArray(l.targets) || l.targets.length > 0),
    [availableLanguages]
  )
  const validTargets = useMemo(
    () => getTargetsForSource(selectedSource.code),
    [selectedSource.code, getTargetsForSource]
  )

  // Auto-adjust invalid target when source changes.
  useEffect(() => {
    if (validTargets.length === 0) return
    if (!validTargets.some((t) => t.code === selectedTarget.code)) {
      setSelectedTarget(validTargets[0].code)
    }
  }, [validTargets, selectedTarget.code, setSelectedTarget])

  const canSwap =
    selectedSource.code !== 'auto' &&
    selectedTarget.code !== 'auto' &&
    isDirectionSupported(selectedTarget.code, selectedSource.code)

  const directionValid =
    selectedSource.code === 'auto' ||
    isDirectionSupported(selectedSource.code, selectedTarget.code)

  const charCount = inputText.length
  const nearLimit = charCount >= MAX_CHARS * 0.9

  const handleSwap = () => {
    if (!canSwap) return
    const prev = selectedSource.code
    setSelectedSource(selectedTarget.code)
    setSelectedTarget(prev)
  }

  const handleClear = () => {
    setInputText('')
    setTranslatedText('')
    setError(null)
  }

  const handleCopy = async () => {
    if (!translatedText) return
    try {
      await navigator.clipboard.writeText(translatedText)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch (err) {
      console.error('Copy failed', err)
    }
  }

  const handleTranslate = async () => {
    const text = inputText.trim()
    if (!text || inFlight.current) return
    if (text.length > MAX_CHARS) {
      setError(`Text exceeds ${MAX_CHARS} characters.`)
      return
    }
    if (selectedSource.code !== 'auto' && selectedSource.code === selectedTarget.code) {
      setError('Source and target languages must differ.')
      return
    }
    if (!directionValid) {
      setError(`Translation direction ${selectedSource.code} → ${selectedTarget.code} is not supported.`)
      return
    }

    inFlight.current = true
    setIsTranslating(true)
    setError(null)
    try {
      const result = await apiService.translateText({
        text,
        source_language: selectedSource.code,
        target_language: selectedTarget.code,
      })
      setTranslatedText(result.translatedText || '')
      void refreshHistory()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Translation failed. Please try again.')
    } finally {
      inFlight.current = false
      setIsTranslating(false)
    }
  }

  return (
    <section className="rounded-card border border-border/70 bg-card p-5 shadow-card sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-electric/10 text-electric">
            <Languages className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">Translate Your Text</h3>
            <p className="text-sm text-muted-foreground">Enter text, choose languages, and translate.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <Eraser className="h-4 w-4" aria-hidden="true" />
          Clear All
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-end">
        {/* Source */}
        <div className="space-y-2">
          <label htmlFor="source-lang" className="block text-sm font-medium text-foreground">From</label>
          <select
            id="source-lang"
            value={selectedSource.code}
            onChange={(e) => setSelectedSource(e.target.value)}
            className="w-full rounded-xl border border-input bg-white px-3 py-2.5 text-sm focus:border-electric focus:ring-2 focus:ring-electric/20"
          >
            <option value="auto">Auto Detect</option>
            {sourceLanguages.map((l) => (
              <option key={l.code} value={l.code}>{l.name} ({l.code})</option>
            ))}
          </select>
        </div>

        <div className="flex justify-center lg:pb-1">
          <button
            type="button"
            onClick={handleSwap}
            disabled={!canSwap}
            className={cn(
              'inline-flex h-11 w-11 items-center justify-center rounded-full border transition',
              canSwap
                ? 'border-electric/20 bg-electric/10 text-electric hover:bg-electric hover:text-white'
                : 'cursor-not-allowed border-border bg-muted text-muted-foreground/50'
            )}
            aria-label="Swap source and target languages"
            title={canSwap ? 'Swap languages' : 'Reverse direction not supported'}
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Target */}
        <div className="space-y-2">
          <label htmlFor="target-lang" className="block text-sm font-medium text-foreground">To</label>
          <select
            id="target-lang"
            value={selectedTarget.code}
            onChange={(e) => setSelectedTarget(e.target.value)}
            className="w-full rounded-xl border border-input bg-white px-3 py-2.5 text-sm focus:border-electric focus:ring-2 focus:ring-electric/20"
          >
            {validTargets.map((l) => (
              <option key={l.code} value={l.code}>{l.name} ({l.code})</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="flex min-h-[220px] flex-col rounded-xl border border-border bg-lavender/20">
          <div className="flex items-center justify-between border-b border-border/70 px-4 py-2.5 text-xs text-muted-foreground">
            <span className="font-medium">{selectedSource.name}</span>
            <span className={nearLimit ? 'font-semibold text-destructive' : ''}>{charCount} / {MAX_CHARS}</span>
          </div>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault()
                void handleTranslate()
              }
            }}
            maxLength={MAX_CHARS}
            dir={selectedSource.code === 'ar' ? 'rtl' : selectedSource.code === 'auto' ? 'auto' : 'ltr'}
            placeholder="Enter text to translate..."
            aria-label="Source text"
            className="flex-1 resize-none bg-transparent p-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>

        <div className="flex min-h-[220px] flex-col rounded-xl border border-border bg-muted/20">
          <div className="flex items-center justify-between border-b border-border/70 px-4 py-2.5 text-xs text-muted-foreground">
            <span className="font-medium">{selectedTarget.name}</span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              disabled={!translatedText}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 transition hover:bg-muted hover:text-foreground disabled:opacity-40"
              aria-label="Copy translated text"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <textarea
            value={translatedText}
            readOnly
            dir={selectedTarget.code === 'ar' ? 'rtl' : 'ltr'}
            placeholder="Your translation will appear here..."
            aria-label="Translated text"
            className="flex-1 resize-none bg-transparent p-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-xs text-muted-foreground">
          Tip: press <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">Ctrl</kbd> + <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">Enter</kbd> to translate
        </p>
        <button
          type="button"
          onClick={() => void handleTranslate()}
          disabled={isTranslating || !inputText.trim() || charCount > MAX_CHARS || !directionValid}
          className={cn(
            'inline-flex min-w-[160px] items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-pop transition',
            isTranslating || !inputText.trim() || charCount > MAX_CHARS || !directionValid
              ? 'cursor-not-allowed bg-electric/45'
              : 'gradient-brand hover:brightness-105 active:scale-[0.99]'
          )}
        >
          {isTranslating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Translating...
            </>
          ) : (
            'Translate'
          )}
        </button>
      </div>
    </section>
  )
}