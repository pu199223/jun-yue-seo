import { useCallback, useRef, useState } from 'react'
import { Download, FileCode2, FileJson, FileText, Globe2, Sparkles, Timer } from 'lucide-react'
import type { SeoReport } from '../../shared/types'
import { formatDate } from '@/lib/format'
import { Button } from './ui/button'
import { ScoreRing } from './ScoreRing'
import { IssueList } from './IssueList'
import { ReportDetails } from './ReportDetails'

interface ReportViewProps {
  report: SeoReport
  exporting: boolean
  onExport: (format: 'json' | 'html') => void
}

export function ReportView({ report, exporting, onExport }: ReportViewProps) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  const detailsButtonRef = useRef<HTMLButtonElement>(null)
  const closeDetails = useCallback(() => {
    setDetailsOpen(false)
    window.requestAnimationFrame(() => detailsButtonRef.current?.focus())
  }, [])
  const hasGeo = typeof report.geoScore === 'number' && typeof report.geoGrade === 'string' && report.geoSummary
  const summaryCards = [
    { label: '严重问题', value: report.summary.critical, className: 'status-critical', note: '优先修复' },
    { label: '优化警告', value: report.summary.warning, className: 'status-warning', note: '建议改进' },
    { label: '检查通过', value: report.summary.passed, className: 'status-passed', note: '保持现状' },
    { label: '参考提示', value: report.summary.info, className: 'status-info', note: '增强机会' },
  ]

  return (
    <div className="animate-fade-up space-y-4 xl:flex xl:h-[calc(100vh-8rem)] xl:min-h-[560px] xl:flex-col xl:gap-4 xl:space-y-0">
      <section className="app-card shrink-0 overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-primary via-accent to-primary" />
        <div className="p-4 lg:p-5">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-5">
              <ScoreRing score={report.score} grade={report.grade} compact />
              <div className="min-w-52 flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="status-pill bg-primary-soft text-primary">扫描完成</span><span className="text-xs text-muted-foreground">{formatDate(report.scannedAt)}</span></div>
                <h2 className="mt-2 text-lg font-semibold tracking-tight">{hasGeo ? 'SEO + GEO 健康报告' : '页面 SEO 健康报告'}</h2>
                <div className="mt-1.5 flex items-center gap-2 text-sm text-muted-foreground"><Globe2 className="size-4 shrink-0" /><span className="break-all">{report.finalUrl}</span></div>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground"><Timer className="size-3.5" />{report.durationMs} ms · HTTP {report.metadata.statusCode} · {report.metadata.redirectChain.length} 次重定向</div>
              </div>
              {hasGeo && report.geoSummary && (
                <div className="flex items-center gap-4 xl:border-l xl:border-border xl:pl-5">
                  <ScoreRing score={report.geoScore as number} grade={report.geoGrade as string} label="GEO" compact />
                  <div className="max-w-64">
                    <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-accent" />生成式引擎优化就绪度</div>
                    <p className="mt-1.5 text-xs leading-5 text-muted-foreground">9 项 GEO 检查 · 启发式评估，不代表实际 AI 排名或引用率。</p>
                    <p className="mt-2 text-xs text-muted-foreground">{report.geoSummary.critical} 严重 · {report.geoSummary.warning} 警告 · {report.geoSummary.passed} 通过 · {report.geoSummary.info} 提示</p>
                  </div>
                </div>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2 xl:justify-end">
              <Button ref={detailsButtonRef} variant="outline" onClick={() => setDetailsOpen(true)}><FileText className="mr-2 size-4" />完整诊断详情</Button>
              <Button variant="outline" onClick={() => onExport('json')} disabled={exporting}><FileJson className="mr-2 size-4" />JSON</Button>
              <Button onClick={() => onExport('html')} disabled={exporting}><Download className="mr-2 size-4" />{exporting ? '正在导出' : 'HTML'}<FileCode2 className="ml-2 size-4 opacity-70" /></Button>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {summaryCards.map((card) => (
              <div key={card.label} className="flex items-center justify-between rounded-lg border border-border bg-surface-soft px-3 py-2.5">
                <div><div className="text-xs text-muted-foreground">{card.label}</div><div className="mt-0.5 text-xs text-muted-foreground">{card.note}</div></div>
                <div className="flex items-center gap-2"><span className={`size-2 rounded-full ${card.className}`} /><span className="text-xl font-semibold tracking-tight">{card.value}</span></div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <IssueList issues={report.issues} />
      <ReportDetails report={report} open={detailsOpen} onClose={closeDetails} />
    </div>
  )
}
