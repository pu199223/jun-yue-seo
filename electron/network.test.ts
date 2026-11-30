import { describe, expect, it } from 'vitest'
import { isPublicAddress, normalizeUrl, resolvePublicAddress } from './network.js'

describe('URL 安全校验', () => {
  it('为无协议域名补全 HTTPS', () => {
    expect(normalizeUrl('example.com/path?q=1').toString()).toBe('https://example.com/path?q=1')
  })

  it('移除 fragment 并保留查询参数', () => {
    expect(normalizeUrl('https://example.com/#top').toString()).toBe('https://example.com/')
  })

  it.each(['file:///etc/passwd', 'ftp://example.com', 'javascript:alert(1)', 'http://user:pass@example.com'])('拒绝非法协议或凭证：%s', (value) => {
    expect(() => normalizeUrl(value)).toThrow()
  })

  it('拒绝空白输入', () => {
    expect(() => normalizeUrl('   ')).toThrow('请输入')
  })

  it('识别公网与敏感 IP', () => {
    expect(isPublicAddress('8.8.8.8')).toBe(true)
    expect(isPublicAddress('127.0.0.1')).toBe(false)
    expect(isPublicAddress('10.0.0.1')).toBe(false)
    expect(isPublicAddress('169.254.169.254')).toBe(false)
    expect(isPublicAddress('::1')).toBe(false)
    expect(isPublicAddress('not-an-ip')).toBe(false)
  })

  it('拒绝本地域名解析', async () => {
    await expect(resolvePublicAddress('localhost')).rejects.toThrow('不允许扫描本地域名')
  })
})
