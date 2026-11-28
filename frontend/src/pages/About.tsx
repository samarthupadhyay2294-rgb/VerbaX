import { useEffect, useState } from 'react'
import { Server, Cpu } from 'lucide-react'
import { apiService } from '@/services/api'
import { useTranslationStore } from '@/store/appStore'

export default function AboutPage() {
  const availableLanguages = useTranslationStore((s) => s.availableLanguages)
  const [health, setHealth] = useState<{ backend: string; engine: string; langs: number; pairs: number } | null>(null)

  useEffect(() => {
    let mounted = true
    apiService.getHealth().then((h) => {
      if (!mounted) return
      setHealth({
        backend: h.backend,
        engine: h.engine_status,
        langs: h.available_languages_count,
        pairs: h.supported_pairs_count,
      })
    })
    return () => { mounted = false }
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">About</h2>
        <p className="text-sm text-muted-foreground">Application, engine, and technology details.</p>
      </div>

      <section className="rounded-card border border-border/70 bg-card p-6 shadow-card">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy shadow-card">
            <img src="/verbax-mark.svg" alt="" aria-hidden="true" className="h-7 w-7" width={28} height={28} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">VerbaX</h3>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              VerbaX — Translate Without Limits. A local AI-powered translation dashboard built with React and FastAPI,
              using LibreTranslate and Argos Translate for offline-capable translation through your local backend.
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-card border border-border/70 bg-card p-5 shadow-card">
          <div className="mb-3 flex items-center gap-2 text-foreground"><Server className="h-4 w-4 text-electric" /><h3 className="font-bold">Backend & Engine</h3></div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Backend</dt><dd className="font-medium text-foreground">FastAPI (127.0.0.1:8000)</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Engine</dt><dd className="font-medium text-foreground">LibreTranslate (127.0.0.1:5000)</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Engine status</dt><dd className="font-medium text-foreground">{health?.engine ?? '—'}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Available languages</dt><dd className="font-medium text-foreground">{health?.langs ?? availableLanguages.length}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Supported pairs</dt><dd className="font-medium text-foreground">{health?.pairs ?? '—'}</dd></div>
          </dl>
        </section>

        <section className="rounded-card border border-border/70 bg-card p-5 shadow-card">
          <div className="mb-3 flex items-center gap-2 text-foreground"><Cpu className="h-4 w-4 text-violet" /><h3 className="font-bold">Technology</h3></div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><span className="font-medium text-foreground">Frontend:</span> React, Vite, TypeScript, Tailwind CSS</li>
            <li><span className="font-medium text-foreground">Backend:</span> Python, FastAPI, SQLAlchemy</li>
            <li><span className="font-medium text-foreground">Translation:</span> LibreTranslate, Argos Translate</li>
            <li><span className="font-medium text-foreground">Storage:</span> SQLite (translation history)</li>
          </ul>
        </section>
      </div>

      <section className="rounded-card border border-border/70 bg-card p-5 shadow-card">
        <h3 className="mb-3 font-bold text-foreground">Detected languages</h3>
        {availableLanguages.length === 0 ? (
          <p className="text-sm text-muted-foreground">Language data unavailable. Check engine connection.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {availableLanguages.map((l) => (
              <span key={l.code} className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                {l.name} ({l.code})
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}