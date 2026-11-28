import { ArrowRight, Clock } from 'lucide-react'
import { useTranslationStore } from '@/store/appStore'

const FLAG: Record<string, string> = {
  en: '🇬🇧', hi: '🇮🇳', es: '🇪🇸', it: '🇮🇹', fr: '🇫🇷', de: '🇩🇪',
  pt: '🇵🇹', ar: '🇸🇦', az: '🇦🇿', eu: '🏴', sq: '🇦🇱',
}

function relativeTime(iso?: string | null): string {
  if (!iso) return ''
  const ms = Date.now() - new Date(iso).getTime()
  if (Number.isNaN(ms)) return ''
  const min = Math.floor(ms / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min} min ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr} hr ago`
  const d = Math.floor(hr / 24)
  return `${d}d ago`
}

function truncate(text: string, max = 42): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length > max ? clean.slice(0, max - 1) + '…' : clean
}

export default function RecentTranslations() {
  const history = useTranslationStore((s) => s.translationHistory)
  const recent = history.slice(0, 5)

  return (
    <section className="rounded-card border border-border/70 bg-card p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-bold text-foreground">Recent Translations</h3>
        <a
          href="#history"
          className="text-sm font-semibold text-electric transition hover:text-electric-soft"
        >
          View All
        </a>
      </div>

      {recent.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-foreground">No translations yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Translations you make will appear here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {recent.map((entry) => {
            const src = entry.source_language || ''
            const tgt = entry.target_language || ''
            const sourceText = entry.source_text || entry.originalText || ''
            const translatedText = entry.translated_text || entry.translatedText || ''
            return (
              <li key={String(entry.id)} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span className="text-lg" aria-hidden="true">{FLAG[src] ?? '🌐'}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <span className="uppercase">{src}</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    <span className="uppercase">{tgt}</span>
                  </div>
                  <p className="truncate text-sm text-foreground">
                    <span className="text-muted-foreground">{truncate(sourceText, 28)}</span>
                    <span className="mx-2 text-muted-foreground/50">→</span>
                    <span className="font-medium">{truncate(translatedText, 34)}</span>
                  </p>
                </div>
                <span className="text-lg" aria-hidden="true">{FLAG[tgt] ?? '🌐'}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {relativeTime(entry.created_at ?? entry.timestamp)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}