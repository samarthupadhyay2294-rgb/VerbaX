import { Menu, Wifi, WifiOff } from 'lucide-react'
import { useTranslationStore } from '@/store/appStore'
import type { AppRoute } from './Sidebar'
import { cn } from '@/lib/utils'

const PAGE_TITLES: Record<AppRoute, string> = {
  '#dashboard': 'Dashboard',
  '#history': 'Translation History',
  '#settings': 'Settings',
  '#about': 'About',
}

interface HeaderProps {
  currentRoute: AppRoute
  onMenuOpen: () => void
}

export default function Header({ currentRoute, onMenuOpen }: HeaderProps) {
  const engineStatus = useTranslationStore((s) => s.engineStatus)
  const isOnline = engineStatus === 'connected'

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border/70 bg-lavender/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-white text-foreground transition hover:bg-muted lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-3">
          <div className="hidden h-9 w-9 items-center justify-center rounded-lg bg-navy ring-1 ring-border/60 sm:flex lg:hidden">
            <img src="/verbax-mark.svg" alt="" aria-hidden="true" className="h-5 w-5" width={20} height={20} />
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted-foreground lg:hidden">
              VerbaX
            </p>
            <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
              {PAGE_TITLES[currentRoute]}
            </h1>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <div
          className={cn(
            'flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold sm:text-sm',
            isOnline
              ? 'border-success/20 bg-success/10 text-green-700'
              : 'border-red-200 bg-red-50 text-red-700'
          )}
          role="status"
          aria-live="polite"
        >
          <span
            className={cn(
              'h-2 w-2 rounded-full',
              isOnline ? 'bg-success' : 'bg-red-500'
            )}
            aria-hidden="true"
          />
          {isOnline ? (
            <Wifi className="hidden h-4 w-4 sm:block" aria-hidden="true" />
          ) : (
            <WifiOff className="hidden h-4 w-4 sm:block" aria-hidden="true" />
          )}
          <span>{isOnline ? 'Engine Online' : 'Engine Offline'}</span>
        </div>

        <div
          className="flex h-9 w-9 items-center justify-center rounded-full gradient-brand text-sm font-bold text-white shadow-card"
          aria-label="User profile: SU"
          title="Signed in user"
        >
          SU
        </div>
      </div>
    </header>
  )
}