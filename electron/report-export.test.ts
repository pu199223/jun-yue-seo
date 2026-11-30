import { describe, expect, it, vi } from 'vitest'
import { reportToHtml } from './report-export.js'
import { sampleReport } from '../src/test/fixtures.js'

vi.mock('electron', () => ({
  dialog: { showSaveDialog: vi.fn() },
}))

describe('HTML 报告导出', () => {
  it('包含独立 GEO 评分、AI 爬虫和 llms.txt 明细', () => {
    const html = reportToHtml(sampleReport())
    expect(html).toContain('GEO / AI 搜索就绪度')
    expect(html).toContain('GEO 就绪度 / B 级')
    expect(html).toContain('OAI-SearchBot')
    expect(html).toContain('llms.txt（可选增强）')
  })

  it('转义页面动态文本，避免导出 HTML 注入', () => {
    const report = sampleReport()
    report.metadata.title = '<script>alert(1)</script>'
    const html = reportToHtml(report)
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
  })

  it('兼容没有 GEO 字段的旧报告', () => {
    const report = sampleReport()
    delete report.geoScore
    delete report.geoGrade
    delete report.geoSummary
    delete report.llmsTxt
    delete report.robots.aiBots
    const html = reportToHtml(report)
    expect(html).toContain('JunYue SEO 检测报告')
    expect(html).not.toContain('GEO / AI 搜索就绪度')
  })
})
