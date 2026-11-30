import { describe, expect, it } from 'vitest'
import { checkRobotsAccess } from './crawl-files.js'

describe('robots.txt 规则', () => {
  it('默认允许未匹配页面', () => {
    expect(checkRobotsAccess('User-agent: *\nDisallow: /admin/', 'https://example.com/about')).toMatchObject({ allows: true, matchedRule: null })
  })

  it('支持通配符并允许更具体的 Allow 规则', () => {
    const text = 'User-agent: *\nDisallow: /private/*\nAllow: /private/public'
    expect(checkRobotsAccess(text, 'https://example.com/private/secret').allows).toBe(false)
    expect(checkRobotsAccess(text, 'https://example.com/private/public').allows).toBe(true)
  })

  it('优先使用 JunYueSEO 用户组', () => {
    const text = 'User-agent: *\nDisallow: /\n\nUser-agent: JunYueSEO\nAllow: /'
    expect(checkRobotsAccess(text, 'https://example.com/').allows).toBe(true)
  })

  it('提取 Sitemap 声明', () => {
    expect(checkRobotsAccess('Sitemap: https://example.com/sitemap.xml', 'https://example.com/').sitemaps).toEqual(['https://example.com/sitemap.xml'])
  })

  it('按指定 User-Agent 区分搜索与训练爬虫权限', () => {
    const text = 'User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /'
    expect(checkRobotsAccess(text, 'https://example.com/', 'OAI-SearchBot').allows).toBe(true)
    expect(checkRobotsAccess(text, 'https://example.com/', 'GPTBot').allows).toBe(false)
  })
})
