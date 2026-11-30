import { load } from 'cheerio'
import { fetchResource } from './network.js'
import type { AiBotAccess, LlmstxtResult, RobotsResult, SitemapResult } from '../shared/types.js'

interface RobotsGroup {
  agents: string[]
  rules: Array<{ type: 'allow' | 'disallow'; pattern: string }>
}

function parseRobotsGroups(text: string): RobotsGroup[] {
  const groups: RobotsGroup[] = []
  let current: RobotsGroup | null = null

  const flush = () => {
    if (current?.agents.length) groups.push(current)
    current = null
  }

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim()
    if (!line) continue
    const separator = line.indexOf(':')
    if (separator < 0) continue
    const field = line.slice(0, separator).trim().toLowerCase()
    const value = line.slice(separator + 1).trim()

    if (field === 'user-agent') {
      if (current && current.rules.length > 0) flush()
      current ??= { agents: [], rules: [] }
      current.agents.push(value.toLowerCase())
    } else if (field === 'allow' || field === 'disallow') {
      if (!current) continue
      current.rules.push({ type: field, pattern: value })
    }
  }
  flush()
  return groups
}

function patternMatches(pattern: string, path: string): boolean {
  if (!pattern) return false
  const normalized = pattern.startsWith('/') ? pattern : `/${pattern}`
  const anchored = normalized.endsWith('$')
  const source = normalized.replace(/[$]/g, '').replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
  return new RegExp(`^${source}${anchored ? '$' : ''}`).test(path)
}

export function checkRobotsAccess(text: string, pageUrl: string, userAgent = 'JunYueSEO'): { allows: boolean; matchedRule: string | null; sitemaps: string[] } {
  const groups = parseRobotsGroups(text)
  const path = `${new URL(pageUrl).pathname}${new URL(pageUrl).search}`
  const normalizedAgent = userAgent.toLowerCase()
  const agentGroup = groups.find((group) => group.agents.includes(normalizedAgent))
    ?? groups.find((group) => group.agents.includes('*'))
  const rules = agentGroup?.rules ?? []
  let winner: { type: 'allow' | 'disallow'; pattern: string; length: number } | null = null

  for (const rule of rules) {
    if (!patternMatches(rule.pattern, path)) continue
    const length = rule.pattern.replace(/\*/g, '').length
    if (!winner || length > winner.length || (length === winner.length && rule.type === 'allow')) {
      winner = { ...rule, length }
    }
  }

  const sitemaps: string[] = []
  for (const rawLine of text.split(/\r?\n/)) {
    const match = rawLine.match(/^\s*sitemap\s*:\s*(\S+)/i)
    if (match?.[1]) sitemaps.push(match[1])
  }

  return {
    allows: winner?.type !== 'disallow',
    matchedRule: winner ? `${winner.type === 'allow' ? 'Allow' : 'Disallow'}: ${winner.pattern}` : null,
    sitemaps,
  }
}

