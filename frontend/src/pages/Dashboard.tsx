import { useEffect, useState } from 'react'
import HeroSection from '@/components/dashboard/HeroSection'
import StatsCards from '@/components/dashboard/StatsCards'
import TranslationWorkspace from '@/components/translator/TranslationWorkspace'
import SupportedLanguages from '@/components/dashboard/SupportedLanguages'
import QuickFeatures from '@/components/dashboard/QuickFeatures'
import RecentTranslations from '@/components/dashboard/RecentTranslations'
import { apiService } from '@/services/api'
import { useTranslationStore } from '@/store/appStore'

export default function DashboardPage() {
  const availableLanguages = useTranslationStore((s) => s.availableLanguages)
  const engineStatus = useTranslationStore((s) => s.engineStatus)
  const [totalTranslations, setTotalTranslations] = useState<number | null>(null)

  useEffect(() => {
    let mounted = true
    const loadStats = async () => {
      const stats = await apiService.getHistoryStats()
      if (mounted) setTotalTranslations(stats.total_translations)
    }
    void loadStats()
    const id = window.setInterval(() => void loadStats(), 30000)
    return () => {
      mounted = false
      window.clearInterval(id)
    }
  }, [])

  return (
    <div className="space-y-6">
      <HeroSection />
      <StatsCards
        languagesCount={availableLanguages.length}
        engineOnline={engineStatus === 'connected'}
        totalTranslations={totalTranslations}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <TranslationWorkspace />
        <SupportedLanguages />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <QuickFeatures />
        <RecentTranslations />
      </div>
    </div>
  )
}