import { useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, Globe2, Info, Link2, Loader2, LockKeyhole, ScanLine, Search, ShieldCheck, Sparkles } from 'lucide-react'
import type { SeoReport } from '../../shared/types'
import { getDesktopApi, isDesktop } from '@/lib/desktop'
import { errorMessage } from '@/lib/desktop'
import { saveReport } from '@/lib/history'
import { RadarIllustration } from '@/components/RadarIllustration'
import { ReportView } from '@/components/ReportView'
import { Button } from '@/components/ui/button'

interface ScanPageProps {
  report: SeoReport | null
  onReport: (report: SeoReport) => void
}

export function ScanPage({ report, onReport }: ScanPageProps) {
  const [url, setUrl] = useState('')
  const [scanning, setScanning] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const desktop = isDesktop()

  useEffect(() => {
    if (report) setUrl(report.requestedUrl)
  }, [report])

  const handleScan = async () => {
    setError('')
    setNotice('')
    if (!url.trim()) {
      setError('请输入需要检测的网址')
      return
    }
    setScanning(true)
    try {
      const result = await getDesktopApi().scan({ url: url.trim() })
      saveReport(result)
      onReport(result)
      setUrl(result.requestedUrl)
    } catch (scanError) {
      setError(errorMessage(scanError))
    } finally {
      setScanning(false)
    }
  }

  const handleExport = async (format: 'json' | 'html') => {
    if (!report) return
    setExporting(true)
    setError('')
    setNotice('')
    try {
      const result = await getDesktopApi().exportReport({ format, report })
      if (result.exported) setNotice(`报告已导出：${result.path}`)
    } catch (exportError) {
      setError(errorMessage(exportError))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-primary"><span className="size-1.5 rounded-full bg-primary" />SEO AUDIT WORKSPACE</div>
          <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">页面诊断</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">输入公开网址，扫描 SEO 技术与内容基础，并评估生成式 AI 搜索（GEO）就绪度。</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 text-success" />默认拦截内网与本地地址</div>
      </div>

      {!desktop && (
        <div className="flex items-start gap-3 rounded-xl border border-warning/25 bg-warning/10 p-4 text-sm text-warning">
          <Info className="mt-0.5 size-4 shrink-0" />
          <div>当前是浏览器预览。扫描、真实关键词查询和报告导出需要运行 <strong>JunYue SEO 桌面版</strong>。</div>
        </div>
      )}

      <form className="app-card p-4 lg:p-5" onSubmit={(event) => { event.preventDefault(); void handleScan() }}>
        <label htmlFor="site-url" className="field-label">目标网址</label>
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative min-w-0 flex-1">
            <Globe2 className="pointer-events-none absolute left-4 top-3.5 size-5 text-muted-foreground" />
            <input id="site-url" className="field-input h-12 pl-12 text-base" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com 或完整页面地址" autoComplete="url" spellCheck={false} />
          </div>
          <Button type="submit" size="lg" className="h-12 md:min-w-36" disabled={scanning || !desktop}>
            {scanning ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ScanLine className="mr-2 size-4" />}
            {scanning ? '正在扫描' : '开始检测'}
          </Button>
        </div>
        <div className="mt-3 flex flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2"><LockKeyhole className="size-3.5" />仅支持公开 HTTP/HTTPS 页面，单页最多跟随 5 次重定向。</div>
          <button type="button" className="self-start text-primary hover:underline sm:self-auto" onClick={() => setUrl('https://example.com')}>使用 example.com 体验</button>
        </div>
      </form>

      {error && <div role="alert" className="rounded-xl border border-danger/25 bg-danger/10 p-4 text-sm text-danger">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-success/25 bg-success/10 p-4 text-sm text-success">{notice}</div>}

      {scanning && (
        <section className="app-card grid min-h-80 items-center gap-6 p-6 md:grid-cols-[260px_minmax(0,1fr)] lg:p-10">
          <div className="mx-auto size-56"><RadarIllustration scanning /></div>
          <div>
            <div className="status-pill status-info"><Loader2 className="size-3.5 animate-spin" />正在分析页面</div>
            <h2 className="mt-4 text-xl font-semibold">正在建立 SEO 健康快照</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">抓取页面与重定向链，解析标题、正文、图片、结构化数据，并检查 robots.txt 和 Sitemap。</p>
            <div className="mt-6 space-y-3">
              {['验证公开地址与网络响应', '解析 HTML 和搜索摘要元素', '执行 25 项 SEO 与 9 项 GEO 检查', '生成双评分与优化建议'].map((item, index) => <div key={item} className="flex items-center gap-3 text-sm"><span className="grid size-5 place-items-center rounded-full bg-primary-soft text-xs text-primary">{index + 1}</span>{item}</div>)}
            </div>
          </div>
        </section>
      )}

      {!scanning && !report && (
        <section className="app-card grid min-h-[430px] overflow-hidden lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
          <div className="flex flex-col justify-center p-7 lg:p-10">
            <span className="status-pill w-fit bg-accent-soft text-accent"><Sparkles className="size-3.5" />从数据到可执行建议</span>
            <h2 className="mt-5 max-w-xl text-3xl font-semibold leading-tight tracking-tight">让每一个页面，<br />更容易被搜索引擎理解。</h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground">无需安装脚本或部署探针。桌面版直接读取公开页面，输出 SEO 与 GEO 双评分、问题严重级别、影响说明和具体优化动作。</p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {[
                { icon: Search, title: '搜索元素', text: 'Title、Description、Canonical' },
                { icon: Link2, title: '抓取收录', text: 'Robots、Sitemap、索引许可' },
                { icon: CheckCircle2, title: '内容结构', text: 'H1、正文、图片 Alt' },
                { icon: ShieldCheck, title: '分享增强', text: 'Open Graph、结构化数据' },
                { icon: Sparkles, title: 'GEO / AI 搜索', text: '答案前置、作者时效、AI 爬虫' },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex items-start gap-3 rounded-xl border border-border bg-surface-soft p-3.5">
                  <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><Icon className="size-4" /></div>
                  <div><div className="text-sm font-medium">{title}</div><div className="mt-1 text-xs text-muted-foreground">{text}</div></div>
                </div>
              ))}
            </div>
            <button type="button" className="mt-7 flex w-fit items-center gap-2 text-sm font-medium text-primary hover:gap-3" onClick={() => { setUrl('https://example.com'); document.getElementById('site-url')?.focus() }}>从一个示例开始<ArrowRight className="size-4" /></button>
          </div>
          <div className="relative hidden items-center justify-center bg-surface-soft p-6 lg:flex">
            <div className="absolute inset-0 opacity-70" style={{ backgroundImage: 'radial-gradient(hsl(var(--primary) / 0.12) 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
            <div className="relative size-full max-w-md"><RadarIllustration /></div>
            <div className="absolute bottom-8 left-8 right-8 rounded-xl border border-border bg-surface/95 p-4 shadow-card">
              <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">双维度诊断</span><span className="status-pill status-passed">25 SEO + 9 GEO</span></div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-soft"><div className="h-full w-4/5 rounded-full bg-gradient-to-r from-primary to-accent" /></div>
            </div>
          </div>
        </section>
      )}

      {!scanning && report && <ReportView report={report} exporting={exporting} onExport={handleExport} />}
    </div>
  )
}
