import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { errorMessage, getDesktopApi } from '@/lib/desktop'
import { validateRegistration } from '../../shared/registration'
import type { AuthUser } from '../../shared/types'

interface RegisterFormProps {
  disabled: boolean
  onAuthenticated: (user: AuthUser) => void
  onBackToLogin: () => void
}

interface RegistrationFormState {
  tenantName: string
  username: string
  password: string
  confirmPassword: string
  email: string
  phone: string
  agreeTerms: boolean
}

const emptyForm: RegistrationFormState = {
  tenantName: '',
  username: '',
  password: '',
  confirmPassword: '',
  email: '',
  phone: '',
  agreeTerms: false,
}

export function RegisterForm({ disabled, onAuthenticated, onBackToLogin }: RegisterFormProps) {
  const [form, setForm] = useState<RegistrationFormState>(emptyForm)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const unavailable = disabled || loading

  const updateField = <Key extends keyof RegistrationFormState>(field: Key, value: RegistrationFormState[Key]) => {
    setForm((current) => ({ ...current, [field]: value }))
    setError('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    try {
      const request = validateRegistration(form)
      if (disabled) return
      setLoading(true)
      const user = await getDesktopApi().register(request)
      setForm(emptyForm)
      onAuthenticated(user)
    } catch (registrationError) {
      setError(errorMessage(registrationError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {error && <div role="alert" className="mt-5 rounded-xl border border-danger/25 bg-danger/10 p-3.5 text-sm text-danger">{error}</div>}
      <form className="mt-5 space-y-3.5" noValidate onSubmit={(event) => { void handleSubmit(event) }}>
        <div>
          <label htmlFor="register-tenant-name" className="field-label"><span aria-hidden="true" className="mr-1 text-danger">*</span>企业名称</label>
          <input id="register-tenant-name" name="tenantName" aria-label="企业名称" className="field-input" value={form.tenantName} onChange={(event) => updateField('tenantName', event.target.value)} placeholder="请输入企业名称" autoComplete="organization" maxLength={100} disabled={unavailable} />
        </div>
        <div>
          <label htmlFor="register-username" className="field-label"><span aria-hidden="true" className="mr-1 text-danger">*</span>用户名</label>
          <input id="register-username" name="username" aria-label="用户名" className="field-input" value={form.username} onChange={(event) => updateField('username', event.target.value)} placeholder="字母开头，含数字，8-20 位" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} aria-describedby="register-username-hint" disabled={unavailable} />
          <p id="register-username-hint" className="mt-1.5 text-xs leading-5 text-muted-foreground">仅限字母和数字，注册后作为 CMS 登录账号。</p>
        </div>
        <div>
          <label htmlFor="register-password" className="field-label"><span aria-hidden="true" className="mr-1 text-danger">*</span>密码</label>
          <div className="relative">
            <input id="register-password" name="password" aria-label="密码" className="field-input pr-11" type={showPassword ? 'text' : 'password'} value={form.password} onChange={(event) => updateField('password', event.target.value)} placeholder="请设置登录密码" autoComplete="new-password" maxLength={50} aria-describedby="register-password-hint" disabled={unavailable} />
            <button type="button" className="absolute right-3 top-3 text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? '隐藏密码' : '显示密码'} disabled={unavailable}>
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <p id="register-password-hint" className="mt-1.5 text-xs leading-5 text-muted-foreground">8-50 位，须包含大写字母、小写字母、数字和特殊字符。</p>
        </div>
        <div>
          <label htmlFor="register-confirm-password" className="field-label"><span aria-hidden="true" className="mr-1 text-danger">*</span>确认密码</label>
          <div className="relative">
            <input id="register-confirm-password" name="confirmPassword" aria-label="确认密码" className="field-input pr-11" type={showConfirmPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={(event) => updateField('confirmPassword', event.target.value)} placeholder="请再次输入密码" autoComplete="new-password" maxLength={50} disabled={unavailable} />
            <button type="button" className="absolute right-3 top-3 text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setShowConfirmPassword((current) => !current)} aria-label={showConfirmPassword ? '隐藏确认密码' : '显示确认密码'} disabled={unavailable}>
              {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="register-email" className="field-label">邮箱</label>
          <input id="register-email" name="email" className="field-input" type="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} placeholder="请输入邮箱（选填）" autoComplete="email" autoCapitalize="none" spellCheck={false} disabled={unavailable} />
        </div>
        <div>
          <label htmlFor="register-phone" className="field-label">手机号</label>
          <input id="register-phone" name="phone" className="field-input" type="tel" inputMode="numeric" value={form.phone} onChange={(event) => updateField('phone', event.target.value)} placeholder="请输入手机号（选填）" autoComplete="tel" maxLength={11} disabled={unavailable} />
        </div>
        <div className="pt-1">
          <label htmlFor="register-agree" className="flex cursor-pointer items-start gap-2 text-xs leading-5 text-muted-foreground">
            <input id="register-agree" name="agreeTerms" type="checkbox" className="mt-1 size-4 shrink-0 accent-primary" checked={form.agreeTerms} onChange={(event) => updateField('agreeTerms', event.target.checked)} disabled={unavailable} />
            <span>我已阅读并同意<span className="font-medium text-foreground">《服务协议》</span>和<span className="font-medium text-foreground">《隐私政策》</span></span>
          </label>
        </div>
        <Button type="submit" className="h-11 w-full" disabled={unavailable}>
          {loading ? <><Loader2 className="mr-2 size-4 animate-spin" />正在创建站点</> : <>立即注册并进入<ArrowRight className="ml-2 size-4" /></>}
        </Button>
      </form>
      <div className="mt-4 text-center text-sm text-muted-foreground">
        已有账号？<button type="button" className="ml-1 font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={onBackToLogin} disabled={unavailable}>去登录</button>
      </div>
      <div className="mt-4 flex items-start gap-2 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />
        <span>注册会创建独立 CMS 租户；成功后使用同一账号登录网页后台和 SEO 工作空间。</span>
      </div>
    </>
  )
}
