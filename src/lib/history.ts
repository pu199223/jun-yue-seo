import type { SeoReport } from '../../shared/types'

const storageKey = 'junyue-seo-reports-v1'
const maxReports = 20

function isReport(value: unknown): value is SeoReport {
  if (typeof value !== 'object' || value === null) return false
  const report = value as Partial<SeoReport>
  return typeof report.id === 'string'
    && typeof report.finalUrl === 'string'
    && typeof report.scannedAt === 'string'
    && typeof report.score === 'number'
    && Array.isArray(report.issues)
}

export function getReportHistory(): SeoReport[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isReport).slice(0, maxReports) : []
  } catch {
    return []
  }
}

export function saveReport(report: SeoReport): SeoReport[] {
  const history = [report, ...getReportHistory().filter((item) => item.id !== report.id)].slice(0, maxReports)
  localStorage.setItem(storageKey, JSON.stringify(history))
  return history
}

export function removeReport(id: string): SeoReport[] {
  const history = getReportHistory().filter((report) => report.id !== id)
  localStorage.setItem(storageKey, JSON.stringify(history))
  return history
}

export function clearReportHistory(): void {
  localStorage.removeItem(storageKey)
}
