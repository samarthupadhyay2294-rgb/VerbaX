import { useEffect, useState } from 'react'
import Sidebar, { type AppRoute } from './Sidebar'
import Header from './Header'
import { apiService } from '@/services/api'
import { useTranslationStore } from '@/store/appStore'

interface DashboardLayoutProps {
  currentRoute: AppRoute
  children: React.ReactNode
}

export default function DashboardLayout({ currentRoute, children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const setEngineStatus = useTranslationStore((s) => s.setEngineStatus)
  const setAvailableLanguages = useTranslationStore((s) => s.setAvailableLanguages)
  const setIsLoadingLanguages = useTranslationStore((s) => s.setIsLoadingLanguages)
  const refreshHistory = useTranslationStore((s) => s.refreshHistory)

  // Engine health polling — keeps the header indicator real on all pages.
  useEffect(() => {
    let mounted = true
    const check = async () => {
      try {
        const health = await apiService.getHealth()
        if (mounted) {
          setEngineStatus(health.libretranslate_connected ? 'connected' : 'disconnected')
        }
      } catch {
        if (mounted) setEngineStatus('disconnected')
      }
    }
    void check()
    const id = window.setInterval(() => void check(), 15000)
    return () => {
      mounted = false
      window.clearInterval(id)
    }
  }, [setEngineStatus])

  // Language discovery on mount (shared across pages).
  useEffect(() => {
    let mounted = true
    const load = async () => {
      setIsLoadingLanguages(true)
      try {
        const langs = await apiService.getLanguages()
        if (mounted && langs.length > 0) setAvailableLanguages(langs)
      } catch (err) {
        console.error('Failed to load languages:', err)
      } finally {
        if (mounted) setIsLoadingLanguages(false)
      }
    }
    void load()
    return () => {
      mounted = false
    }
  }, [setAvailableLanguages, setIsLoadingLanguages])

  // History on mount.
  useEffect(() => {
    void refreshHistory()
  }, [refreshHistory])

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar
        currentRoute={currentRoute}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-[260px]">
        <Header currentRoute={currentRoute} onMenuOpen={() => setSidebarOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1280px]">{children}</div>
        </main>
      </div>
    </div>
  )
}