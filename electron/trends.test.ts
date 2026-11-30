import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getSettings } from './settings.js'
import { queryTrends } from './trends.js'

vi.mock('./settings.js', () => ({ getSettings: vi.fn() }))

const googlePayload = {
  interest_over_time: {
    timeline_data: [
      { date: '第 1 周', timestamp: '1795651200', values: [{ query: 'SEO', query_index: 0, extracted_value: 42 }, { query: '网站优化', query_index: 1, extracted_value: 28 }] },
      { date: '第 2 周', timestamp: '1796256000', values: [{ query: 'SEO', query_index: 0, extracted_value: 65 }, { query: '网站优化', query_index: 1, extracted_value: 34 }] },
    ],
  },
}

describe('关键词趋势适配器', () => {
  beforeEach(() => {
    vi.mocked(getSettings).mockResolvedValue({ serpApiKey: 'test-google-key', baiduId: '123', baiduKey: 'test-baidu-key' })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('将 SerpApi 时间序列转换为多个关键词系列', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => googlePayload })
    vi.stubGlobal('fetch', fetchMock)
    const result = await queryTrends({ provider: 'google', keywords: ['SEO', '网站优化'], geo: 'CN', dateRange: 'today 3-m' })
    expect(result.errors).toEqual([])
    expect(result.series).toHaveLength(2)
    expect(result.series[0].points.map((point) => point.value)).toEqual([42, 65])
    expect(result.series[1].keyword).toBe('网站优化')
    const requestUrl = new URL(String(fetchMock.mock.calls[0][0]))
    expect(requestUrl.searchParams.get('engine')).toBe('google_trends')
    expect(requestUrl.searchParams.get('q')).toBe('SEO,网站优化')
  })

  it('未配置 Google 密钥时返回明确错误且不请求网络', async () => {
    vi.mocked(getSettings).mockResolvedValue({ serpApiKey: '', baiduId: '', baiduKey: '' })
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const result = await queryTrends({ provider: 'google', keywords: ['SEO'], geo: '', dateRange: 'today 1-m' })
    expect(result.series).toEqual([])
    expect(result.errors[0]).toContain('SerpApi')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('解析 APiHz 百度指数摘要', async () => {
    const payload = { code: 200, words: 'SEO', all: { avg: 3704, yoy: -10, qoq: 13 }, pc: { avg: 191 }, wise: { avg: 3512 } }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => payload }))
    const result = await queryTrends({ provider: 'baidu', keywords: ['SEO'], geo: '', dateRange: 'today 1-m' })
    expect(result.errors).toEqual([])
    expect(result.summaries[0]).toMatchObject({ keyword: 'SEO', average: 3704, yearOverYear: -10, quarterOverQuarter: 13, pcAverage: 191, mobileAverage: 3512 })
  })

  it('拒绝超过 5 个关键词且不请求网络', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const result = await queryTrends({ provider: 'google', keywords: ['1', '2', '3', '4', '5', '6'], geo: '', dateRange: 'today 1-m' })
    expect(result.series).toEqual([])
    expect(result.errors).toEqual(['每次最多对比 5 个关键词'])
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
