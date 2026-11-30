import type { ReactNode } from 'react'
import { Handshake, History, KeyRound, Loader2, LogOut, Moon, ScanSearch, ShieldCheck, Sun, TrendingUp } from 'lucide-react'
import { Logo } from './Logo'
import { isDesktop } from '@/lib/desktop'
import type { AuthUser } from '../../shared/types'

export type AppView = 'scan' | 'services' | 'trends' | 'history' | 'settings'

const navigation: Array<{ id: AppView; label: string; icon: typeof ScanSearch }> = [
  { id: 'scan', label: '页面诊断', icon: ScanSearch },
  { id: 'services', label: '建站优化', icon: Handshake },
  { id: 'trends', label: '关键词趋势', icon: TrendingUp },
  { id: 'history', label: '历史报告', icon: History },
  { id: 'settings', label: '数据源设置', icon: KeyRound },
]

interface AppShellProps {
  active: AppView
  theme: 'light' | 'dark'
  user: AuthUser
  loggingOut: boolean
  logoutError: string
  onNavigate: (view: AppView) => void
  onToggleTheme: () => void
  onLogout: () => void
  children: ReactNode
}

export function AppShell({ active, theme, user, loggingOut, logoutError, onNavigate, onToggleTheme, onLogout, children }: AppShellProps) {
  const currentLabel = navigation.find((item) => item.id === active)?.label ?? '页面诊断'
  const desktop = isDesktop()
  const displayName = user.nickname || user.username
  const accountLabel = user.tenantName || user.planName || 'CMS 账号'

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-60 shrink-0 flex-col bg-sidebar px-4 py-6 text-sidebar-foreground lg:flex">
        <div className="px-2"><Logo /></div>
        <div className="mt-10 px-3 text-xs font-semibold uppercase tracking-widest text-sidebar-muted">工作空间</div>
        <nav className="mt-3 space-y-1.5" aria-label="主导航">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" className={`nav-item ${active === id ? 'nav-item-active' : ''}`} onClick={() => onNavigate(id)} aria-current={active === id ? 'page' : undefined}>
              <Icon className="size-5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
        <div className="mt-auto rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-2 text-sm font-medium"><ShieldCheck className="size-4 text-primary" />本地安全运行</div>
          <p className="mt-2 text-xs leading-5 text-sidebar-muted">页面扫描在本机执行，密钥与登录令牌通过系统安全存储加密保存。</p>
          <div className="mt-3 text-xs text-sidebar-muted">JunYue SEO · v1.2.0</div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/90 px-5 backdrop-blur-xl lg:px-8">
          <div className="flex items-center gap-3">
            <div className="lg:hidden"><Logo compact /></div>
            <div>
              <div className="text-sm font-semibold">{currentLabel}</div>
              <div className="text-xs text-muted-foreground">JunYue SEO 工作空间</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="status-pill hidden bg-primary-soft text-primary sm:inline-flex"><span className="size-1.5 rounded-full bg-primary" />{desktop ? '桌面模式' : '浏览器预览'}</span>
            <div className="hidden items-center gap-2 border-l border-border pl-3 sm:flex" title={`${displayName} · ${accountLabel}`}>
              <div className="grid size-8 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">{displayName.trim().charAt(0).toUpperCase()}</div>
              <div className="hidden max-w-36 xl:block">
                <div className="truncate text-xs font-medium">{displayName}</div>
                <div className="truncate text-[11px] text-muted-foreground">{accountLabel}</div>
              </div>
            </div>
            <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={onLogout} disabled={loggingOut} aria-label="退出登录" title="退出登录">
              {loggingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}<span className="hidden xl:inline">退出</span>
            </button>
            <button type="button" className="grid size-9 place-items-center rounded-lg border border-border bg-surface text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={onToggleTheme} aria-label={theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'} title={theme === 'dark' ? '浅色模式' : '深色模式'}>
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
          </div>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b border-border bg-surface px-3 py-2 lg:hidden" aria-label="移动端导航">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm ${active === id ? 'bg-primary-soft text-primary' : 'text-muted-foreground'}`} onClick={() => onNavigate(id)}>
              <Icon className="size-4" />{label}
            </button>
          ))}
        </nav>
        {logoutError && <div role="alert" className="mx-5 mt-4 rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-danger lg:mx-8">{logoutError}</div>}
        <main className="mx-auto max-w-screen-2xl p-5 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
