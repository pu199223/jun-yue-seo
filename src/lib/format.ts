import type { IssueCategory, IssueSeverity } from '../../shared/types'

export const severityLabels: Record<IssueSeverity, string> = {
  critical: '严重',
  warning: '警告',
  info: '提示',
  passed: '通过',
}

export const categoryLabels: Record<IssueCategory, string> = {
  technical: '技术基础',
  content: '内容质量',
  social: '社交分享',
  crawlability: '抓取收录',
  performance: '性能体验',
  geo: 'GEO / AI 搜索',
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 }).format(value)
}

export function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`
  return `${(value / 1024 / 1024).toFixed(2)} MB`
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export function formatPercent(value: number | null): string {
  if (value === null) return '—'
  return `${value > 0 ? '+' : ''}${formatNumber(value)}%`
}
