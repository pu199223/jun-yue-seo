import type { IssueCategory, IssueSeverity, LlmstxtResult, PageMetadata, RobotsResult, SeoGrade, SeoIssue, SeoReport, SitemapResult } from '../shared/types.js'

const weights: Record<IssueSeverity, number> = {
  critical: 18,
  warning: 7,
  info: 1,
  passed: 0,
}

function canonicalMatches(canonical: string, finalUrl: string): boolean {
  try {
    const target = new URL(canonical, finalUrl)
    target.hash = ''
    const current = new URL(finalUrl)
    current.hash = ''
    return target.origin === current.origin
      && target.pathname === current.pathname
      && target.search === current.search
  } catch {
    return false
  }
}

function hasNoindex(metadata: PageMetadata): boolean {
  const value = `${metadata.metaRobots},${metadata.xRobotsTag}`
  return /(?:^|[:,])\s*(?:noindex|none)\s*(?:,|$)/i.test(value)
}

function normalizedUrl(value: string): string {
  try {
    const url = new URL(value)
    url.hash = ''
    return url.toString()
  } catch {
    return value
  }
}

export function evaluateSeo(metadata: PageMetadata, robots: RobotsResult, sitemap: SitemapResult, llmsTxt?: LlmstxtResult): Pick<SeoReport, 'score' | 'grade' | 'summary' | 'issues' | 'geoScore' | 'geoGrade' | 'geoSummary'> {
  const seoIssues: SeoIssue[] = []
  const geoIssues: SeoIssue[] = []
  const add = (
    id: string,
    category: IssueCategory,
    severity: IssueSeverity,
    title: string,
    description: string,
    recommendation: string,
    impact: string,
    value?: string,
  ) => {
    seoIssues.push({ id, category, severity, title, description, recommendation, impact, value })
  }

  const addGeo = (
    id: string,
    category: IssueCategory,
    severity: IssueSeverity,
    title: string,
    description: string,
    recommendation: string,
    impact: string,
    value?: string,
  ) => {
    geoIssues.push({ id, category, severity, title, description, recommendation, impact, value })
  }

  add('http-status', 'technical', metadata.statusCode === 200 ? 'passed' : 'critical',
    'HTTP 状态码',
    metadata.statusCode === 200 ? '页面正常返回 HTTP 200。' : `页面返回 HTTP ${metadata.statusCode}，搜索引擎可能无法正常收录。`,
    metadata.statusCode === 200 ? '保持页面稳定可访问。' : '修复服务端错误、失效页面或访问限制，确保目标页返回 200。',
    '页面可访问性是收录和排名的前提。', String(metadata.statusCode))

  add('https', 'technical', metadata.finalUrl.startsWith('https://') ? 'passed' : 'warning',
    'HTTPS 加密',
    metadata.finalUrl.startsWith('https://') ? '页面已通过 HTTPS 提供。' : '页面仍通过 HTTP 提供。',
    metadata.finalUrl.startsWith('https://') ? '保持证书有效并强制 HTTPS 访问。' : '部署有效 SSL 证书，并将 HTTP 全站 301 跳转到 HTTPS。',
    'HTTPS 是搜索引擎排名信号之一，也影响用户信任。', new URL(metadata.finalUrl).protocol)

  add('redirects', 'technical', metadata.redirectChain.length <= 2 ? 'passed' : 'warning',
    '重定向链长度',
    metadata.redirectChain.length === 0 ? '未发生重定向。' : `检测到 ${metadata.redirectChain.length} 次重定向。`,
    metadata.redirectChain.length <= 2 ? '保持当前重定向链路简洁。' : '合并多余跳转，避免链条超过 2 次并修复重定向循环。',
    '过长重定向链会延迟抓取并消耗抓取预算。', `${metadata.redirectChain.length} 次`)

  add('content-type', 'technical', /html/i.test(metadata.contentType) ? 'passed' : 'critical',
    'HTML 内容类型',
    /html/i.test(metadata.contentType) ? `Content-Type 为 ${metadata.contentType || 'HTML'}。` : '响应不是可识别的 HTML 文档。',
    /html/i.test(metadata.contentType) ? '保持正确的 Content-Type。' : '为 HTML 页面返回 text/html 或 application/xhtml+xml。',
    '错误的内容类型会导致浏览器和搜索引擎错误解析页面。', metadata.contentType || '未声明')

  add('title', 'content', !metadata.title ? 'critical' : metadata.titleLength >= 10 && metadata.titleLength <= 60 ? 'passed' : 'warning',
    '页面标题 Title',
    !metadata.title ? '页面缺少 title。' : `标题长度为 ${metadata.titleLength} 个字符。`,
    !metadata.title ? '为每个页面编写唯一、包含核心关键词的标题。' : metadata.titleLength >= 10 && metadata.titleLength <= 60 ? '保持标题唯一并准确描述页面。' : '建议标题控制在约 10–60 个字符，突出核心关键词并避免堆砌。',
    '标题是搜索结果显示和排名判断的重要因素。', metadata.title || '未设置')

  add('description', 'content', !metadata.description ? 'warning' : metadata.descriptionLength >= 20 && metadata.descriptionLength <= 160 ? 'passed' : 'warning',
    'Meta Description',
    !metadata.description ? '页面缺少 meta description。' : `描述长度为 ${metadata.descriptionLength} 个字符。`,
    !metadata.description ? '补充约 20–160 字的搜索摘要，说明页面价值与行动入口。' : metadata.descriptionLength >= 20 && metadata.descriptionLength <= 160 ? '保持描述自然、唯一并定期更新。' : '建议描述控制在约 20–160 个字符，避免截断或内容过短。',
    '优质摘要能提升搜索结果点击率。', metadata.description || '未设置')

  add('canonical', 'crawlability', metadata.canonical && canonicalMatches(metadata.canonical, metadata.finalUrl) ? 'passed' : 'warning',
    'Canonical 规范链接',
    metadata.canonical && canonicalMatches(metadata.canonical, metadata.finalUrl) ? 'Canonical 指向当前页面。' : metadata.canonical ? 'Canonical 与当前最终地址不一致。' : '页面未声明 canonical。',
    metadata.canonical && canonicalMatches(metadata.canonical, metadata.finalUrl) ? '保持规范链接指向唯一主地址。' : '为重复或参数化页面设置指向唯一主地址的绝对 canonical URL。',
    'Canonical 有助于合并重复页面权重并减少重复收录。', metadata.canonical || '未设置')

  add('h1', 'content', metadata.h1.length === 1 ? 'passed' : 'warning',
    'H1 主标题',
    metadata.h1.length === 1 ? '页面包含一个 H1。' : `页面包含 ${metadata.h1.length} 个 H1。`,
    metadata.h1.length === 1 ? '保持 H1 与页面主题一致。' : '建议每页使用一个清晰的 H1，避免缺失或多个同级主标题。',
    'H1 帮助搜索引擎和用户理解页面主题。', metadata.h1[0] || '未设置')

  add('heading-order', 'content', metadata.headings.length > 0 && metadata.headings[0].level === 1 && metadata.headings.every((heading, index) => index === 0 || heading.level <= metadata.headings[index - 1].level + 1) ? 'passed' : 'info',
    '标题层级',
    metadata.headings.length > 0 ? `共检测到 ${metadata.headings.length} 个标题元素。` : '页面没有标题元素。',
    metadata.headings.length > 0 && metadata.headings[0].level === 1 ? '保持从 H1 到 H2/H3 的逻辑层级。' : '按 H1 → H2 → H3 组织内容，避免层级跳跃。',
    '清晰的标题结构改善可读性和语义理解。', metadata.headings.map((heading) => `H${heading.level}`).join(' → '))

  add('word-count', 'content', metadata.wordCount >= 200 ? 'passed' : 'warning',
    '正文内容长度',
    `页面可见正文约 ${metadata.wordCount} 字/词。`,
    metadata.wordCount >= 200 ? '保持内容完整并围绕搜索意图展开。' : '补充与主题相关、可解决问题的正文内容，避免内容过薄。',
    '内容深度会影响搜索意图覆盖和页面竞争力。', String(metadata.wordCount))

  add('image-alt', 'content', metadata.imageCount > 0 && metadata.imagesMissingAlt === 0 ? 'passed' : metadata.imageCount === 0 ? 'info' : 'warning',
    '图片 Alt 文本',
    metadata.imageCount === 0 ? '页面没有图片。' : `${metadata.imageCount} 张图片中有 ${metadata.imagesMissingAlt} 张缺少 Alt。`,
    metadata.imageCount === 0 ? '如内容需要，可添加有信息价值的图片。' : metadata.imagesMissingAlt === 0 ? '保持 Alt 简洁描述图片内容。' : '为有信息价值的图片补充准确 Alt；纯装饰图片使用空 Alt。',
    'Alt 提升图片搜索可见性和无障碍体验。', `${metadata.imagesMissingAlt}/${metadata.imageCount} 缺失`)

  add('viewport', 'technical', metadata.viewport ? 'passed' : 'critical',
    '移动端 Viewport',
    metadata.viewport ? '页面已声明 viewport。' : '页面缺少 viewport。',
    metadata.viewport ? '保持 viewport 配置并验证不同屏幕尺寸。' : '添加 <meta name="viewport" content="width=device-width, initial-scale=1.0">。',
    '移动端可用性是现代 SEO 的基础要求。', metadata.viewport || '未设置')

  add('lang', 'crawlability', metadata.lang ? 'passed' : 'info',
    '页面语言',
    metadata.lang ? `页面语言为 ${metadata.lang}。` : 'html 元素未声明 lang。',
    metadata.lang ? '保持语言标记与正文一致。' : '为 html 添加准确的 lang 属性，例如 zh-CN 或 en。',
    '语言标记有助于搜索引擎和辅助技术正确理解内容。', metadata.lang || '未设置')

  add('robots-file', 'crawlability', robots.exists ? 'passed' : 'warning',
    'robots.txt',
    robots.exists ? `robots.txt 返回 HTTP ${robots.status}。` : '未找到可访问的 robots.txt。',
    robots.exists ? '保持规则简洁并避免误屏蔽重要页面。' : '在域名根目录提供 robots.txt，并声明 Sitemap 地址。',
    'robots.txt 用于管理抓取路径和 Sitemap 发现。', robots.url)

  add('robots-access', 'crawlability', robots.allowsPage ? 'passed' : 'critical',
    '抓取许可',
    robots.allowsPage ? 'robots.txt 未禁止抓取当前页面。' : `robots.txt 禁止抓取当前页面：${robots.matchedRule ?? 'Disallow'}。`,
    robots.allowsPage ? '保持重要页面可被抓取。' : '检查并修正 robots.txt 规则，避免屏蔽需要收录的页面。',
    '被屏蔽的页面通常不会进入搜索结果。', robots.matchedRule ?? '允许')

  add('sitemap', 'crawlability', sitemap.exists && sitemap.urlCount > 0 ? 'passed' : 'warning',
    'XML Sitemap',
    sitemap.exists ? `Sitemap 包含 ${sitemap.urlCount} 个页面地址。` : '未找到有效的 XML Sitemap。',
    sitemap.exists && sitemap.urlCount > 0 ? '保持 Sitemap 仅包含可索引、规范且返回 200 的 URL。' : '生成并提交 XML Sitemap，同时将其写入 robots.txt 和搜索站长平台。',
    'Sitemap 帮助搜索引擎发现和更新重要页面。', `${sitemap.urlCount} 个 URL`)

  const noindex = hasNoindex(metadata)
  add('indexability', 'crawlability', noindex ? 'critical' : 'passed',
    '索引许可',
    noindex ? '页面通过 meta robots 或 X-Robots-Tag 禁止索引。' : '页面未设置禁止索引标记。',
    noindex ? '确认是否有意阻止收录；如需收录，请移除 noindex/none。' : '保持需要收录的页面可索引。',
    'noindex 会阻止页面进入搜索结果。', noindex ? '禁止索引' : '允许索引')

  const openGraph = metadata.openGraph
  add('og-title', 'social', openGraph['og:title'] ? 'passed' : 'warning',
    'Open Graph 标题', openGraph['og:title'] ? '已设置 og:title。' : '缺少 og:title。',
    openGraph['og:title'] ? '保持分享标题与页面内容一致。' : '添加 og:title，确保外链分享显示清晰标题。',
    '影响社交平台和即时通讯中的链接预览。', openGraph['og:title'] || '未设置')
  add('og-description', 'social', openGraph['og:description'] ? 'passed' : 'warning',
    'Open Graph 描述', openGraph['og:description'] ? '已设置 og:description。' : '缺少 og:description。',
    openGraph['og:description'] ? '保持分享摘要自然且具有吸引力。' : '添加 og:description，补充链接分享摘要。',
    '分享摘要会影响外链点击率。', openGraph['og:description'] || '未设置')
  add('og-image', 'social', openGraph['og:image'] ? 'passed' : 'warning',
    'Open Graph 图片', openGraph['og:image'] ? '已设置 og:image。' : '缺少 og:image。',
    openGraph['og:image'] ? '使用稳定、公开可访问的分享图片。' : '添加至少 1200×630 的公开 og:image，并声明 og:image:width/height。',
    '分享图片能显著提升链接辨识度。', openGraph['og:image'] || '未设置')
  add('og-url', 'social', openGraph['og:url'] && canonicalMatches(openGraph['og:url'], metadata.finalUrl) ? 'passed' : 'warning',
    'Open Graph 地址', openGraph['og:url'] ? `og:url 为 ${openGraph['og:url']}。` : '缺少 og:url。',
    openGraph['og:url'] ? '确保 og:url 与 canonical 使用相同主地址。' : '添加与 canonical 一致的绝对 og:url。',
    '统一分享地址有助于避免重复和追踪混乱。', openGraph['og:url'] || '未设置')
  add('twitter-card', 'social', metadata.twitterCard ? 'passed' : 'info',
    'Twitter Card', metadata.twitterCard ? `已设置 ${metadata.twitterCard}。` : '未声明 twitter:card。',
    metadata.twitterCard ? '保持卡片类型与分享图片匹配。' : '添加 twitter:card，通常使用 summary_large_image。',
    '改善 X/Twitter 等平台的链接展示。', metadata.twitterCard || '未设置')

  add('structured-data', 'crawlability', metadata.structuredDataInvalidCount > 0 ? 'warning' : metadata.structuredDataCount > 0 ? 'passed' : 'info',
    '结构化数据',
    metadata.structuredDataInvalidCount > 0 ? `${metadata.structuredDataInvalidCount} 个 JSON-LD 块无法解析。` : metadata.structuredDataCount > 0 ? `检测到 ${metadata.structuredDataCount} 个有效 JSON-LD 块。` : '未检测到 JSON-LD 结构化数据。',
    metadata.structuredDataInvalidCount > 0 ? '修复 JSON-LD 语法，并通过 Schema.org 校验器验证。' : metadata.structuredDataCount > 0 ? `已识别：${metadata.schemaTypes.join(', ')}。` : '根据页面类型添加 Organization、WebSite、BreadcrumbList、Product 或 Article 等 Schema。',
    '结构化数据帮助搜索引擎理解实体并争取富媒体结果。', metadata.schemaTypes.join(', ') || '无')

  const megabytes = metadata.htmlBytes / 1024 / 1024
  add('page-weight', 'performance', megabytes <= 1.5 ? 'passed' : 'warning',
    'HTML 页面体积', `HTML 文档为 ${megabytes.toFixed(2)} MB。`,
    megabytes <= 1.5 ? '继续关注脚本、图片和缓存优化。' : '精简 HTML、脚本和模板输出，建议 HTML 文档控制在约 1.5 MB 内。',
    '较大的文档会增加下载和解析时间。', `${megabytes.toFixed(2)} MB`)
  add('response-time', 'performance', metadata.responseTimeMs <= 2500 ? 'passed' : 'warning',
    '服务器响应时间', `首字节前请求耗时约 ${metadata.responseTimeMs} ms。`,
    metadata.responseTimeMs <= 2500 ? '保持服务端响应稳定。' : '检查 TTFB、缓存、数据库查询和 CDN，优化服务器响应。',
    '响应速度影响用户体验和 Core Web Vitals。', `${metadata.responseTimeMs} ms`)

  const aiBots = robots.aiBots ?? []
  const blockedSearchBots = aiBots.filter((bot) => bot.purpose === 'search' && !bot.allows)
  const blockedTrainingBots = aiBots.filter((bot) => bot.purpose !== 'search' && !bot.allows)
  addGeo('geo-ai-crawl', 'geo', blockedSearchBots.length > 0 ? 'critical' : 'passed',
    'AI 搜索爬虫许可',
    blockedSearchBots.length > 0 ? `搜索用途的 AI 爬虫被 robots.txt 屏蔽：${blockedSearchBots.map((bot) => bot.token).join(', ')}。` : '未发现对 AI 搜索爬虫的显式屏蔽。',
    blockedSearchBots.length > 0 ? '如果希望进入 AI 搜索与答案引用，请检查 robots.txt 中的 User-agent 规则；训练爬虫策略可单独决定。' : '保持搜索爬虫可访问，同时按业务需求分别管理训练或接地用途的爬虫。',
    '搜索用途爬虫与模型训练爬虫用途不同，屏蔽前者可能限制 AI 搜索发现页面。',
    blockedSearchBots.length > 0 ? blockedSearchBots.map((bot) => bot.token).join(', ') : blockedTrainingBots.length > 0 ? `仅限制训练/接地：${blockedTrainingBots.map((bot) => bot.token).join(', ')}` : '允许或未声明')

  const answerWords = metadata.answerParagraphWords ?? 0
  const answerIndex = metadata.answerParagraphIndex ?? -1
  const answerReady = answerIndex >= 0 && answerIndex <= 1 && answerWords >= 30 && answerWords <= 300
  addGeo('geo-answer-first', 'geo', answerReady ? 'passed' : 'warning',
    '直接答案前置', answerReady ? `第 ${answerIndex + 1} 段包含约 ${answerWords} 字/词的完整回答。` : '正文前两段未发现长度适中的自包含答案段落。',
    answerReady ? '保持首段直接回应用户问题，再展开细节。' : '在正文开头用一段话直接回答问题或定义主题，建议约 30–250 字/词，再展开细节。',
    '生成式答案更偏好可独立理解和引用的明确答案。', `${answerWords} 字/词${answerIndex >= 0 ? `，第 ${answerIndex + 1} 段` : ''}`)

  const hasFaqSchema = metadata.schemaTypes.includes('FAQPage')
  const questionCount = metadata.questionHeadingCount ?? 0
  const questionReady = hasFaqSchema || questionCount >= 2
  addGeo('geo-question-structure', 'geo', questionReady ? 'passed' : 'warning',
    '问题式内容结构', questionReady ? `检测到 ${questionCount} 个问题式标题${hasFaqSchema ? '和 FAQPage Schema' : ''}。` : '未发现足够的问题式标题或 FAQPage Schema。',
    '用 H2/H3 提出用户真实问题，并紧跟简洁、完整的回答；FAQPage 仅用于语义表达，不保证富媒体展示或 AI 引用。',
    '清晰的问题与答案层次有助于模型定位和摘录内容。', `${questionCount} 个问题式标题${hasFaqSchema ? ' · FAQPage' : ''}`)

  const author = metadata.author?.trim()
  addGeo('geo-author', 'geo', author ? 'passed' : 'warning',
    '作者与责任主体', author ? `检测到作者或责任主体：${author}。` : '未检测到作者、审核者或责任主体信息。',
    author ? '保持作者简介、资历和联系方式可访问。' : '为内容增加真实作者、审核者或机构主体，并链接到可验证的作者页面。',
    '明确的作者与责任主体有助于建立内容可信度。', author || '未设置')

  const freshness = metadata.modifiedTime || metadata.publishedTime
  addGeo('geo-freshness', 'geo', freshness ? 'passed' : 'info',
    '内容时效', freshness ? `检测到${metadata.modifiedTime ? `修改时间 ${metadata.modifiedTime}` : `发布时间 ${metadata.publishedTime}`}。` : '未检测到发布或修改时间。',
    freshness ? '内容发生实质变化时同步更新日期，并保留必要的修订记录。' : '为时间敏感内容声明真实的发布或修改时间，避免仅添加装饰性日期。',
    '生成式系统会参考内容时效来判断信息是否仍然适用。', freshness || '未设置')

  const entityTypes = ['Article', 'BlogPosting', 'Organization', 'Person', 'Product', 'SoftwareApplication', 'WebSite', 'BreadcrumbList']
  const matchedEntities = entityTypes.filter((type) => metadata.schemaTypes.includes(type))
  addGeo('geo-structured-entities', 'geo', matchedEntities.length > 0 ? 'passed' : 'info',
    '结构化语义与实体', matchedEntities.length > 0 ? `检测到实体相关 Schema：${matchedEntities.join(', ')}。` : '未检测到常见的实体或内容类型 Schema。',
    '根据页面真实内容添加 Organization、Person、Article、Product 等 JSON-LD，保持与可见内容一致。',
    '结构化语义有助于模型理解作者、机构、主题和实体关系。', matchedEntities.join(', ') || '无')

  const scannableCount = (metadata.listCount ?? 0) + (metadata.tableCount ?? 0)
  addGeo('geo-scannability', 'geo', scannableCount > 0 ? 'passed' : 'info',
    '内容可扫描性', scannableCount > 0 ? `检测到 ${scannableCount} 个列表或表格。` : '未检测到列表或表格。',
    scannableCount > 0 ? '保持段落简短，并用列表或表格组织步骤、对比和关键参数。' : '将步骤、对比、规格和要点整理为列表或表格，避免连续长段落。',
    '分段明确的内容更容易被检索系统和生成式模型摘录。', `${scannableCount} 个`)

  const externalLinks = metadata.externalLinkCount ?? 0
  addGeo('geo-citations', 'geo', externalLinks > 0 ? 'passed' : 'info',
    '引用与来源链接', externalLinks > 0 ? `检测到 ${externalLinks} 个正文外链。` : '未检测到正文外链或引用来源。',
    externalLinks > 0 ? '优先引用权威、稳定且与论点直接相关的来源。' : '对数据、事实和研究结论添加可核验的权威来源链接。',
    '可核验的引用有助于建立证据链和内容可信度。', `${externalLinks} 个外链`)

  const llmsReady = llmsTxt?.exists && llmsTxt.hasLinks
  addGeo('geo-llms-txt', 'geo', llmsReady ? 'passed' : 'info',
    'llms.txt（可选增强）', llmsReady ? `检测到 ${llmsTxt.url}，且包含链接。` : llmsTxt?.exists ? `${llmsTxt.url} 存在，但未检测到链接。` : '未检测到可用的 llms.txt。',
    '可提供简洁的站点说明、重要页面链接和内容使用说明；llms.txt 是社区约定，不是收录或 AI 引用保证。',
    'llms.txt 可为部分 AI 工具提供站点导航线索，但不替代可抓取页面与结构化内容。', llmsReady ? '存在且包含链接' : '未就绪')

  const summary: Record<IssueSeverity, number> = { critical: 0, warning: 0, info: 0, passed: 0 }
  for (const issue of seoIssues) summary[issue.severity] += 1
  const score = Math.max(0, Math.min(100, 100 - seoIssues.reduce((total, issue) => total + weights[issue.severity], 0)))
  const grade: SeoGrade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 65 ? 'C' : score >= 50 ? 'D' : 'E'
  const geoSummary: Record<IssueSeverity, number> = { critical: 0, warning: 0, info: 0, passed: 0 }
  const geoWeights: Record<IssueSeverity, number> = { critical: 20, warning: 6, info: 1, passed: 0 }
  for (const issue of geoIssues) geoSummary[issue.severity] += 1
  const geoScore = Math.max(0, Math.min(100, 100 - geoIssues.reduce((total, issue) => total + geoWeights[issue.severity], 0)))
  const geoGrade: SeoGrade = geoScore >= 90 ? 'A' : geoScore >= 80 ? 'B' : geoScore >= 65 ? 'C' : geoScore >= 50 ? 'D' : 'E'

  return { score, grade, summary, issues: [...seoIssues, ...geoIssues], geoScore, geoGrade, geoSummary }
}

export function normalizeReportUrl(value: string): string {
  return normalizedUrl(value)
}