function readSitemapUrls(xml: string): { isIndex: boolean; urls: string[] } {
  const $ = load(xml, { xmlMode: true })
  const root = $('root').first().children().first().prop('tagName')?.toLowerCase()
  const isIndex = root === 'sitemapindex'
  const urls = $(isIndex ? 'sitemap > loc' : 'url > loc')
    .map((_index, element) => $(element).text().trim())
    .get()
    .filter((url) => /^https?:\/\//i.test(url))
  return { isIndex, urls }
}

async function inspectSitemap(url: URL, depth = 0): Promise<SitemapResult> {
  const result: SitemapResult = {
    url: url.toString(),
    status: null,
    exists: false,
    isIndex: false,
    urlCount: 0,
    sampleUrls: [],
  }

  try {
    const response = await fetchResource(url, {
      timeoutMs: 10_000,
      maxBytes: 1024 * 1024,
      accept: 'application/xml,text/xml,text/plain;q=0.9,*/*;q=0.5',
    })
    result.status = response.status
    if (response.status !== 200) {
      result.error = `Sitemap 返回 HTTP ${response.status}`
      return result
    }
    result.exists = true
    const parsed = readSitemapUrls(response.body.toString('utf8'))
    result.isIndex = parsed.isIndex

    if (!parsed.isIndex || depth >= 1) {
      result.urlCount = parsed.urls.length
      result.sampleUrls = parsed.urls.slice(0, 10)
      return result
    }

    const childUrls = parsed.urls
      .filter((entry) => {
        try {
          return new URL(entry).origin === url.origin
        } catch {
          return false
        }
      })
      .slice(0, 5)
      .map((entry) => inspectSitemap(new URL(entry), depth + 1))
    const children = await Promise.all(childUrls)
    const urls = children.flatMap((child) => child.sampleUrls)
    result.urlCount = children.reduce((total, child) => total + child.urlCount, 0)
    result.sampleUrls = urls.slice(0, 10)
    const errors = children.map((child) => child.error).filter((error): error is string => Boolean(error))
    if (errors.length > 0) result.error = `部分子 Sitemap 读取失败：${errors[0]}`
  } catch (error) {
    result.error = error instanceof Error ? error.message : 'Sitemap 读取失败'
  }
  return result
}

const aiBotDefinitions: Array<{ token: string; label: string; purpose: AiBotAccess['purpose'] }> = [
  { token: 'Googlebot', label: 'Google 搜索 / AI 概览', purpose: 'search' },
  { token: 'OAI-SearchBot', label: 'OpenAI 搜索', purpose: 'search' },
  { token: 'PerplexityBot', label: 'Perplexity', purpose: 'search' },
  { token: 'Claude-SearchBot', label: 'Claude 搜索', purpose: 'search' },
  { token: 'GPTBot', label: 'OpenAI 训练', purpose: 'training' },
  { token: 'ClaudeBot', label: 'Anthropic 训练', purpose: 'training' },
  { token: 'Google-Extended', label: 'Google Gemini 训练 / 接地', purpose: 'grounding' },
]

async function inspectLlmstxt(url: URL): Promise<LlmstxtResult> {
  const result: LlmstxtResult = { url: url.toString(), status: null, exists: false, hasLinks: false }
  try {
    const response = await fetchResource(url, {
      timeoutMs: 10_000,
      maxBytes: 1024 * 1024,
      accept: 'text/markdown,text/plain,*/*;q=0.5',
    })
    result.status = response.status
    if (response.status !== 200) return result
    result.exists = true
    result.hasLinks = /https?:\/\/\S+/i.test(response.body.toString('utf8'))
  } catch (error) {
    result.error = error instanceof Error ? error.message : 'llms.txt 读取失败'
  }
  return result
}

export async function inspectCrawlFiles(finalUrl: string): Promise<{ robots: RobotsResult; sitemap: SitemapResult; llmsTxt: LlmstxtResult }> {
  const page = new URL(finalUrl)
  const robotsUrl = new URL('/robots.txt', page.origin)
  const robots: RobotsResult = {
    url: robotsUrl.toString(),
    status: null,
    exists: false,
    allowsPage: true,
    matchedRule: null,
    sitemapUrls: [],
  }

  let robotsText = ''
  try {
    const response = await fetchResource(robotsUrl, {
      timeoutMs: 10_000,
      maxBytes: 1024 * 1024,
      accept: 'text/plain,*/*;q=0.5',
    })
    robots.status = response.status
    if (response.status === 200) {
      robots.exists = true
      robotsText = response.body.toString('utf8')
      const parsed = checkRobotsAccess(robotsText, finalUrl)
      robots.allowsPage = parsed.allows
      robots.matchedRule = parsed.matchedRule
      robots.sitemapUrls = parsed.sitemaps
      robots.aiBots = aiBotDefinitions.map((bot) => {
        const access = checkRobotsAccess(robotsText, finalUrl, bot.token)
        return { ...bot, allows: access.allows, matchedRule: access.matchedRule }
      })
    } else if (response.status !== 404) {
      robots.error = `robots.txt 返回 HTTP ${response.status}`
    }
  } catch (error) {
    robots.error = error instanceof Error ? error.message : 'robots.txt 读取失败'
  }

  const declaredSitemap = robots.sitemapUrls.find((entry) => {
    try {
      return new URL(entry).origin === page.origin
    } catch {
      return false
    }
  })
  const sitemap = await inspectSitemap(declaredSitemap ? new URL(declaredSitemap) : new URL('/sitemap.xml', page.origin))
  const llmsTxt = await inspectLlmstxt(new URL('/llms.txt', page.origin))
  return { robots, sitemap, llmsTxt }
}
