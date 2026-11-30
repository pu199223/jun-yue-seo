export type IssueSeverity = 'critical' | 'warning' | 'info' | 'passed'
export type IssueCategory = 'technical' | 'content' | 'social' | 'crawlability' | 'performance' | 'geo'
export type SeoGrade = 'A' | 'B' | 'C' | 'D' | 'E'

export interface SeoIssue {
  id: string
  title: string
  description: string
  recommendation: string
  impact: string
  severity: IssueSeverity
  category: IssueCategory
  value?: string
}

export interface HeadingInfo {
  level: number
  text: string
}

export interface RedirectHop {
  from: string
  status: number
  to: string
}

export interface PageMetadata {
  requestedUrl: string
  finalUrl: string
  statusCode: number
  statusText: string
  redirectChain: RedirectHop[]
  title: string
  titleLength: number
  description: string
  descriptionLength: number
  canonical: string
  lang: string
  metaRobots: string
  xRobotsTag: string
  viewport: string
  h1: string[]
  headings: HeadingInfo[]
  wordCount: number
  imageCount: number
  imagesMissingAlt: number
  openGraph: Record<string, string>
  twitterCard: string
  structuredDataCount: number
  structuredDataInvalidCount: number
  schemaTypes: string[]
  internalLinkCount: number
  externalLinkCount: number
  author?: string
  publishedTime?: string
  modifiedTime?: string
  questionHeadingCount?: number
  answerParagraphWords?: number
  answerParagraphIndex?: number
  listCount?: number
  tableCount?: number
  htmlBytes: number
  responseTimeMs: number
  contentType: string
  server: string
}

export interface AiBotAccess {
  token: string
  label: string
  purpose: 'search' | 'training' | 'grounding'
  allows: boolean
  matchedRule: string | null
}

export interface RobotsResult {
  url: string
  status: number | null
  exists: boolean
  allowsPage: boolean
  matchedRule: string | null
  sitemapUrls: string[]
  aiBots?: AiBotAccess[]
  error?: string
}

export interface SitemapResult {
  url: string
  status: number | null
  exists: boolean
  isIndex: boolean
  urlCount: number
  sampleUrls: string[]
  error?: string
}

export interface LlmstxtResult {
  url: string
  status: number | null
  exists: boolean
  hasLinks: boolean
  error?: string
}

export interface SeoReport {
  id: string
  requestedUrl: string
  finalUrl: string
  scannedAt: string
  durationMs: number
  score: number
  grade: string
  summary: Record<IssueSeverity, number>
  geoScore?: number
  geoGrade?: SeoGrade
  geoSummary?: Record<IssueSeverity, number>
  metadata: PageMetadata
  issues: SeoIssue[]
  robots: RobotsResult
  sitemap: SitemapResult
  llmsTxt?: LlmstxtResult
}

export interface ScanRequest {
  url: string
}

export interface AppSettings {
  serpApiKey: string
  baiduId: string
  baiduKey: string
}

export interface TrendPoint {
  date: string
  timestamp: number
  value: number
}

export interface GoogleTrendSeries {
  provider: 'Google Trends'
  source: 'SerpApi'
  keyword: string
  geo: string
  dateRange: string
  points: TrendPoint[]
  fetchedAt: string
}

export interface BaiduIndexSummary {
  provider: '百度指数'
  source: 'APiHz 合规第三方'
  keyword: string
  average: number
  yearOverYear: number | null
  quarterOverQuarter: number | null
  pcAverage: number
  mobileAverage: number
  fetchedAt: string
}

export interface TrendQueryRequest {
  provider: 'google' | 'baidu'
  keywords: string[]
  geo: string
  dateRange: string
}

export interface TrendQueryResponse {
  provider: 'google' | 'baidu'
  series: GoogleTrendSeries[]
  summaries: BaiduIndexSummary[]
  errors: string[]
}

export interface AuthUser {
  userId: string
  username: string
  nickname: string
  avatar?: string
  email?: string
  phone?: string
  tenantId?: string
  tenantName?: string
  roles: string[]
  permissions: string[]
  planName?: string
  websiteUrl?: string
}

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  tenantName: string
  username: string
  password: string
  confirmPassword: string
  email?: string
  phone?: string
  agreeTerms: boolean
}

export interface DesktopApi {
  login(request: LoginRequest): Promise<AuthUser>
  register(request: RegisterRequest): Promise<AuthUser>
  getSession(): Promise<AuthUser | null>
  logout(): Promise<void>
  scan(request: ScanRequest): Promise<SeoReport>
  queryTrends(request: TrendQueryRequest): Promise<TrendQueryResponse>
  getSettings(): Promise<AppSettings>
  saveSettings(settings: AppSettings): Promise<{ savedAt: string }>
  exportReport(request: { format: 'json' | 'html'; report: SeoReport }): Promise<{ exported: boolean; path?: string }>
}

declare global {
  interface Window {
    seoDesktop?: DesktopApi
  }
}
