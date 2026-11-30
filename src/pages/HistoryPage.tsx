import { useMemo, useState } from 'react'
import { ArrowRight, Clock3, FileSearch, History, Search, Trash2 } from 'lucide-react'
import type { SeoReport } from '../../shared/types'
import { clearReportHistory, getReportHistory, removeReport } from '@/lib/history'
import { formatDate } from '@/lib/format'
import { Button } from '@/components/ui/button'

interface HistoryPageProps {
  onOpen: (report: SeoReport) => void
  onNewScan: () => void
}

export function HistoryPage({ onOpen, onNewScan }: HistoryPageProps) {
  const [reports, setReports] = useState<SeoReport[]>(getReportHistory)
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return reports
    return reports.filter((report) => `${report.finalUrl} ${report.metadata.title}`.toLowerCase().includes(keyword))
  }, [reports, query])

  const handleRemove = (id: string) => {
    if (!window.confirm('确定删除这份本地历史报告吗？')) return
    setReports(removeReport(id))
  }

  const handleClear = () => {
    if (!window.confirm('确定清空全部本地历史报告吗？此操作无法撤销。')) return
    clearReportHistory()
    setReports([])
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><div className="mb-2 flex items-center gap-2 text-xs font-medium text-info"><span className="size-1.5 rounded-full bg-info" />LOCAL REPORT ARCHIVE</div><h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">历史报告</h1><p className="mt-2 text-sm text-muted-foreground">最近 20 份报告保存在本机浏览器存储中，不会上传到服务器。</p></div>
        <Button onClick={onNewScan}><FileSearch className="mr-2 size-4" />新建检测</Button>
      </div>

      {reports.length > 0 && (
        <div className="app-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" /><input className="field-input pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索网址或页面标题" aria-label="搜索历史报告" /></div>
          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground sm:justify-end"><span>{filtered.length} / {reports.length} 份</span><button type="button" className="flex items-center gap-1.5 text-danger hover:underline" onClick={handleClear}><Trash2 className="size-3.5" />清空历史</button></div>
        </div>
      )}

      {filtered.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((report) => (
            <article key={report.id} className="app-card group p-5 transition hover:-translate-y-0.5 hover:shadow-glow">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0"><div className="flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="size-3.5" />{formatDate(report.scannedAt)}</div><h2 className="mt-2 truncate font-semibold" title={report.metadata.title}>{report.metadata.title || report.finalUrl}</h2><p className="mt-1 truncate text-xs text-muted-foreground">{report.finalUrl}</p></div>
                <div className={`grid size-14 shrink-0 place-items-center rounded-xl ${report.score >= 80 ? 'bg-success/10 text-success' : report.score >= 65 ? 'bg-warning/10 text-warning' : 'bg-danger/10 text-danger'}`}><div className="text-center"><div className="text-xl font-semibold">{report.score}</div><div className="text-2xs">{report.grade} 级</div></div></div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-xs"><span className="status-pill status-critical">{report.summary.critical} 严重</span><span className="status-pill status-warning">{report.summary.warning} 警告</span><span className="status-pill status-passed">{report.summary.passed} 通过</span></div>
              <div className="mt-5 flex items-center justify-between border-t border-border pt-4"><button type="button" className="flex items-center gap-2 text-sm font-medium text-primary" onClick={() => onOpen(report)}>查看报告<ArrowRight className="size-4 transition group-hover:translate-x-1" /></button><button type="button" className="grid size-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-danger/10 hover:text-danger" onClick={() => handleRemove(report.id)} aria-label={`删除 ${report.finalUrl} 的报告`}><Trash2 className="size-4" /></button></div>
            </article>
          ))}
        </div>
      ) : (
        <section className="app-card grid min-h-80 place-items-center p-8 text-center"><div><div className="mx-auto grid size-14 place-items-center rounded-2xl bg-info/10 text-info"><History className="size-6" /></div><h2 className="mt-4 text-lg font-semibold">{reports.length === 0 ? '还没有历史报告' : '没有匹配的报告'}</h2><p className="mt-2 text-sm text-muted-foreground">{reports.length === 0 ? '完成一次页面检测后，报告会自动保存在这里。' : '请尝试其他网址或页面标题关键词。'}</p>{reports.length === 0 && <Button className="mt-5" onClick={onNewScan}>开始第一次检测</Button>}</div></section>
      )}
    </div>
  )
}
