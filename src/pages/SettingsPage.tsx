import { useEffect, useState } from 'react'
import { CheckCircle2, ExternalLink, Eye, EyeOff, KeyRound, Loader2, LockKeyhole, Save, ShieldCheck } from 'lucide-react'
import type { AppSettings } from '../../shared/types'
import { errorMessage, getDesktopApi, isDesktop } from '@/lib/desktop'
import { Button } from '@/components/ui/button'

const emptySettings: AppSettings = { serpApiKey: '', baiduId: '', baiduKey: '' }

export function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(emptySettings)
  const [visible, setVisible] = useState({ serpApiKey: false, baiduId: false, baiduKey: false })
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const desktop = isDesktop()

  useEffect(() => {
    if (!desktop) return
    setLoading(true)
    void getDesktopApi().getSettings().then(setSettings).catch((settingsError) => setError(errorMessage(settingsError))).finally(() => setLoading(false))
  }, [desktop])

  const update = (key: keyof AppSettings, value: string) => {
    setSettings((current) => ({ ...current, [key]: value }))
    setNotice('')
  }

  const handleSave = async () => {
    setError('')
    setNotice('')
    setSaving(true)
    try {
      await getDesktopApi().saveSettings(settings)
      setNotice('数据源配置已安全保存')
    } catch (saveError) {
      setError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-primary"><span className="size-1.5 rounded-full bg-primary" />SECURE DATA CONNECTIONS</div>
        <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">数据源设置</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">页面扫描无需密钥；关键词趋势需要配置真实数据源。密钥仅保存在当前电脑。</p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-success/25 bg-success/10 p-4 text-sm text-success"><ShieldCheck className="mt-0.5 size-5 shrink-0" /><div><strong>系统安全存储</strong><div className="mt-1 text-xs leading-5 opacity-90">桌面版使用 Electron safeStorage 加密密钥，不写入 Git、不发送到自有服务器。清除密钥后再次保存即可移除。</div></div></div>
      {!desktop && <div className="rounded-xl border border-warning/25 bg-warning/10 p-4 text-sm text-warning">浏览器预览无法读取或保存桌面密钥，请运行 JunYue SEO 桌面版。</div>}
      {error && <div role="alert" className="rounded-xl border border-danger/25 bg-danger/10 p-4 text-sm text-danger">{error}</div>}
      {notice && <div role="status" className="flex items-center gap-2 rounded-xl border border-success/25 bg-success/10 p-4 text-sm text-success"><CheckCircle2 className="size-4" />{notice}</div>}

      {loading ? (
        <div className="app-card grid min-h-64 place-items-center"><Loader2 className="size-6 animate-spin text-primary" /></div>
      ) : (
        <form className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]" onSubmit={(event) => { event.preventDefault(); void handleSave() }}>
          <div className="space-y-5">
            <section className="app-card p-5 lg:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div className="flex items-start gap-3"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><KeyRound className="size-5" /></div><div><h2 className="font-semibold">Google Trends</h2><p className="mt-1 text-sm text-muted-foreground">通过 SerpApi 获取真实时间序列、地域和对比热度。</p></div></div><span className={`status-pill w-fit ${settings.serpApiKey ? 'status-passed' : 'status-warning'}`}>{settings.serpApiKey ? '已配置' : '未配置'}</span></div>
              <div className="mt-5">
                <label htmlFor="serp-key" className="field-label">SerpApi 密钥</label>
                <div className="relative"><input id="serp-key" className="field-input pr-11" type={visible.serpApiKey ? 'text' : 'password'} value={settings.serpApiKey} onChange={(event) => update('serpApiKey', event.target.value)} placeholder="输入 SerpApi private key" autoComplete="off" spellCheck={false} /><button type="button" className="absolute right-3 top-3 text-muted-foreground hover:text-foreground" onClick={() => setVisible((current) => ({ ...current, serpApiKey: !current.serpApiKey }))} aria-label={visible.serpApiKey ? '隐藏 SerpApi 密钥' : '显示 SerpApi 密钥'}>{visible.serpApiKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div>
                <div className="mt-3 flex flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between"><span>按查询计费，最多支持 5 个关键词对比。</span><a className="inline-flex items-center gap-1 text-primary hover:underline" href="https://serpapi.com/users/sign_up" target="_blank" rel="noreferrer">获取密钥<ExternalLink className="size-3" /></a></div>
              </div>
            </section>

            <section className="app-card p-5 lg:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div className="flex items-start gap-3"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><KeyRound className="size-5" /></div><div><h2 className="font-semibold">百度指数</h2><p className="mt-1 text-sm text-muted-foreground">通过 APiHz 合规第三方接口获取近 30 天摘要。</p></div></div><span className={`status-pill w-fit ${settings.baiduId && settings.baiduKey ? 'status-passed' : 'status-warning'}`}>{settings.baiduId && settings.baiduKey ? '已配置' : '未配置'}</span></div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div><label htmlFor="baidu-id" className="field-label">APiHz 用户 ID</label><div className="relative"><input id="baidu-id" className="field-input pr-11" type={visible.baiduId ? 'text' : 'password'} value={settings.baiduId} onChange={(event) => update('baiduId', event.target.value)} placeholder="数字用户 ID" autoComplete="off" /><button type="button" className="absolute right-3 top-3 text-muted-foreground hover:text-foreground" onClick={() => setVisible((current) => ({ ...current, baiduId: !current.baiduId }))} aria-label={visible.baiduId ? '隐藏用户 ID' : '显示用户 ID'}>{visible.baiduId ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></div>
                <div><label htmlFor="baidu-key" className="field-label">APiHz 通讯密钥</label><div className="relative"><input id="baidu-key" className="field-input pr-11" type={visible.baiduKey ? 'text' : 'password'} value={settings.baiduKey} onChange={(event) => update('baiduKey', event.target.value)} placeholder="输入通讯秘钥" autoComplete="off" spellCheck={false} /><button type="button" className="absolute right-3 top-3 text-muted-foreground hover:text-foreground" onClick={() => setVisible((current) => ({ ...current, baiduKey: !current.baiduKey }))} aria-label={visible.baiduKey ? '隐藏通讯密钥' : '显示通讯密钥'}>{visible.baiduKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground"><span>返回 PC/移动日均指数、同比和环比，不提供时间序列。</span><a className="inline-flex items-center gap-1 text-primary hover:underline" href="https://www.apihz.cn/" target="_blank" rel="noreferrer">获取账号<ExternalLink className="size-3" /></a></div>
            </section>
          </div>

          <aside className="space-y-4">
            <section className="app-card p-5"><div className="flex items-center gap-2 font-medium"><LockKeyhole className="size-4 text-primary" />隐私与调用范围</div><ul className="mt-4 space-y-3 text-sm leading-6 text-muted-foreground"><li>关键词仅发送到你选择并配置的数据服务商。</li><li>不会保存查询关键词到设置文件或自有服务器。</li><li>未配置密钥时，对应趋势功能不会发出请求。</li><li>页面扫描默认限制公开地址、端口、响应体积与超时时间。</li></ul></section>
            <section className="app-card p-5"><h2 className="font-medium">关于百度数据</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">百度指数官方帮助明确表示暂不提供开放 API。本工具不抓取登录 Cookie、不反向工程网页接口，也不伪造曲线。</p><a className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline" href="http://index.baidu.com/Helper" target="_blank" rel="noreferrer">查看官方说明<ExternalLink className="size-3.5" /></a></section>
            <Button type="submit" size="lg" className="w-full" disabled={saving || !desktop}>{saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Save className="mr-2 size-4" />}{saving ? '正在安全保存' : '保存数据源配置'}</Button>
          </aside>
        </form>
      )}
    </div>
  )
}
