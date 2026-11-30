import { Fragment, useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Search } from 'lucide-react'
import type { IssueCategory, IssueSeverity, SeoIssue } from '../../shared/types'
import { categoryLabels } from '@/lib/format'
import { StatusBadge } from './StatusBadge'

type SeverityFilter = 'all' | IssueSeverity

const filters: Array<{ id: SeverityFilter; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'critical', label: '严重' },
  { id: 'warning', label: '警告' },
  { id: 'passed', label: '通过' },
  { id: 'info', label: '提示' },
]

export function IssueList({ issues }: { issues: SeoIssue[] }) {
  const [severity, setSeverity] = useState<SeverityFilter>('all')
  const [category, setCategory] = useState<'all' | IssueCategory>('all')
  const [query, setQuery] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return issues.filter((issue) => {
      if (severity !== 'all' && issue.severity !== severity) return false
      if (category !== 'all' && issue.category !== category) return false
      if (!keyword) return true
      return `${issue.title} ${issue.description} ${issue.recommendation} ${issue.impact} ${categoryLabels[issue.category]}`.toLowerCase().includes(keyword)
    })
  }, [issues, severity, category, query])

  return (
    <section className="app-card flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0 p-4 lg:p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">检查明细</h2>
            <p className="mt-1 text-sm text-muted-foreground">共 {issues.length} 项检查，当前显示 {filtered.length} 项</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
              <input className="field-input pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索检查项或建议" aria-label="搜索检查项或建议" />
            </div>
            <select className="field-input sm:w-40" value={category} onChange={(event) => setCategory(event.target.value as 'all' | IssueCategory)} aria-label="按类别筛选">
              <option value="all">全部类别</option>
              {Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>

        <div className="mt-4 flex gap-1 overflow-x-auto rounded-lg bg-surface-soft p-1">
          {filters.map((filter) => (
            <button key={filter.id} type="button" onClick={() => setSeverity(filter.id)} className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium transition ${severity === filter.id ? 'bg-surface text-foreground shadow-card' : 'text-muted-foreground hover:text-foreground'}`}>
              {filter.label}<span className="ml-1.5 text-xs text-muted-foreground">{filter.id === 'all' ? issues.length : issues.filter((issue) => issue.severity === filter.id).length}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[32rem] min-h-0 flex-1 overflow-auto border-t border-border xl:max-h-none">
        <table className="w-full min-w-[840px] border-collapse text-left text-sm" aria-label="SEO 与 GEO 检查明细">
          <thead className="sticky top-0 z-10 bg-surface-soft text-xs text-muted-foreground shadow-card">
            <tr>
              <th className="w-24 px-4 py-3 font-medium">状态</th>
              <th className="w-32 px-4 py-3 font-medium">类别</th>
              <th className="min-w-48 px-4 py-3 font-medium">检查项</th>
              <th className="w-48 px-4 py-3 font-medium">当前结果</th>
              <th className="min-w-64 px-4 py-3 font-medium">优化建议</th>
              <th className="w-20 px-4 py-3 text-right font-medium">详情</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((issue) => {
              const expanded = expandedId === issue.id
              const detailsId = `issue-${issue.id}-details`
              return (
                <Fragment key={issue.id}>
                  <tr className="transition hover:bg-surface-soft/60">
                    <td className="px-4 py-3"><StatusBadge severity={issue.severity} /></td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">{categoryLabels[issue.category]}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{issue.title}</td>
                    <td className="px-4 py-3"><div className="max-w-44 truncate text-muted-foreground" title={issue.value}>{issue.value || '—'}</div></td>
                    <td className="px-4 py-3"><div className="line-clamp-1 text-muted-foreground" title={issue.recommendation}>{issue.recommendation}</div></td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" className="inline-grid size-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setExpandedId(expanded ? null : issue.id)} aria-expanded={expanded} aria-controls={expanded ? detailsId : undefined} aria-label={`${expanded ? '收起' : '展开'} ${issue.title} 详情`}>
                        {expanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                      </button>
                    </td>
                  </tr>
                  {expanded && (
                    <tr id={detailsId} className="bg-surface-soft/60">
                      <td colSpan={6} className="px-4 py-4">
                        <div className="grid gap-4 lg:grid-cols-3">
                          <div><div className="text-xs font-medium text-muted-foreground">检查说明</div><p className="mt-1.5 text-sm leading-6">{issue.description}</p></div>
                          <div><div className="text-xs font-medium text-muted-foreground">优化建议</div><p className="mt-1.5 text-sm leading-6">{issue.recommendation}</p></div>
                          <div><div className="text-xs font-medium text-muted-foreground">影响说明</div><p className="mt-1.5 text-sm leading-6">{issue.impact}</p></div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">没有符合当前筛选条件的检查项。</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
