import { LayoutDashboard, History, Settings, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export type AppRoute = '#dashboard' | '#history' | '#settings' | '#about'

interface NavItem {
  href: AppRoute
  label: string
  icon: typeof LayoutDashboard
}

const NAV_ITEMS: NavItem[] = [
  { href: '#dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '#history', label: 'Translation History', icon: History },
  { href: '#settings', label: 'Settings', icon: Settings },
  { href: '#about', label: 'About', icon: Info },
]

interface SidebarProps {
  currentRoute: AppRoute
  isOpen: boolean
  onClose: () => void
}

export default function Sidebar({ currentRoute, isOpen, onClose }: SidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      <div
        className={cn(
          'fixed inset-0 z-40 bg-navy/45 backdrop-blur-[1px] transition-opacity lg:hidden',
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
        aria-hidden="true"
        onClick={onClose}
      />

      <aside
        aria-label="Primary navigation"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-white/6 bg-[linear-gradient(180deg,#091330_0%,#0d1b42_52%,#091330_100%)] text-white shadow-[0_20px_60px_rgba(2,8,23,0.45)] transition-transform duration-300 lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="px-5 pt-6 pb-7">
          <div className="flex items-start justify-between gap-3">
            <a href="#dashboard" onClick={onClose} className="group flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1535] ring-1 ring-white/12 shadow-[0_8px_24px_rgba(37,99,235,0.2)]">
                <img
                  src="/verbax-mark.svg"
                  alt=""
                  aria-hidden="true"
                  className="h-7 w-7"
                  width={28}
                  height={28}
                  decoding="async"
                />
              </div>
              <div className="min-w-0 pt-0.5">
                <p className="text-[1.35rem] font-extrabold leading-none tracking-tight text-white">
                  Verba<span className="bg-gradient-to-r from-electric via-cyan-accent to-violet bg-clip-text text-transparent">X</span>
                </p>
                <p className="mt-1.5 text-[11px] font-medium tracking-[0.01em] text-slate-300/75">
                  Translate Without Limits.
                </p>
              </div>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="mt-1 rounded-lg p-2 text-white/65 transition hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="px-5">
          <div className="h-px bg-gradient-to-r from-transparent via-white/12 to-transparent" />
        </div>

        <nav className="flex-1 px-4 pt-6">
          <p className="px-3 pb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400/70">
            Workspace
          </p>
          <ul className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const isActive = currentRoute === item.href
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={onClose}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] font-semibold transition-all duration-200',
                      isActive
                        ? 'bg-gradient-to-r from-electric to-electric-soft text-white shadow-[0_10px_30px_rgba(37,99,235,0.35)]'
                        : 'text-slate-300/85 hover:bg-white/[0.06] hover:text-white'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors',
                        isActive ? 'bg-white/15 text-white' : 'bg-white/[0.04] text-slate-300/80 group-hover:bg-white/10 group-hover:text-white'
                      )}
                    >
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="truncate">{item.label}</span>
                    {isActive && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white/90" aria-hidden="true" />
                    )}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="px-4 pb-5">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.07),rgba(255,255,255,0.03))] p-4">
            <div className="pointer-events-none absolute -top-10 -right-8 h-24 w-24 rounded-full bg-electric/20 blur-2xl" aria-hidden="true" />
            <div className="mb-3 flex flex-wrap gap-2" aria-hidden="true">
              <span className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-slate-200">
                Hello
              </span>
              <span className="rounded-md border border-electric/30 bg-electric/20 px-2.5 py-1 text-[11px] font-semibold text-blue-100">
                नमस्ते
              </span>
              <span className="rounded-md border border-violet/30 bg-violet/20 px-2.5 py-1 text-[11px] font-semibold text-violet-100">
                Hola
              </span>
            </div>
            <p className="text-[13px] font-semibold tracking-wide text-white/90">
              Translate Without Limits.
            </p>
            <p className="mt-1 text-[11px] text-slate-400/80">AI-powered language workspace</p>
          </div>
        </div>
      </aside>
    </>
  )
}