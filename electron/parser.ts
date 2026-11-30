import { load } from 'cheerio'
import type { HeadingInfo, PageMetadata, RedirectHop } from '../shared/types.js'

interface ParseContext {
  requestedUrl: string
  finalUrl: string
  statusCode: number
  statusText: string
  redirectChain: RedirectHop[]
  responseTimeMs: number
  bodyBytes: number
  headers: Record<string, string>
}

function decodeHtml(body: Buffer, contentType: string): string {
  const match = contentType.match(/charset\s*=\s*["']?([^;"'\s]+)/i)
  try {
    return new TextDecoder(match?.[1] ?? 'utf-8').decode(body)
  } catch {
    return new TextDecoder('utf-8').decode(body)
  }
}

function countWords(text: string): number {
  const hanCount = (text.match(/[\u3400-\u9fff]/g) ?? []).length
  const latinText = text.replace(/[\u3400-\u9fff]/g, ' ')
  const latinCount = (latinText.match(/[a-z\d]+(?:['’-][a-z\d]+)*/gi) ?? []).length
  return hanCount + latinCount
}

function collectSchemaTypes(value: unknown, result: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) collectSchemaTypes(item, result)
    return
  }
  if (typeof value !== 'object' || value === null) return
  const record = value as Record<string, unknown>
  if (typeof record['@type'] === 'string') result.add(record['@type'])
  if (Array.isArray(record['@type'])) {
    for (const type of record['@type']) {
      if (typeof type === 'string') result.add(type)
    }
  }
  for (const nested of Object.values(record)) collectSchemaTypes(nested, result)
}

interface SchemaSignals {
  author: string
  publishedTime: string
  modifiedTime: string
}

function collectSchemaSignals(value: unknown, signals: SchemaSignals): void {
  if (Array.isArray(value)) {
    for (const item of value) collectSchemaSignals(item, signals)
    return
  }
  if (typeof value !== 'object' || value === null) return
  const record = value as Record<string, unknown>
  const author = record.author
  if (!signals.author && typeof author === 'string') signals.author = author.trim()
  if (!signals.author && typeof author === 'object' && author !== null && !Array.isArray(author)) {
    const name = (author as Record<string, unknown>).name
    if (typeof name === 'string') signals.author = name.trim()
  }
  if (!signals.publishedTime && typeof record.datePublished === 'string') signals.publishedTime = record.datePublished.trim()
  if (!signals.modifiedTime && typeof record.dateModified === 'string') signals.modifiedTime = record.dateModified.trim()
  for (const nested of Object.values(record)) collectSchemaSignals(nested, signals)
}

export function parsePage(body: Buffer, context: ParseContext): PageMetadata {
  const contentType = context.headers['content-type'] ?? ''
  const $ = load(decodeHtml(body, contentType))
  const schemaTypes = new Set<string>()
  const schemaSignals: SchemaSignals = { author: '', publishedTime: '', modifiedTime: '' }
  let structuredDataCount = 0
  let structuredDataInvalidCount = 0

  $('script[type="application/ld+json"]').each((_index, element) => {
    const source = $(element).text().trim()
    if (!source) return
    try {
      const parsed: unknown = JSON.parse(source)
      collectSchemaTypes(parsed, schemaTypes)
      collectSchemaSignals(parsed, schemaSignals)
      structuredDataCount += 1
    } catch {
      structuredDataInvalidCount += 1
      return
    }
  })

  const title = $('title').first().text().trim()
  const description = $('meta[name="description"]').attr('content')?.trim() ?? ''
  const canonical = $('link[rel="canonical"]').attr('href')?.trim() ?? ''
  const lang = $('html').attr('lang')?.trim() ?? ''
  const metaRobots = $('meta[name="robots"]').attr('content')?.trim().toLowerCase() ?? ''
  const xRobotsTag = (context.headers['x-robots-tag'] ?? '').toLowerCase()
  const viewport = $('meta[name="viewport"]').attr('content')?.trim() ?? ''
  const h1 = $('h1').map((_index, element) => $(element).text().trim()).get()
  const headings: HeadingInfo[] = []
  $('h1, h2, h3, h4, h5, h6').each((_index, element) => {
    const tag = element.tagName.toLowerCase()
    headings.push({ level: Number(tag.slice(1)), text: $(element).text().trim() })
  })

  const openGraph: Record<string, string> = {}
  $('meta[property^="og:"]').each((_index, element) => {
    const property = $(element).attr('property')?.trim()
    const content = $(element).attr('content')?.trim()
    if (property && content) openGraph[property] = content
  })
  const twitterCard = $('meta[name="twitter:card"]').attr('content')?.trim() ?? ''

  $('script, style, noscript, svg, template').remove()
  const visibleText = $('body').text().replace(/\s+/g, ' ').trim()
  const author = $('meta[name="author"]').attr('content')?.trim()
    || $('[rel="author"]').first().text().trim()
    || schemaSignals.author
  const publishedTime = $('meta[property="article:published_time"]').attr('content')?.trim()
    || $('time[itemprop="datePublished"]').first().attr('datetime')?.trim()
    || $('time[datetime]').first().attr('datetime')?.trim()
    || schemaSignals.publishedTime
  const modifiedTime = $('meta[property="article:modified_time"]').attr('content')?.trim()
    || $('time[itemprop="dateModified"]').first().attr('datetime')?.trim()
    || schemaSignals.modifiedTime
  const questionHeadingCount = headings.filter((heading) => heading.level >= 2 && /[?？]$|^(?:什么|为什么|如何|怎么|怎样|是否|能否|哪些|哪个|多少)|^(?:when|what|why|how|can|does|is|are)\b/i.test(heading.text)).length
  let answerParagraphWords = 0
  let answerParagraphIndex = -1
  $('article p, main p, body p').each((index, element) => {
    if (answerParagraphIndex >= 0) return
    const words = countWords($(element).text())
    if (words < 30) return
    answerParagraphWords = words
    answerParagraphIndex = index
  })

  let internalLinkCount = 0
  let externalLinkCount = 0
  $('a[href]').each((_index, element) => {
    const href = $(element).attr('href')?.trim()
    if (!href || href.startsWith('#') || /^(javascript|mailto|tel|data):/i.test(href)) return
    try {
      const target = new URL(href, context.finalUrl)
      if (target.hostname === new URL(context.finalUrl).hostname) internalLinkCount += 1
      else externalLinkCount += 1
    } catch {
      return
    }
  })

  return {
    requestedUrl: context.requestedUrl,
    finalUrl: context.finalUrl,
    statusCode: context.statusCode,
    statusText: context.statusText,
    redirectChain: context.redirectChain,
    title,
    titleLength: Array.from(title).length,
    description,
    descriptionLength: Array.from(description).length,
    canonical,
    lang,
    metaRobots,
    xRobotsTag,
    viewport,
    h1,
    headings,
    wordCount: countWords(visibleText),
    imageCount: $('img').length,
    imagesMissingAlt: $('img').filter((_index, element) => !$(element).attr('alt')?.trim()).length,
    openGraph,
    twitterCard,
    structuredDataCount,
    structuredDataInvalidCount,
    schemaTypes: [...schemaTypes],
    internalLinkCount,
    externalLinkCount,
    author,
    publishedTime,
    modifiedTime,
    questionHeadingCount,
    answerParagraphWords,
    answerParagraphIndex,
    listCount: $('ol, ul').length,
    tableCount: $('table').length,
    htmlBytes: context.bodyBytes,
    responseTimeMs: context.responseTimeMs,
    contentType,
    server: context.headers.server ?? '',
  }
}
