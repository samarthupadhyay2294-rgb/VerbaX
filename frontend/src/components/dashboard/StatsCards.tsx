import { Languages, Wifi, Cpu, Activity } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatsCardsProps {
  languagesCount: number
  engineOnline: boolean
  totalTranslations: number | null
}

export default function StatsCards({
  languagesCount,
  engineOnline,
  totalTranslations,
}: StatsCardsProps) {
  const cards = [
    {
      label: 'Languages Available',
      value: languagesCount > 0 ? String(languagesCount) : '—',
      icon: Languages,
      iconClass: 'bg-electric/10 text-electric',
      valueClass: 'text-foreground',
    },
    {
      label: 'Translation Engine',
      value: engineOnline ? 'Connected' : 'Offline',
      icon: Wifi,
      iconClass: engineOnline ? 'bg-success/10 text-success' : 'bg-red-50 text-red-500',
      valueClass: engineOnline ? 'text-success' : 'text-red-600',
    },
    {
      label: 'Translation Technology',
      value: 'LibreTranslate + Argos',
      icon: Cpu,
      iconClass: 'bg-violet/10 text-violet',
      valueClass: 'text-foreground text-base sm:text-lg',
    },
    {
      label: 'Translation Activity',
      value:
        totalTranslations !== null ? String(totalTranslations) : '—',
      icon: Activity,
      iconClass: 'bg-amber-50 text-amber-600',
      valueClass: 'text-foreground',
      sub: totalTranslations !== null ? 'total translations' : 'unavailable',
    },
  ] as const

  return (
    <section aria-label="Dashboard statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <div
            key={card.label}
            className="rounded-card border border-border/70 bg-card p-5 shadow-card"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-muted-foreground">{card.label}</p>
                <p className={cn('mt-2 text-2xl font-extrabold tracking-tight', card.valueClass)}>
                  {card.value}
                </p>
                {'sub' in card && card.sub && (
                  <p className="mt-1 text-xs text-muted-foreground">{card.sub}</p>
                )}
              </div>
              <div
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                  card.iconClass
                )}
                aria-hidden="true"
              >
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        )
      })}
    </section>
  )
}