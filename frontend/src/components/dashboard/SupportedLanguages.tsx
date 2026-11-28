import { useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { useTranslationStore } from '@/store/appStore'

const FLAG: Record<string, string> = {
  en: '🇬🇧',
  hi: '🇮🇳',
  es: '🇪🇸',
  it: '🇮🇹',
  fr: '🇫🇷',
  de: '🇩🇪',
  pt: '🇵🇹',
  ar: '🇸🇦',
  az: '🇦🇿',
  eu: '🏴',
  sq: '🇦🇱',
}

export default function SupportedLanguages() {
  const availableLanguages = useTranslationStore((s) => s.availableLanguages)
  const [expanded, setExpanded] = useState(false)

  const sorted = useMemo(() => {
    return [...availableLanguages].sort((a, b) => a.name.localeCompare(b.name))
  }, [availableLanguages])

  const visible = expanded ? sorted : sorted.slice(0, 6)
  const remaining = Math.max(0, sorted.length - visible.length)

  return (
    <section className="flex h-full flex-col rounded-card border border-border/70 bg-card p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-bold text-foreground">Supported Languages</h3>
        {sorted.length > 6 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 text-sm font-semibold text-electric transition hover:text-electric-soft"
          >
            {expanded ? 'Show less' : 'View All'}
            <ChevronRight
              className={`h-4 w-4 transition-transform ${expanded ? 'rotate-90' : ''}`}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground">No languages loaded from the engine.</p>
      ) : (
        <ul className="space-y-3">
          {visible.map((lang) => {
            const targets = Array.isArray(lang.targets) ? lang.targets : []
            const hasEnglishPair = targets.includes('en') || lang.code === 'en'
            const bidirectional =
              lang.code !== 'en' &&
              targets.includes('en') &&
              (availableLanguages.find((l) => l.code === 'en')?.targets ?? []).includes(lang.code)

            return (
              <li key={lang.code} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-base"
                    aria-hidden="true"
                  >
                    {FLAG[lang.code] ?? '🌐'}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{lang.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {lang.code.toUpperCase()}
                      {bidirectional ? ' · EN↔' + lang.code.toUpperCase() : hasEnglishPair ? ' · →EN' : ''}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                  {lang.code}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {!expanded && remaining > 0 && (
        <p className="mt-4 text-center text-xs font-medium text-muted-foreground">
          +{remaining} more languages
        </p>
      )}
    </section>
  )
}