import { useEffect, useMemo, useState } from 'react'
import { Search, Trash2, Copy, Check, Filter } from 'lucide-react'
import { apiService } from '@/services/api'
import { useTranslationStore } from '@/store/appStore'
import type { TranslationHistoryEntry } from '@/types/translation'

function fmt(iso?: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString()
}

export default function HistoryPage() {
  const availableLanguages = useTranslationStore((s) => s.availableLanguages)
  const refreshHistory = useTranslationStore((s) => s.refreshHistory)
  const [items, setItems] = useState<TranslationHistoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sourceLang, setSourceLang] = useState('')
  const [targetLang, setTargetLang] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      try {
        const res = await apiService.getHistory({
          page_size: 100,
          search: search || undefined,
          source_lang: sourceLang || undefined,
          target_lang: targetLang || undefined,
        })
        if (active) setItems(res.history)
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [search, sourceLang, targetLang])

  const langs = useMemo(
    () => [...availableLanguages].sort((a, b) => a.name.localeCompare(b.name)),
    [availableLanguages]
  )

  const copy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text)
    setCopiedId(id)
    window.setTimeout(() => setCopiedId(null), 1500)
  }

  const clearAll = async () => {
    await apiService.clearHistory()
    setItems([])
    setConfirmClear(false)
    void refreshHistory()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Translation History</h2>
          <p className="text-sm text-muted-foreground">Review, search, copy, and manage past translations.</p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmClear(true)}
          disabled={items.length === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" /> Clear History
        </button>
      </div>

      {confirmClear && (
        <div className="rounded-card border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">Clear all translation history? This cannot be undone.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => void clearAll()} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700">Clear all</button>
            <button type="button" onClick={() => setConfirmClear(false)} className="rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted">Cancel</button>
          </div>
        </div>
      )}

      <div className="grid gap-3 rounded-card border border-border/70 bg-card p-4 shadow-card md:grid-cols-[1fr_180px_180px]">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search source or translated text..."
            className="w-full rounded-xl border border-input bg-white py-2.5 pl-9 pr-3 text-sm focus:border-electric focus:ring-2 focus:ring-electric/20"
            aria-label="Search history"
          />
        </label>
        <label className="relative block">
          <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <select value={sourceLang} onChange={(e) => setSourceLang(e.target.value)} className="w-full appearance-none rounded-xl border border-input bg-white py-2.5 pl-9 pr-3 text-sm" aria-label="Filter source language">
            <option value="">All source</option>
            {langs.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
        </label>
        <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="w-full rounded-xl border border-input bg-white px-3 py-2.5 text-sm" aria-label="Filter target language">
          <option value="">All target</option>
          {langs.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
        </select>
      </div>

      <div className="overflow-hidden rounded-card border border-border/70 bg-card shadow-card">
        {loading ? (
          <div className="p-8 text-sm text-muted-foreground">Loading history...</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-foreground">No history found</p>
            <p className="mt-1 text-sm text-muted-foreground">Translations you make will appear here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border/70">
            {items.map((entry) => {
              const id = String(entry.id)
              return (
                <li key={id} className="grid gap-3 p-4 sm:grid-cols-[1fr_auto] sm:items-start">
                  <div className="min-w-0">
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-secondary-foreground uppercase">{entry.source_language}</span>
                      <span aria-hidden="true">→</span>
                      <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-secondary-foreground uppercase">{entry.target_language}</span>
                      <span>{fmt(entry.created_at ?? entry.timestamp)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{entry.source_text}</p>
                    <p className="mt-1 text-sm font-medium text-foreground">{entry.translated_text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copy(id, entry.translated_text || '')}
                    className="inline-flex items-center gap-1 self-start rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                    aria-label="Copy translated text"
                  >
                    {copiedId === id ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedId === id ? 'Copied' : 'Copy'}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}