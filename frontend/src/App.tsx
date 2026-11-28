import { useEffect, useState } from 'react'
import DashboardLayout from '@/components/layout/DashboardLayout'
import type { AppRoute } from '@/components/layout/Sidebar'
import DashboardPage from '@/pages/Dashboard'
import HistoryPage from '@/pages/History'
import SettingsPage from '@/pages/SettingsPage'
import AboutPage from '@/pages/About'

const ROUTES: AppRoute[] = ['#dashboard', '#history', '#settings', '#about']

function resolveRoute(hash: string): AppRoute {
  if (hash === '#translator') return '#dashboard'
  return ROUTES.includes(hash as AppRoute) ? (hash as AppRoute) : '#dashboard'
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => resolveRoute(window.location.hash))

  useEffect(() => {
    const onHashChange = () => setRoute(resolveRoute(window.location.hash))
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const page = (() => {
    switch (route) {
      case '#history':
        return <HistoryPage />
      case '#settings':
        return <SettingsPage />
      case '#about':
        return <AboutPage />
      case '#dashboard':
      default:
        return <DashboardPage />
    }
  })()

  return <DashboardLayout currentRoute={route}>{page}</DashboardLayout>
}