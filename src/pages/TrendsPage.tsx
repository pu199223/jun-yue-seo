import { useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, BarChart3, ExternalLink, Info, KeyRound, Loader2, Search, TrendingUp } from 'lucide-react'
import type { AppSettings, TrendQueryResponse } from '../../shared/types'
import { errorMessage, getDesktopApi, isDesktop } from '@/lib/desktop'
import { formatDate, formatNumber, formatPercent } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { TrendChart } from '@/components/TrendChart'

interface TrendsPageProps {
  onOpenSettings: () => void
}

const geoOptions = [
  { value: '', label: '全球' },
  { value: 'CN', label: '中国' },
  { value: 'US', label: '美国' },
  { value: 'GB', label: '英国' },
  { value: 'JP', label: '日本' },
  { value: 'DE', label: '德国' },
]

const dateOptions = [
  { value: 'today 1-m', label: '最近 30 天' },
  { value: 'today 3-m', label: '最近 90 天' },
  { value: 'today 12-m', label: '最近 12 个月' },
  { value: 'today 5-y', label: '最近 5 年' },
]

export function TrendsPage({ onOpenSettings }: TrendsPageProps) {
  const [provider, setProvider] = useState<'google' | 'baidu'>('google')
  const [keywords, setKeywords] = useState('')
  const [geo, setGeo] = useState('')
  const [dateRange, setDateRange] = useState('today 12-m')
  const [settings, setSettings] = useState<AppSettings>({ serpApiKey: '', baiduId: '', baiduKey: '' })
  const [result, setResult] = useState<TrendQueryResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const desktop = isDesktop()
  const configured = provider === 'google' ? Boolean(settings.serpApiKey) : Boolean(settings.baiduId && settings.baiduKey)

  useEffect(() => {
    if (!desktop) return
    void getDesktopApi().getSettings().then(setSettings).catch((settingsError) => setError(errorMessage(settingsError)))
  }, [desktop])

  const keywordList = useMemo(() => [...new Set(keywords.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean))].slice(0, 5), [keywords])

  const handleQuery = async () => {
    setError('')
    setResult(null)
    if (keywordList.length === 0) {
      setError('请输入至少一个关键词')
      return
    }
    if (!configured) {
      setError(provider === 'google' ? '请先配置 SerpApi 密钥后查询 Google Trends' : '请先配置 APiHz 用户 ID 和通讯密钥')
      return
    }
    setLoading(true)
    try {
      const response = await getDesktopApi().queryTrends({ provider, keywords: keywordList, geo, dateRange })
      setResult(response)
      if (response.errors.length > 0) setError(response.errors.join('；'))
    } catch (queryError) {
      setError(errorMessage(queryError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-accent"><span className="size-1.5 rounded-full bg-accent" />KEYWORD INTELLIGENCE</div>
          <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">关键词趋势</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">对比真实搜索热度，为内容选题、页面关键词与市场变化提供数据依据。</p>
        </div>
        <Button variant="outline" onClick={onOpenSettings}><KeyRound className="mr-2 size-4" />数据源设置</Button>
      </div>

      <section className="app-card p-5 lg:p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="inline-flex w-fit rounded-lg bg-surface-soft p-1">
            <button type="button" className={`rounded-md px-4 py-2.5 text-sm font-medium transition ${provider === 'google' ? 'bg-surface text-foreground shadow-card' : 'text-muted-foreground'}`} onClick={() => { setProvider('google'); setResult(null); setError('') }}>Google Trends</button>
            <button type="button" className={`rounded-md px-4 py-2.5 text-sm font-medium transition ${provider === 'baidu' ? 'bg-surface text-foreground shadow-card' : 'text-muted-foreground'}`} onClick={() => { setProvider('baidu'); setResult(null); setError('') }}>百度指数</button>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><span className={`size-2 rounded-full ${configured ? 'bg-success' : 'bg-warning'}`} />{configured ? '数据源已配置' : '数据源未配置'}<span>·</span>{provider === 'google' ? 'SerpApi 真实数据' : 'APiHz 第三方摘要'}</div>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_160px_190px]">
          <div>
            <label htmlFor="keywords" className="field-label">对比关键词 <span className="font-normal text-muted-foreground">（最多 5 个，用逗号分隔）</span></label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-muted-foreground" />
              <input id="keywords" className="field-input pl-10" value={keywords} onChange={(event) => setKeywords(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void handleQuery() }} placeholder="SEO, 网站优化, digital marketing" />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">{keywordList.map((keyword) => <span key={keyword} className="rounded-md bg-primary-soft px-2 py-1 text-xs text-primary">{keyword}</span>)}</div>
          </div>
          <div>
            <label htmlFor="geo" className="field-label">地域</label>
            <select id="geo" className="field-input" value={geo} onChange={(event) => setGeo(event.target.value)} disabled={provider === 'baidu'}>
              {geoOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="date-range" className="field-label">时间范围</label>
            <select id="date-range" className="field-input" value={dateRange} onChange={(event) => setDateRange(event.target.value)} disabled={provider === 'baidu'}>
              {dateOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" />{provider === 'google' ? 'Google Trends 返回 0–100 的相对热度，不是绝对搜索量；SerpApi 可能产生查询费用。' : 'APiHz 返回近 30 天日均指数与同比/环比摘要；官方百度指数未开放 API，本工具不合成走势曲线。'}</p>
          <Button onClick={() => void handleQuery()} disabled={loading || !desktop || keywordList.length === 0} className="shrink-0">{loading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <TrendingUp className="mr-2 size-4" />}{loading ? '查询中' : '查询趋势'}</Button>
        </div>
      </section>

      {!desktop && <div className="rounded-xl border border-warning/25 bg-warning/10 p-4 text-sm text-warning">浏览器预览无法调用桌面数据源。请运行桌面版并配置密钥。</div>}
      {error && <div role="alert" className="flex items-start justify-between gap-4 rounded-xl border border-danger/25 bg-danger/10 p-4 text-sm text-danger"><span>{error}</span>{!configured && <button type="button" className="shrink-0 font-medium underline" onClick={onOpenSettings}>去配置</button>}</div>}

      {loading && <div className="app-card grid min-h-72 place-items-center p-8 text-center"><div><Loader2 className="mx-auto size-8 animate-spin text-primary" /><h2 className="mt-4 font-semibold">正在获取真实趋势数据</h2><p className="mt-2 text-sm text-muted-foreground">请求已发送至已配置的数据源，请稍候。</p></div></div>}

      {!loading && result?.series.length ? (
        <div className="animate-fade-up space-y-5">
          <section className="app-card p-5 lg:p-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-semibold tracking-tight">搜索热度对比</h2><p className="mt-1 text-sm text-muted-foreground">{result.series[0].geo} · {dateOptions.find((item) => item.value === result.series[0].dateRange)?.label}</p></div><span className="status-pill status-info">Google Trends · SerpApi</span></div>
            <div className="mt-5"><TrendChart series={result.series} /></div>
          </section>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {result.series.map((series) => {
              const points = series.points
              const first = points[0]?.value ?? 0
              const last = points.at(-1)?.value ?? 0
              const change = first === 0 ? null : ((last - first) / first) * 100
              const peak = Math.max(...points.map((point) => point.value))
              return (
                <section key={series.keyword} className="app-card p-5">
                  <div className="flex items-center justify-between"><h3 className="font-semibold">{series.keyword}</h3><BarChart3 className="size-4 text-muted-foreground" /></div>
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <div><div className="text-xs text-muted-foreground">最新热度</div><div className="mt-1 text-xl font-semibold">{last}</div></div>
                    <div><div className="text-xs text-muted-foreground">区间峰值</div><div className="mt-1 text-xl font-semibold">{peak}</div></div>
                    <div><div className="text-xs text-muted-foreground">首尾变化</div><div className={`mt-1 flex items-center gap-1 text-xl font-semibold ${change !== null && change < 0 ? 'text-danger' : 'text-success'}`}>{change === null ? '—' : change >= 0 ? <ArrowUpRight className="size-5" /> : <ArrowDownRight className="size-5" />}{formatPercent(change)}</div></div>
                  </div>
                  <div className="mt-4 text-xs text-muted-foreground">抓取于 {formatDate(series.fetchedAt)}</div>
                </section>
              )
            })}
          </div>
        </div>
      ) : null}

      {!loading && result?.summaries.length ? (
        <div className="animate-fade-up space-y-4">
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold tracking-tight">百度指数近 30 天摘要</h2><span className="status-pill status-info">APiHz 真实返回</span></div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {result.summaries.map((summary) => {
              const max = Math.max(1, summary.pcAverage, summary.mobileAverage)
              return (
                <section key={summary.keyword} className="app-card p-5">
                  <div className="flex items-center justify-between"><h3 className="font-semibold">{summary.keyword}</h3><span className="text-xs text-muted-foreground">日均指数</span></div>
                  <div className="mt-4 text-3xl font-semibold tracking-tight">{formatNumber(summary.average)}</div>
                  <div className="mt-4 space-y-3">
                    <div><div className="flex justify-between text-xs text-muted-foreground"><span>PC</span><span>{formatNumber(summary.pcAverage)}</span></div><div className="mt-1.5 h-2 rounded-full bg-surface-soft"><div className="h-full rounded-full bg-primary" style={{ width: `${(summary.pcAverage / max) * 100}%` }} /></div></div>
                    <div><div className="flex justify-between text-xs text-muted-foreground"><span>移动</span><span>{formatNumber(summary.mobileAverage)}</span></div><div className="mt-1.5 h-2 rounded-full bg-surface-soft"><div className="h-full rounded-full bg-accent" style={{ width: `${(summary.mobileAverage / max) * 100}%` }} /></div></div>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm"><div><span className="text-xs text-muted-foreground">同比</span><div className={summary.yearOverYear !== null && summary.yearOverYear < 0 ? 'mt-1 text-danger' : 'mt-1 text-success'}>{formatPercent(summary.yearOverYear)}</div></div><div><span className="text-xs text-muted-foreground">环比</span><div className={summary.quarterOverQuarter !== null && summary.quarterOverQuarter < 0 ? 'mt-1 text-danger' : 'mt-1 text-success'}>{formatPercent(summary.quarterOverQuarter)}</div></div></div>
                </section>
              )
            })}
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-soft p-4 text-xs leading-5 text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" />当前第三方接口仅提供摘要数据，因此百度指数不展示走势折线。接入其他服务商时，只需在桌面端增加真实时间序列适配器。</div>
        </div>
      ) : null}

      {!loading && !result && (
        <section className="app-card grid min-h-72 place-items-center p-8 text-center">
          <div className="max-w-xl"><div className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent"><TrendingUp className="size-6" /></div><h2 className="mt-4 text-lg font-semibold">用搜索趋势验证内容方向</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{provider === 'google' ? '配置数据源后，可对比最多 5 个关键词的地域热度、区间峰值和变化。未配置时不会请求付费接口，也不会展示模拟数据。' : '配置数据源后，可查看最多 5 个关键词的近 30 天日均指数、PC/移动分布与同比/环比。未配置时不会请求接口，也不会合成走势曲线。'}</p><a className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline" href={provider === 'google' ? 'https://serpapi.com/google-trends-api' : 'https://cn.apihz.cn/api/wangzhan/bdzs.php'} target="_blank" rel="noreferrer">{provider === 'google' ? '查看 Google Trends 接口说明' : '查看百度指数数据源说明'}<ExternalLink className="size-3.5" /></a></div>
        </section>
      )}
    </div>
  )
}
