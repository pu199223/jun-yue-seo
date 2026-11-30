import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, LineChart, Loader2, LockKeyhole, ScanSearch, ShieldCheck, Sparkles, UserRoundPlus } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { errorMessage, getDesktopApi, isDesktop } from '@/lib/desktop'
import { RegisterForm } from '@/pages/RegisterForm'
import type { AuthUser } from '../../shared/types'

interface LoginPageProps {
  initialError?: string
  onAuthenticated: (user: AuthUser) => void
}

const highlights = [
  { icon: ScanSearch, title: 'SEO + GEO 双维度诊断', text: '从技术、内容到 AI 搜索信号，一次扫描形成可执行的优化清单。' },
  { icon: LineChart, title: '真实关键词趋势', text: '连接 Google Trends 与百度指数数据源，为内容决策提供依据。' },
  { icon: Sparkles, title: '面向增长的行动建议', text: '把问题按优先级整理，并衔接君越建站优化与持续复盘服务。' },
]

export function LoginPage({ initialError = '', onAuthenticated }: LoginPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(initialError)
  const desktop = isDesktop()
  const registering = mode === 'register'

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode)
    setPassword('')
    setShowPassword(false)
    setError('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    const normalizedUsername = username.trim()
    if (!normalizedUsername) {
      setError('请输入用户名')
      return
    }
    if (password.length < 6) {
      setError('密码长度须为 6-50 个字符')
      return
    }
    if (!desktop) return

    setLoading(true)
    try {
      const user = await getDesktopApi().login({ username: normalizedUsername, password })
      setPassword('')
      onAuthenticated(user)
    } catch (loginError) {
      setError(errorMessage(loginError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(480px,0.95fr)]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex lg:flex-col xl:p-14">
        <div className="absolute -right-32 -top-32 size-96 rounded-full border border-white/10" />
        <div className="absolute -right-16 -top-16 size-64 rounded-full border border-primary/20" />
        <div className="absolute bottom-[-8rem] left-[-6rem] size-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative"><Logo /></div>
        <div className="relative my-auto max-w-xl py-16">
          <div className="status-pill border border-white/10 bg-white/5 text-sidebar-muted"><ShieldCheck className="size-3.5 text-primary" />{registering ? 'CMS 统一账号注册' : 'CMS 统一账号登录'}</div>
          <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">让每一次优化，<br />都有数据依据。</h1>
          <p className="mt-5 max-w-lg text-sm leading-7 text-sidebar-muted">{registering ? '创建您的 CMS 租户，即可进入 JunYue SEO 桌面工作空间，完成页面诊断、关键词洞察与优化复盘。' : '登录后进入 JunYue SEO 桌面工作空间，完成页面诊断、关键词洞察与优化复盘。'}</p>
          <div className="mt-10 space-y-5">
            {highlights.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-start gap-4">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5 text-primary"><Icon className="size-5" /></div>
                <div><div className="text-sm font-medium">{title}</div><p className="mt-1 max-w-md text-xs leading-5 text-sidebar-muted">{text}</p></div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-xs text-sidebar-muted">JunYue SEO · 商业诊断工作空间</div>
      </aside>

      <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo compact /></div>
          <div className="app-card p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-medium text-primary">{registering ? <UserRoundPlus className="size-4" /> : <LockKeyhole className="size-4" />}{registering ? '创建 CMS 租户' : '安全登录'}</div>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight">{registering ? '创建您的站点' : '登录工作空间'}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{registering ? '注册即创建君越 CMS 租户，并自动进入 SEO 工作空间。' : '使用君越 CMS 后台账号登录，进入页面诊断与关键词洞察。'}</p>

            {!desktop && <div role="alert" className="mt-5 rounded-xl border border-warning/25 bg-warning/10 p-3.5 text-sm text-warning">浏览器预览无法登录或注册，请运行 JunYue SEO 桌面版。</div>}
            {!registering && error && <div role="alert" className="mt-5 rounded-xl border border-danger/25 bg-danger/10 p-3.5 text-sm text-danger">{error}</div>}

            {registering ? (
              <RegisterForm disabled={!desktop} onAuthenticated={onAuthenticated} onBackToLogin={() => switchMode('login')} />
            ) : (
              <form className="mt-6 space-y-4" onSubmit={(event) => { void handleSubmit(event) }}>
                <div>
                  <label htmlFor="login-username" className="field-label">用户名</label>
                  <input id="login-username" className="field-input" value={username} onChange={(event) => { setUsername(event.target.value); setError('') }} placeholder="请输入 CMS 用户名" autoComplete="username" autoCapitalize="none" spellCheck={false} disabled={loading || !desktop} />
                </div>
                <div>
                  <label htmlFor="login-password" className="field-label">密码</label>
                  <div className="relative">
                    <input id="login-password" className="field-input pr-11" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => { setPassword(event.target.value); setError('') }} placeholder="请输入 CMS 密码" autoComplete="current-password" disabled={loading || !desktop} />
                    <button type="button" className="absolute right-3 top-3 text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? '隐藏密码' : '显示密码'} disabled={loading || !desktop}>
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>
                <Button type="submit" className="h-11 w-full" disabled={loading || !desktop}>
                  {loading ? <><Loader2 className="mr-2 size-4 animate-spin" />正在验证 CMS 账号</> : <>登录工作空间<ArrowRight className="ml-2 size-4" /></>}
                </Button>
              </form>
            )}
            {!registering && (
              <div className="mt-5 text-center text-sm text-muted-foreground">
                还没有 CMS 账号？<button type="button" className="ml-1 font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => switchMode('register')} disabled={!desktop}>创建站点</button>
              </div>
            )}
          </div>
          <div className="mt-5 flex items-start gap-2 px-1 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" /><span>账号信息通过 HTTPS 发送至 CMS 接口；登录令牌由系统安全存储加密保存在本机。</span></div>
        </div>
      </main>
    </div>
  )
}
