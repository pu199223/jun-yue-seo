import { dialog } from 'electron'
import { writeFile } from 'node:fs/promises'
import type { SeoIssue, SeoReport } from '../shared/types.js'

const severityLabels = {
  critical: '严重',
  warning: '警告',
  info: '提示',
  passed: '通过',
} as const

const categoryLabels = {
  technical: '技术基础',
  content: '内容质量',
  social: '社交分享',
  crawlability: '抓取收录',
  performance: '性能体验',
  geo: 'GEO / AI 搜索',
} as const

const botPurposeLabels = {
  search: '搜索 / 答案引用',
  training: '模型训练',
  grounding: '训练 / 接地',
} as const

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function issueRow(issue: SeoIssue): string {
  return `<tr class="${escapeHtml(issue.severity)}">
    <td><span class="badge">${severityLabels[issue.severity]}</span></td>
    <td><strong>${escapeHtml(issue.title)}</strong><div class="muted">${escapeHtml(categoryLabels[issue.category])} · ${escapeHtml(issue.value)}</div></td>
    <td>${escapeHtml(issue.description)}<div class="recommendation">建议：${escapeHtml(issue.recommendation)}</div></td>
  </tr>`
}

export function reportToHtml(report: SeoReport): string {
  const scannedAt = new Date(report.scannedAt).toLocaleString('zh-CN')
  const rows = report.issues.map(issueRow).join('')
  const metadata = report.metadata
  const hasGeo = typeof report.geoScore === 'number' && typeof report.geoGrade === 'string' && report.geoSummary
  const aiBots = report.robots.aiBots ?? []
  const botRows = aiBots.map((bot) => `<tr><td><strong>${escapeHtml(bot.token)}</strong><div class="muted">${escapeHtml(bot.label)}</div></td><td>${escapeHtml(botPurposeLabels[bot.purpose])}</td><td>${bot.allows ? '允许' : '禁止'}${bot.matchedRule ? `<div class="muted">${escapeHtml(bot.matchedRule)}</div>` : ''}</td></tr>`).join('')
  const geoSection = hasGeo && report.geoSummary ? `<section class="card"><h2>GEO / AI 搜索就绪度</h2><p class="muted">生成式引擎优化评分为启发式检查，不代表实际 AI 排名、引用率或流量。</p>
  <div class="stats"><div class="stat"><b>${report.geoScore}</b>GEO 评分 / ${escapeHtml(report.geoGrade)} 级</div><div class="stat"><b>${report.geoSummary.passed}</b>通过</div><div class="stat"><b>${report.geoSummary.warning}</b>警告</div><div class="stat"><b>${report.geoSummary.critical}</b>严重</div><div class="stat"><b>${report.geoSummary.info}</b>提示</div></div>
  <h3 class="section-title">内容信号</h3><dl>
  <dt>作者 / 责任主体</dt><dd>${escapeHtml(metadata.author || '未检测到')}</dd><dt>内容时效</dt><dd>${escapeHtml(metadata.modifiedTime || metadata.publishedTime || '未检测到')}</dd>
  <dt>问题式标题</dt><dd>${metadata.questionHeadingCount ?? 0} 个</dd><dt>直接答案段落</dt><dd>${escapeHtml(metadata.answerParagraphWords ? `${metadata.answerParagraphWords} 字/词 · 第 ${(metadata.answerParagraphIndex ?? 0) + 1} 段` : '未检测到')}</dd>
  <dt>列表 / 表格</dt><dd>${metadata.listCount ?? 0} / ${metadata.tableCount ?? 0}</dd><dt>引用来源</dt><dd>${metadata.externalLinkCount} 个正文外链</dd></dl>
  <h3 class="section-title">AI 爬虫许可</h3>${botRows ? `<table><thead><tr><th>爬虫</th><th>用途</th><th>robots.txt</th></tr></thead><tbody>${botRows}</tbody></table>` : '<p class="muted">未读取到 robots.txt，或报告不包含 AI 爬虫检测结果。</p>'}
  <h3 class="section-title">llms.txt（可选增强）</h3><dl><dt>地址</dt><dd>${escapeHtml(report.llmsTxt?.url || '未检测')}</dd><dt>状态</dt><dd>${escapeHtml(report.llmsTxt?.exists ? `HTTP ${report.llmsTxt.status} · 存在` : report.llmsTxt?.status ? `HTTP ${report.llmsTxt.status}` : '未找到')}</dd><dt>内容链接</dt><dd>${report.llmsTxt?.hasLinks ? '已包含' : '未检测到'}</dd></dl></section>` : ''
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>JunYue SEO + GEO 报告 - ${escapeHtml(report.finalUrl)}</title>
<style>
:root{color-scheme:light;--ink:#172033;--muted:#667085;--line:#e4e7ec;--brand:#0f766e;--bg:#f5f7fb}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1120px;margin:40px auto;padding:0 24px}header,.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:28px;margin-bottom:20px}
h1{font-size:26px;margin:0 0 8px}h2{font-size:18px;margin:0 0 16px}h3{margin:0}.muted{color:var(--muted);font-size:12px;margin-top:4px}
.score{display:flex;align-items:center;gap:24px;flex-wrap:wrap}.score-number{font-size:52px;font-weight:750;color:var(--brand);line-height:1}.geo-score{border-left:1px solid var(--line);padding-left:24px}.geo-score .score-number{color:#7c3aed}.url{word-break:break-all}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:12px;margin-top:20px}.stat{padding:14px;border:1px solid var(--line);border-radius:10px}.stat b{display:block;font-size:22px}
table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:14px 12px;border-bottom:1px solid var(--line)}th{font-size:12px;color:var(--muted)}
.badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;background:#eef2f6}.critical .badge{background:#fee4e2;color:#b42318}.warning .badge{background:#fef0c7;color:#93370d}.passed .badge{background:#dcfae6;color:#067647}.info .badge{background:#e0f2fe;color:#075985}
.recommendation{margin-top:6px;color:var(--brand)}.section-title{margin:24px 0 12px;font-size:15px}dl{display:grid;grid-template-columns:180px 1fr;gap:10px 18px;margin:0}dt{color:var(--muted)}dd{margin:0;word-break:break-word}footer{color:var(--muted);text-align:center;padding:12px}
@media(max-width:720px){main{margin:16px auto;padding:0 12px}.stats{grid-template-columns:repeat(2,1fr)}dl{grid-template-columns:1fr}table{font-size:12px}th,td{padding:10px 6px}}
@media print{body{background:#fff}main{margin:0;max-width:none}.card,header{break-inside:avoid;border-color:#ccc}}
</style></head><body><main>
<header><div class="score"><div><div class="score-number">${report.score}</div><div class="muted">SEO 评分 / ${escapeHtml(report.grade)} 级</div></div><div><h1>JunYue SEO${hasGeo ? ' + GEO' : ''} 检测报告</h1><div class="url">${escapeHtml(report.finalUrl)}</div><div class="muted">扫描时间：${escapeHtml(scannedAt)} · 耗时 ${report.durationMs} ms</div></div>${hasGeo ? `<div class="geo-score"><div class="score-number">${report.geoScore}</div><div class="muted">GEO 就绪度 / ${escapeHtml(report.geoGrade)} 级</div></div>` : ''}</div>
<div class="stats"><div class="stat"><b>${report.summary.passed}</b>SEO 通过</div><div class="stat"><b>${report.summary.warning}</b>SEO 警告</div><div class="stat"><b>${report.summary.critical}</b>SEO 严重</div><div class="stat"><b>${report.summary.info}</b>SEO 提示</div></div></header>
<section class="card"><h2>页面概览</h2><dl>
<dt>Title</dt><dd>${escapeHtml(metadata.title || '未设置')}</dd><dt>Description</dt><dd>${escapeHtml(metadata.description || '未设置')}</dd>
<dt>状态码</dt><dd>${metadata.statusCode} ${escapeHtml(metadata.statusText)}</dd><dt>重定向次数</dt><dd>${metadata.redirectChain.length}</dd>
<dt>正文长度</dt><dd>${metadata.wordCount} 字/词</dd><dt>图片缺失 Alt</dt><dd>${metadata.imagesMissingAlt}/${metadata.imageCount}</dd>
<dt>HTML 体积</dt><dd>${(metadata.htmlBytes / 1024).toFixed(1)} KB</dd><dt>响应时间</dt><dd>${metadata.responseTimeMs} ms</dd>
<dt>robots.txt</dt><dd>${escapeHtml(report.robots.url)}</dd><dt>Sitemap</dt><dd>${escapeHtml(report.sitemap.url)}（${report.sitemap.urlCount} 个 URL）</dd>
</dl></section>
${geoSection}
<section class="card"><h2>检查明细与优化建议</h2><table><thead><tr><th>级别</th><th>检查项</th><th>诊断与建议</th></tr></thead><tbody>${rows}</tbody></table></section>
<footer>本报告由 JunYue SEO 桌面版生成，包含 SEO 与 GEO 启发式检查；检测结果会随网站内容与搜索引擎策略变化。</footer>
</main></body></html>`
}

export async function exportReport(report: SeoReport, format: 'json' | 'html'): Promise<{ exported: boolean; path?: string }> {
  if (!report || typeof report.finalUrl !== 'string' || !Array.isArray(report.issues)) {
    throw new Error('报告数据无效，无法导出')
  }
  const date = new Date().toISOString().slice(0, 10)
  const hostname = new URL(report.finalUrl).hostname.replace(/[^a-z\d.-]/gi, '-')
  const defaultPath = `junyue-seo-${hostname}-${date}.${format}`
  const result = await dialog.showSaveDialog({
    title: '导出 SEO / GEO 报告',
    defaultPath,
    filters: [{ name: format === 'json' ? 'JSON 报告' : 'HTML 报告', extensions: [format] }],
  })
  if (result.canceled || !result.filePath) return { exported: false }

  const content = format === 'json' ? JSON.stringify(report, null, 2) : reportToHtml(report)
  await writeFile(result.filePath, content, 'utf8')
  return { exported: true, path: result.filePath }
}
