import { Zap, Languages, HardDrive, ShieldCheck } from 'lucide-react'
import { useTranslationStore } from '@/store/appStore'

export default function QuickFeatures() {
  const engineOnline = useTranslationStore((s) => s.engineStatus === 'connected')

  const features = [
    {
      icon: Zap,
      title: 'Real-time Translation',
      description: 'Get translations instantly through the connected FastAPI backend.',
    },
    {
      icon: Languages,
      title: 'Multiple Language Support',
      description: 'Translate across languages dynamically detected from the engine.',
    },
    {
      icon: HardDrive,
      title: 'Offline Translation Engine',
      description: engineOnline
        ? 'LibreTranslate and Argos models are running locally on this machine.'
        : 'Runs locally when the LibreTranslate engine is online.',
    },
    {
      icon: ShieldCheck,
      title: 'Secure Translation',
      description: 'Requests are processed by your local backend; no fake cloud claims.',
    },
  ]

  return (
    <section className="rounded-card border border-border/70 bg-card p-5 shadow-card">
      <h3 className="mb-4 text-base font-bold text-foreground">Quick Features</h3>
      <ul className="space-y-4">
        {features.map((f) => {
          const Icon = f.icon
          return (
            <li key={f.title} className="flex gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-electric/10 text-electric">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{f.title}</p>
                <p className="text-sm leading-relaxed text-muted-foreground">{f.description}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}