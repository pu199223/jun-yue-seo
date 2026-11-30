import { useEffect, useRef } from 'react'
import { Bot, Braces, FileText, Gauge, Globe2, Image, Link2, Server, Sparkles, X } from 'lucide-react'
import type { SeoReport } from '../../shared/types'
import { formatBytes } from '@/lib/format'

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-b border-border py-3 last:border-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm">{value || '未设置'}</dd>
    </div>
  )
}

const botPurposeLabels = {
  search: '搜索 / 答案引用',
  training: '模型训练',
  grounding: '训练 / 接地',
} as const

export function ReportDetails({ report, open, onClose }: { report: SeoReport; open: boolean; onClose: () => void }) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const metadata = report.metadata
  const metrics = [
    { label: '正文长度', value: `${metadata.wordCount}`, unit: '字 / 词', icon: FileText },
    { label: 'HTML 体积', value: formatBytes(metadata.htmlBytes), unit: '文档', icon: Globe2 },
    { label: '响应时间', value: `${metadata.responseTimeMs}`, unit: 'ms', icon: Gauge },
    { label: '图片 Alt', value: metadata.imageCount === 0 ? '—' : `${metadata.imageCount - metadata.imagesMissingAlt}/${metadata.imageCount}`, unit: '完整', icon: Image },
  ]

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="report-details-title" className="app-card flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden shadow-glow">
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-border bg-card p-4 lg:px-6">
          <div><h2 id="report-details-title" className="text-lg font-semibold tracking-tight">完整诊断详情</h2><p className="mt-1 text-xs text-muted-foreground">搜索结果、技术指标、GEO 信号与抓取文件</p></div>
          <button ref={closeButtonRef} type="button" className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-surface-soft hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={onClose} aria-label="关闭完整诊断详情"><X className="size-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-6">
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
      <section className="app-card p-5 lg:p-6">
        <div className="flex items-center justify-between">
          <div><h2 className="text-lg font-semibold tracking-tight">搜索结果预览</h2><p className="mt-1 text-sm text-muted-foreground">根据当前 Title、Canonical 和 Description 模拟展示</p></div>
          <span className="status-pill status-passed">SERP</span>
        </div>
        <div className="mt-5 rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Globe2 className="size-3.5" />{report.finalUrl}</div>
          <div className="mt-2 text-xl font-medium leading-7 text-primary">{metadata.title || '页面标题未设置'}</div>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{metadata.description || '页面描述未设置，搜索引擎可能自动抽取正文内容。'}</p>
        </div>
        <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
          <DetailItem label="Title 长度" value={`${metadata.titleLength} 个字符`} />
          <DetailItem label="Description 长度" value={`${metadata.descriptionLength} 个字符`} />
          <DetailItem label="Canonical" value={metadata.canonical} />
          <DetailItem label="页面语言" value={metadata.lang} />
          <DetailItem label="Robots" value={`${metadata.metaRobots || '默认允许'} · ${metadata.xRobotsTag || '无 X-Robots-Tag'}`} />
          <DetailItem label="Viewport" value={metadata.viewport} />
        </dl>
      </section>

      <section className="app-card p-5 lg:p-6">
        <h2 className="text-lg font-semibold tracking-tight">关键指标</h2>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {metrics.map(({ label, value, unit, icon: Icon }) => (
            <div key={label} className="rounded-xl border border-border bg-surface-soft p-4">
              <div className="flex items-center justify-between text-muted-foreground"><span className="text-xs">{label}</span><Icon className="size-4" /></div>
              <div className="metric-value mt-3">{value}</div><div className="mt-1 text-xs text-muted-foreground">{unit}</div>
            </div>
          ))}
        </div>
        <dl className="mt-4">
          <DetailItem label="内链 / 外链" value={`${metadata.internalLinkCount} / ${metadata.externalLinkCount}`} />
          <DetailItem label="H1" value={metadata.h1.join('；') || '未设置'} />
          <DetailItem label="结构化数据" value={`${metadata.structuredDataCount} 个有效块${metadata.schemaTypes.length ? ` · ${metadata.schemaTypes.join(', ')}` : ''}`} />
          <DetailItem label="服务器" value={metadata.server || '未公开'} />
        </dl>
      </section>

      <section className="app-card p-5 lg:p-6 xl:col-span-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-lg font-semibold tracking-tight">GEO / AI 搜索信号</h2><p className="mt-1 text-sm text-muted-foreground">用于评估生成式搜索的内容可理解性与可引用性，不代表实际排名或引用结果</p></div>
          <span className="status-pill w-fit bg-accent-soft text-accent"><Sparkles className="mr-1 size-3.5" />9 项检查依据</span>
        </div>
        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <dl className="grid gap-x-8 sm:grid-cols-2">
            <DetailItem label="作者 / 责任主体" value={metadata.author || '未检测到'} />
            <DetailItem label="内容时效" value={metadata.modifiedTime || metadata.publishedTime || '未检测到'} />
            <DetailItem label="问题式标题" value={`${metadata.questionHeadingCount ?? 0} 个`} />
            <DetailItem label="直接答案段落" value={metadata.answerParagraphWords ? `${metadata.answerParagraphWords} 字/词 · 第 ${(metadata.answerParagraphIndex ?? 0) + 1} 段` : '未检测到'} />
            <DetailItem label="列表 / 表格" value={`${metadata.listCount ?? 0} / ${metadata.tableCount ?? 0}`} />
            <DetailItem label="引用来源" value={`${metadata.externalLinkCount} 个正文外链`} />
          </dl>
          <div className="rounded-xl border border-border bg-surface-soft p-4">
            <div className="flex items-center gap-2 text-sm font-medium"><Bot className="size-4 text-primary" />AI 爬虫许可</div>
            {report.robots.aiBots?.length ? (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-muted-foreground"><tr><th className="py-2 pr-3 font-medium">爬虫</th><th className="py-2 pr-3 font-medium">用途</th><th className="py-2 font-medium">robots.txt</th></tr></thead>
                  <tbody>
                    {report.robots.aiBots.map((bot) => (
                      <tr key={bot.token} className="border-t border-border">
                        <td className="py-2 pr-3"><div className="font-medium">{bot.token}</div><div className="text-muted-foreground">{bot.label}</div></td>
                        <td className="py-2 pr-3 text-muted-foreground">{botPurposeLabels[bot.purpose]}</td>
                        <td className="py-2"><span className={bot.allows ? 'text-success' : 'text-danger'}>{bot.allows ? '允许' : '禁止'}</span>{bot.matchedRule && <div className="mt-1 max-w-52 break-all text-muted-foreground">{bot.matchedRule}</div>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="mt-3 text-xs leading-6 text-muted-foreground">未读取到 robots.txt，或旧版报告不包含 AI 爬虫检测结果。</p>}
          </div>
        </div>
      </section>

      <section className="app-card p-5 lg:p-6 xl:col-span-2">
        <h2 className="text-lg font-semibold tracking-tight">抓取与收录文件</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-border p-4">
            <div className="flex items-center gap-2 font-medium"><Server className="size-4 text-primary" />robots.txt</div>
            <dl className="mt-2">
              <DetailItem label="地址" value={report.robots.url} />
              <DetailItem label="状态" value={report.robots.exists ? `HTTP ${report.robots.status}` : '未找到'} />
              <DetailItem label="当前页面抓取许可" value={report.robots.allowsPage ? '允许' : '禁止'} />
              <DetailItem label="匹配规则" value={report.robots.matchedRule ?? '无限制'} />
              <DetailItem label="声明的 Sitemap" value={report.robots.sitemapUrls.join('\n')} />
            </dl>
          </div>
          <div className="rounded-xl border border-border p-4">
            <div className="flex items-center gap-2 font-medium"><Link2 className="size-4 text-accent" />XML Sitemap</div>
            <dl className="mt-2">
              <DetailItem label="地址" value={report.sitemap.url} />
              <DetailItem label="状态" value={report.sitemap.exists ? `HTTP ${report.sitemap.status}` : '未找到'} />
              <DetailItem label="类型" value={report.sitemap.isIndex ? 'Sitemap Index' : 'URL Set'} />
              <DetailItem label="URL 数量" value={String(report.sitemap.urlCount)} />
              <DetailItem label="示例地址" value={report.sitemap.sampleUrls.join('\n')} />
            </dl>
          </div>
          <div className="rounded-xl border border-border p-4">
            <div className="flex items-center gap-2 font-medium"><Sparkles className="size-4 text-accent" />llms.txt</div>
            <dl className="mt-2">
              <DetailItem label="地址" value={report.llmsTxt?.url || '未检测'} />
              <DetailItem label="状态" value={report.llmsTxt?.exists ? `HTTP ${report.llmsTxt.status} · 存在` : report.llmsTxt?.status ? `HTTP ${report.llmsTxt.status}` : '未找到'} />
              <DetailItem label="内容链接" value={report.llmsTxt?.hasLinks ? '已包含' : '未检测到'} />
              <DetailItem label="说明" value={report.llmsTxt?.error || '可选增强项，不替代可抓取页面与结构化内容'} />
            </dl>
          </div>
        </div>
        {metadata.redirectChain.length > 0 && (
          <div className="mt-4 rounded-xl border border-border bg-surface-soft p-4">
            <div className="text-sm font-medium">重定向链路</div>
            <ol className="mt-3 space-y-2">
              {metadata.redirectChain.map((hop, index) => (
                <li key={`${hop.from}-${index}`} className="grid gap-1 text-xs sm:grid-cols-[70px_minmax(0,1fr)]">
                  <span className="font-medium text-warning">HTTP {hop.status}</span>
                  <span className="break-all text-muted-foreground">{hop.from} → {hop.to}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
        {metadata.headings.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center gap-2 text-sm font-medium"><Braces className="size-4 text-info" />标题结构</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {metadata.headings.slice(0, 20).map((heading, index) => <span key={`${heading.level}-${index}`} className="max-w-full truncate rounded-md bg-surface-soft px-2.5 py-1.5 text-xs" title={heading.text}>H{heading.level} · {heading.text}</span>)}
            </div>
          </div>
        )}
      </section>
    </div>
        </div>
      </div>
    </div>
  )
}
