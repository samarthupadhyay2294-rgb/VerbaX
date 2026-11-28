import { useMemo } from 'react'
import { useTranslationStore } from '@/store/appStore'

export default function SettingsPage() {
  const availableLanguages = useTranslationStore((s) => s.availableLanguages)
  const selectedSource = useTranslationStore((s) => s.selectedSource)
  const selectedTarget = useTranslationStore((s) => s.selectedTarget)
  const setSelectedSource = useTranslationStore((s) => s.setSelectedSource)
  const setSelectedTarget = useTranslationStore((s) => s.setSelectedTarget)
  const engineStatus = useTranslationStore((s) => s.engineStatus)

  const langs = useMemo(
    () => [...availableLanguages].sort((a, b) => a.name.localeCompare(b.name)),
    [availableLanguages]
  )
  const sourceOptions = langs.filter((l) => !Array.isArray(l.targets) || l.targets.length > 0)
  const targets = useMemo(() => {
    const src = langs.find((l) => l.code === selectedSource.code)
    if (!src || !Array.isArray(src.targets)) return langs
    return langs.filter((l) => src.targets?.includes(l.code))
  }, [langs, selectedSource.code])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Settings</h2>
        <p className="text-sm text-muted-foreground">Manage translation defaults and app preferences.</p>
      </div>

      <section className="rounded-card border border-border/70 bg-card p-5 shadow-card">
        <h3 className="text-base font-bold text-foreground">Language Preferences</h3>
        <p className="mt-1 text-sm text-muted-foreground">Default languages used by the translation workspace.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-foreground">Default source language</span>
            <select
              value={selectedSource.code}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="w-full rounded-xl border border-input bg-white px-3 py-2.5 text-sm focus:border-electric focus:ring-2 focus:ring-electric/20"
            >
              <option value="auto">Auto Detect</option>
              {sourceOptions.map((l) => <option key={l.code} value={l.code}>{l.name} ({l.code})</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-foreground">Default target language</span>
            <select
              value={selectedTarget.code}
              onChange={(e) => setSelectedTarget(e.target.value)}
              className="w-full rounded-xl border border-input bg-white px-3 py-2.5 text-sm focus:border-electric focus:ring-2 focus:ring-electric/20"
            >
              {targets.map((l) => <option key={l.code} value={l.code}>{l.name} ({l.code})</option>)}
            </select>
          </label>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Preferences are saved locally in your browser.</p>
      </section>

      <section className="rounded-card border border-border/70 bg-card p-5 shadow-card">
        <h3 className="text-base font-bold text-foreground">Engine Status</h3>
        <div className="mt-4 flex items-center gap-3">
          <span className={`h-2.5 w-2.5 rounded-full ${engineStatus === 'connected' ? 'bg-success' : 'bg-red-500'}`} aria-hidden="true" />
          <p className="text-sm text-foreground">
            {engineStatus === 'connected' ? 'LibreTranslate engine is connected.' : 'Engine is offline or unreachable.'}
          </p>
        </div>
      </section>
    </div>
  )
}