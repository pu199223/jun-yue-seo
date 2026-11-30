import { randomUUID } from 'node:crypto'
import { inspectCrawlFiles } from './crawl-files.js'
import { fetchResource, normalizeUrl } from './network.js'
import { parsePage } from './parser.js'
import { evaluateSeo } from './rules.js'
import type { RedirectHop, SeoReport } from '../shared/types.js'

const redirectStatuses = new Set([301, 302, 303, 307, 308])

async function fetchPage(input: string) {
  const requestedUrl = normalizeUrl(input)
  let currentUrl = requestedUrl
  const redirectChain: RedirectHop[] = []

  for (let redirectCount = 0; redirectCount <= 5; redirectCount += 1) {
    const response = await fetchResource(currentUrl, { timeoutMs: 20_000 })
    if (!redirectStatuses.has(response.status)) {
      return { requestedUrl, finalUrl: currentUrl, redirectChain, response }
    }

    const location = response.headers.location
    if (!location) {
      return { requestedUrl, finalUrl: currentUrl, redirectChain, response }
    }
    if (redirectCount === 5) throw new Error('重定向次数超过 5 次，已停止扫描')

    const target = normalizeUrl(new URL(location, currentUrl).toString())
    redirectChain.push({ from: currentUrl.toString(), status: response.status, to: target.toString() })
    currentUrl = target
  }

  throw new Error('页面抓取失败')
}

export async function scanUrl(input: string): Promise<SeoReport> {
  const startedAt = performance.now()
  const page = await fetchPage(input)
  if (!/text\/html|application\/xhtml\+xml/i.test(page.response.headers['content-type'] ?? '')) {
    throw new Error(`目标返回的不是 HTML 页面（HTTP ${page.response.status}，${page.response.headers['content-type'] || '未知类型'}）`)
  }

  const metadata = parsePage(page.response.body, {
    requestedUrl: page.requestedUrl.toString(),
    finalUrl: page.finalUrl.toString(),
    statusCode: page.response.status,
    statusText: page.response.statusText,
    redirectChain: page.redirectChain,
    responseTimeMs: page.response.responseTimeMs,
    bodyBytes: page.response.body.length,
    headers: page.response.headers,
  })
  const crawlFiles = await inspectCrawlFiles(page.finalUrl.toString())
  const evaluation = evaluateSeo(metadata, crawlFiles.robots, crawlFiles.sitemap, crawlFiles.llmsTxt)

  return {
    id: randomUUID(),
    requestedUrl: page.requestedUrl.toString(),
    finalUrl: page.finalUrl.toString(),
    scannedAt: new Date().toISOString(),
    durationMs: Math.round(performance.now() - startedAt),
    score: evaluation.score,
    grade: evaluation.grade,
    summary: evaluation.summary,
    geoScore: evaluation.geoScore,
    geoGrade: evaluation.geoGrade,
    geoSummary: evaluation.geoSummary,
    metadata,
    issues: evaluation.issues,
    robots: crawlFiles.robots,
    sitemap: crawlFiles.sitemap,
    llmsTxt: crawlFiles.llmsTxt,
  }
}
