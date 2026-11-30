import { describe, expect, it } from 'vitest'
import { evaluateSeo } from './rules.js'
import { sampleReport } from '../src/test/fixtures.js'

function evaluate() {
  const report = sampleReport()
  return evaluateSeo(report.metadata, report.robots, report.sitemap, report.llmsTxt)
}

describe('SEO 检查与评分', () => {
  it('为完整页面生成 25 项检查和高分', () => {
    const result = evaluate()
    expect(result.issues).toHaveLength(34)
    expect(result.issues.filter((issue) => issue.category !== 'geo')).toHaveLength(25)
    expect(result.issues.filter((issue) => issue.category === 'geo')).toHaveLength(9)
    expect(result.score).toBeGreaterThanOrEqual(90)
    expect(result.grade).toBe('A')
    expect(result.summary.critical).toBe(0)
  })

  it('缺少标题时产生严重问题并扣分', () => {
    const report = sampleReport()
    report.metadata.title = ''
    report.metadata.titleLength = 0
    const result = evaluateSeo(report.metadata, report.robots, report.sitemap)
    expect(result.issues.find((issue) => issue.id === 'title')?.severity).toBe('critical')
    expect(result.score).toBeLessThan(90)
  })

  it('识别 meta robots 和 X-Robots-Tag 的 noindex', () => {
    const report = sampleReport()
    report.metadata.xRobotsTag = 'googlebot: noindex'
    const result = evaluateSeo(report.metadata, report.robots, report.sitemap)
    expect(result.issues.find((issue) => issue.id === 'indexability')?.severity).toBe('critical')
  })

  it('robots 禁止抓取时标记严重问题', () => {
    const report = sampleReport()
    report.robots.allowsPage = false
    report.robots.matchedRule = 'Disallow: /'
    const result = evaluateSeo(report.metadata, report.robots, report.sitemap)
    expect(result.issues.find((issue) => issue.id === 'robots-access')?.severity).toBe('critical')
  })

  it('canonical 指向其他页面时给出警告', () => {
    const report = sampleReport()
    report.metadata.canonical = 'https://example.com/other'
    const result = evaluateSeo(report.metadata, report.robots, report.sitemap)
    expect(result.issues.find((issue) => issue.id === 'canonical')?.severity).toBe('warning')
  })

  it('无效 JSON-LD 会产生结构化数据警告', () => {
    const report = sampleReport()
    report.metadata.structuredDataInvalidCount = 1
    const result = evaluateSeo(report.metadata, report.robots, report.sitemap)
    expect(result.issues.find((issue) => issue.id === 'structured-data')?.severity).toBe('warning')
  })
})

describe('GEO 检查与独立评分', () => {
  it('GEO 问题不改变原 SEO 评分', () => {
    const report = sampleReport()
    const before = evaluateSeo(report.metadata, report.robots, report.sitemap, report.llmsTxt)
    report.metadata.author = ''
    report.metadata.answerParagraphWords = 0
    report.metadata.answerParagraphIndex = -1
    const after = evaluateSeo(report.metadata, report.robots, report.sitemap)
    expect(after.score).toBe(before.score)
    expect(after.geoScore).toBeLessThan(before.geoScore ?? 0)
    expect(after.geoSummary.warning).toBeGreaterThan(before.geoSummary?.warning ?? 0)
  })

  it('搜索用途 AI 爬虫被屏蔽时标记严重问题', () => {
    const report = sampleReport()
    report.robots.aiBots = [
      { token: 'OAI-SearchBot', label: 'OpenAI 搜索', purpose: 'search', allows: false, matchedRule: 'Disallow: /' },
      { token: 'GPTBot', label: 'OpenAI 训练', purpose: 'training', allows: false, matchedRule: 'Disallow: /' },
    ]
    const result = evaluateSeo(report.metadata, report.robots, report.sitemap, report.llmsTxt)
    expect(result.issues.find((issue) => issue.id === 'geo-ai-crawl')?.severity).toBe('critical')
  })

  it('仅屏蔽训练爬虫不按搜索可访问性重罚', () => {
    const report = sampleReport()
    report.robots.aiBots = [
      { token: 'GPTBot', label: 'OpenAI 训练', purpose: 'training', allows: false, matchedRule: 'Disallow: /' },
    ]
    const result = evaluateSeo(report.metadata, report.robots, report.sitemap, report.llmsTxt)
    expect(result.issues.find((issue) => issue.id === 'geo-ai-crawl')?.severity).toBe('passed')
  })

  it('llms.txt 缺失仅为提示，不影响 SEO 分数', () => {
    const report = sampleReport()
    const before = evaluateSeo(report.metadata, report.robots, report.sitemap, report.llmsTxt)
    const result = evaluateSeo(report.metadata, report.robots, report.sitemap)
    expect(result.issues.find((issue) => issue.id === 'geo-llms-txt')?.severity).toBe('info')
    expect(result.score).toBe(before.score)
  })
})
