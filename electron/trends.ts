import { getSettings } from './settings.js'
import type { AppSettings, BaiduIndexSummary, GoogleTrendSeries, TrendPoint, TrendQueryRequest, TrendQueryResponse } from '../shared/types.js'

const dateRanges = new Set(['today 1-m', 'today 3-m', 'today 12-m', 'today 5-y'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asNumber(value: unknown): number | null {
  const number = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(number) ? number : null
}

function normalizeKeywords(keywords: string[]): string[] {
  const result = [...new Set(keywords.map((keyword) => keyword.trim()).filter(Boolean))]
  if (result.length === 0) throw new Error('请输入至少一个关键词')
  if (result.length > 5) throw new Error('每次最多对比 5 个关键词')
  if (result.some((keyword) => keyword.length > 100)) throw new Error('单个关键词不能超过 100 个字符')
  return result
}

async function fetchJson(url: URL): Promise<unknown> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(30_000),
    headers: { accept: 'application/json', 'user-agent': 'JunYueSEO/1.0' },
  })
  if (!response.ok) throw new Error(`数据源返回 HTTP ${response.status}`)
  return response.json()
}

async function queryGoogle(settings: AppSettings, request: TrendQueryRequest): Promise<GoogleTrendSeries[]> {
  if (!settings.serpApiKey) throw new Error('请先在“数据源设置”中配置 SerpApi 密钥')
  const keywords = normalizeKeywords(request.keywords)
  if (!dateRanges.has(request.dateRange)) throw new Error('不支持的关键词时间范围')
  if (!/^[A-Z]{0,2}$/.test(request.geo)) throw new Error('地域代码格式无效')

  const url = new URL('https://serpapi.com/search')
  url.searchParams.set('api_key', settings.serpApiKey)
  url.searchParams.set('engine', 'google_trends')
  url.searchParams.set('q', keywords.join(','))
  url.searchParams.set('data_type', 'TIMESERIES')
  url.searchParams.set('date', request.dateRange)
  url.searchParams.set('hl', 'zh-CN')
  if (request.geo) url.searchParams.set('geo', request.geo)

  const payload = await fetchJson(url)
  if (!isRecord(payload) || !isRecord(payload.interest_over_time) || !Array.isArray(payload.interest_over_time.timeline_data)) {
    throw new Error('Google Trends 返回结构无法识别，请检查配额或关键词')
  }

  const fetchedAt = new Date().toISOString()
  const series: GoogleTrendSeries[] = keywords.map((keyword, index) => ({
    provider: 'Google Trends',
    source: 'SerpApi',
    keyword,
    geo: request.geo || '全球',
    dateRange: request.dateRange,
    points: [],
    fetchedAt,
  }))

  for (const item of payload.interest_over_time.timeline_data) {
    if (!isRecord(item) || !Array.isArray(item.values)) continue
    const timestamp = asNumber(item.timestamp) ?? 0
    const date = typeof item.date === 'string' ? item.date : new Date(timestamp * 1000).toISOString().slice(0, 10)
    for (const rawValue of item.values) {
      if (!isRecord(rawValue)) continue
      const index = asNumber(rawValue.query_index) ?? 0
      const value = asNumber(rawValue.extracted_value) ?? asNumber(rawValue.value)
      if (value === null || !series[index]) continue
      const point: TrendPoint = { date, timestamp, value }
      series[index].points.push(point)
    }
  }

  if (series.every((item) => item.points.length === 0)) {
    throw new Error('没有获取到关键词热度数据，请尝试其他关键词或时间范围')
  }
  return series.filter((item) => item.points.length > 0)
}

interface BaiduMetric {
  avg?: unknown
  yoy?: unknown
  qoq?: unknown
}

function readMetric(value: unknown): BaiduMetric {
  return isRecord(value) ? value : {}
}

async function queryBaiduKeyword(settings: AppSettings, keyword: string): Promise<BaiduIndexSummary> {
  const url = new URL('https://cn.apihz.cn/api/wangzhan/bdzs.php')
  url.searchParams.set('id', settings.baiduId)
  url.searchParams.set('key', settings.baiduKey)
  url.searchParams.set('words', keyword)
  const payload = await fetchJson(url)
  if (!isRecord(payload) || asNumber(payload.code) !== 200) {
    const code = isRecord(payload) ? asNumber(payload.code) : null
    throw new Error(`百度指数数据源查询失败${code === null ? '' : `（代码 ${code}）`}`)
  }

  const all = readMetric(payload.all)
  const pc = readMetric(payload.pc)
  const mobile = readMetric(payload.wise)
  return {
    provider: '百度指数',
    source: 'APiHz 合规第三方',
    keyword,
    average: asNumber(all.avg) ?? 0,
    yearOverYear: asNumber(all.yoy),
    quarterOverQuarter: asNumber(all.qoq),
    pcAverage: asNumber(pc.avg) ?? 0,
    mobileAverage: asNumber(mobile.avg) ?? 0,
    fetchedAt: new Date().toISOString(),
  }
}

async function queryBaidu(settings: AppSettings, request: TrendQueryRequest): Promise<{ summaries: BaiduIndexSummary[]; errors: string[] }> {
  if (!settings.baiduId || !settings.baiduKey) throw new Error('请先在“数据源设置”中配置 APiHz 用户 ID 和通讯密钥')
  const keywords = normalizeKeywords(request.keywords)
  const summaries: BaiduIndexSummary[] = []
  const errors: string[] = []

  for (const keyword of keywords) {
    try {
      summaries.push(await queryBaiduKeyword(settings, keyword))
    } catch (error) {
      errors.push(`${keyword}：${error instanceof Error ? error.message : '查询失败'}`)
    }
  }
  return { summaries, errors }
}

export async function queryTrends(request: TrendQueryRequest): Promise<TrendQueryResponse> {
  const settings = await getSettings()
  if (request.provider === 'google') {
    try {
      const series = await queryGoogle(settings, request)
      return { provider: 'google', series, summaries: [], errors: [] }
    } catch (error) {
      return { provider: 'google', series: [], summaries: [], errors: [error instanceof Error ? error.message : 'Google Trends 查询失败'] }
    }
  }

  const result = await queryBaidu(settings, request)
  return { provider: 'baidu', series: [], summaries: result.summaries, errors: result.errors }
}
