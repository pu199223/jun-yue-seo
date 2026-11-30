import { describe, expect, it } from 'vitest'
import { parsePage } from './parser.js'

const context = {
  requestedUrl: 'https://example.com/',
  finalUrl: 'https://example.com/',
  statusCode: 200,
  statusText: 'OK',
  redirectChain: [],
  responseTimeMs: 120,
  bodyBytes: 0,
  headers: { 'content-type': 'text/html; charset=utf-8' },
}

describe('HTML SEO 解析', () => {
  it('提取标题、描述、H1、图片和链接', () => {
    const html = Buffer.from(`<!doctype html><html lang="zh-CN"><head><title>SEO 测试页面</title><meta name="description" content="页面描述"><link rel="canonical" href="https://example.com/"><meta name="viewport" content="width=device-width"></head><body><h1>主标题</h1><h2>章节</h2><p>这是用于统计的正文内容 with enough words.</p><img src="a.png"><img src="b.png" alt="描述"><a href="/about">关于</a><a href="https://other.com">外部</a></body></html>`)
    const result = parsePage(html, context)
    expect(result.title).toBe('SEO 测试页面')
    expect(result.description).toBe('页面描述')
    expect(result.lang).toBe('zh-CN')
    expect(result.h1).toEqual(['主标题'])
    expect(result.headings).toEqual([{ level: 1, text: '主标题' }, { level: 2, text: '章节' }])
    expect(result.imageCount).toBe(2)
    expect(result.imagesMissingAlt).toBe(1)
    expect(result.internalLinkCount).toBe(1)
    expect(result.externalLinkCount).toBe(1)
  })

  it('解析 Open Graph 和有效 JSON-LD，并记录无效结构化数据', () => {
    const html = Buffer.from(`<html><head><meta property="og:title" content="分享标题"><meta property="og:image" content="https://example.com/a.png"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Example"}</script><script type="application/ld+json">{invalid}</script></head><body><h1>标题</h1></body></html>`)
    const result = parsePage(html, context)
    expect(result.openGraph['og:title']).toBe('分享标题')
    expect(result.twitterCard).toBe('summary_large_image')
    expect(result.structuredDataCount).toBe(1)
    expect(result.structuredDataInvalidCount).toBe(1)
    expect(result.schemaTypes).toEqual(['WebSite'])
  })

  it('中文按字统计，英文按词统计，并排除脚本正文', () => {
    const html = Buffer.from('<html><body><h1>标题</h1><script>hidden script words</script><p>搜索引擎优化 search engine optimization</p></body></html>')
    const result = parsePage(html, context)
    expect(result.wordCount).toBe(11)
  })

  it('提取 GEO 所需的作者、时效、问题标题和答案结构信号', () => {
    const answer = '这是一个用于验证直接答案前置的完整段落，它应该被生成式搜索引擎理解和摘录。'.repeat(2)
    const html = Buffer.from(`<html><head><meta property="article:published_time" content="2026-11-20T08:00:00+08:00"><meta property="article:modified_time" content="2026-11-26T10:00:00+08:00"><script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","author":{"@type":"Person","name":"测试作者"}}</script></head><body><article><h1>标题</h1><h2>如何开始？</h2><h3>为什么重要？</h3><p>${answer}</p><ul><li>要点一</li></ul><table><tr><td>参数</td></tr></table></article></body></html>`)
    const result = parsePage(html, context)
    expect(result.author).toBe('测试作者')
    expect(result.publishedTime).toBe('2026-11-20T08:00:00+08:00')
    expect(result.modifiedTime).toBe('2026-11-26T10:00:00+08:00')
    expect(result.questionHeadingCount).toBe(2)
    expect(result.answerParagraphWords).toBeGreaterThanOrEqual(30)
    expect(result.answerParagraphIndex).toBe(0)
    expect(result.listCount).toBe(1)
    expect(result.tableCount).toBe(1)
  })
})
