import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { AuthUser, SeoReport } from '../shared/types'
import { AppShell, type AppView } from '@/components/AppShell'
import { ScanPage } from '@/pages/ScanPage'
import { TrendsPage } from '@/pages/TrendsPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { ServicesPage } from '@/pages/ServicesPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { LoginPage } from '@/pages/LoginPage'
import { errorMessage, getDesktopApi, isDesktop } from '@/lib/desktop'

type AuthState =
  | { status: 'loading' }
  | { status: 'anonymous'; error: string }
  | { status: 'authenticated'; user: AuthUser }

function initialTheme(): 'light' | 'dark' {
  const saved = localStorage.getItem('junyue-seo-theme')
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function App() {
  const [active, setActive] = useState<AppView>('scan')
  const [theme, setTheme] = useState<'light' | 'dark'>(initialTheme)
  const [report, setReport] = useState<SeoReport | null>(null)
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' })
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('junyue-seo-theme', theme)
  }, [theme])

  useEffect(() => {
    let active = true
    if (!isDesktop()) {
      setAuth({ status: 'anonymous', error: '' })
      return
    }
    void getDesktopApi().getSession()
      .then((user) => {
        if (active) setAuth(user ? { status: 'authenticated', user } : { status: 'anonymous', error: '' })
      })
      .catch((sessionError) => {
        if (active) setAuth({ status: 'anonymous', error: errorMessage(sessionError) })
      })
    return () => { active = false }
  }, [])

  const openReport = (selected: SeoReport) => {
    setReport(selected)
    setActive('scan')
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    setLogoutError('')
    try {
      await getDesktopApi().logout()
    } catch (logoutFailure) {
      setLogoutError(errorMessage(logoutFailure))
    } finally {
      setAuth({ status: 'anonymous', error: '' })
      setReport(null)
      setActive('scan')
      setLoggingOut(false)
    }
  }

  if (auth.status === 'loading') {
    return (
      <main className="grid min-h-screen place-items-center bg-background" aria-label="正在检查登录状态">
        <div className="flex items-center gap-3 text-sm text-muted-foreground"><Loader2 className="size-5 animate-spin text-primary" />正在检查 CMS 登录状态...</div>
      </main>
    )
  }

  if (auth.status === 'anonymous') {
    return <LoginPage initialError={auth.error} onAuthenticated={(user) => setAuth({ status: 'authenticated', user })} />
  }

  return (
    <AppShell
      active={active}
      theme={theme}
      user={auth.user}
      loggingOut={loggingOut}
      logoutError={logoutError}
      onNavigate={setActive}
      onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
      onLogout={() => { void handleLogout() }}
    >
      {active === 'scan' && <ScanPage report={report} onReport={setReport} />}
      {active === 'services' && <ServicesPage />}
      {active === 'trends' && <TrendsPage onOpenSettings={() => setActive('settings')} />}
      {active === 'history' && <HistoryPage onOpen={openReport} onNewScan={() => { setReport(null); setActive('scan') }} />}
      {active === 'settings' && <SettingsPage />}
    </AppShell>
  )
}
