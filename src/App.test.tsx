import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { sampleReport } from './test/fixtures'
import type { AuthUser } from '../shared/types'

const sampleUser: AuthUser = {
  userId: '1',
  username: 'admin',
  nickname: '管理员',
  tenantId: '1',
  tenantName: '君越科技',
  roles: ['admin'],
  permissions: [],
}

function installDesktop() {
  window.seoDesktop = {
    login: vi.fn().mockResolvedValue(sampleUser),
    register: vi.fn().mockResolvedValue(sampleUser),
    getSession: vi.fn().mockResolvedValue(sampleUser),
    logout: vi.fn().mockResolvedValue(undefined),
    scan: vi.fn().mockResolvedValue(sampleReport()),
    queryTrends: vi.fn().mockResolvedValue({ provider: 'google', series: [], summaries: [], errors: [] }),
    getSettings: vi.fn().mockResolvedValue({ serpApiKey: '', baiduId: '', baiduKey: '' }),
    saveSettings: vi.fn().mockResolvedValue({ savedAt: '2026-11-27T01:00:00.000Z' }),
    exportReport: vi.fn().mockResolvedValue({ exported: false }),
  }
}

async function renderAuthenticatedApp() {
  render(<App />)
  await screen.findByRole('navigation', { name: '主导航' })
}

const registrationValues = {
  '企业名称': '君悦测试科技',
  '用户名': 'junyue2026',
  '密码': 'Abc12345!',
  '确认密码': 'Abc12345!',
  '邮箱': 'test@example.com',
  '手机号': '13800138000',
}

async function renderRegistrationForm() {
  if (window.seoDesktop) window.seoDesktop.getSession = vi.fn().mockResolvedValue(null)
  render(<App />)
  await screen.findByRole('heading', { name: '登录工作空间' })
  fireEvent.click(screen.getByRole('button', { name: '创建站点' }))
  await screen.findByRole('heading', { name: '创建您的站点' })
}

function fillRegistrationForm() {
  for (const [label, value] of Object.entries(registrationValues)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }
}

describe('桌面应用主流程', () => {
  beforeEach(() => {
    installDesktop()
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })
  })

  it('输入网址后展示真实扫描报告并写入历史', async () => {
    await renderAuthenticatedApp()
    fireEvent.change(screen.getByLabelText('目标网址'), { target: { value: 'https://example.com/' } })
    fireEvent.click(screen.getByRole('button', { name: '开始检测' }))
    expect(await screen.findByRole('heading', { name: 'SEO + GEO 健康报告' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'GEO 评分 86 分，B 级' })).toBeInTheDocument()
    expect(screen.getByText('生成式引擎优化就绪度')).toBeInTheDocument()
    expect(screen.getByText('https://example.com/')).toBeInTheDocument()
    expect(window.seoDesktop?.scan).toHaveBeenCalledWith({ url: 'https://example.com/' })
    fireEvent.click(within(screen.getByRole('navigation', { name: '主导航' })).getByRole('button', { name: '历史报告' }))
    expect(await screen.findByText('Example Domain - 学习 SEO 的最佳示例')).toBeInTheDocument()
  })

  it('空网址显示校验错误且不发起扫描', async () => {
    await renderAuthenticatedApp()
    fireEvent.click(screen.getByRole('button', { name: '开始检测' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('请输入需要检测的网址')
    expect(window.seoDesktop?.scan).not.toHaveBeenCalled()
  })

  it('数据源设置可保存并反馈成功', async () => {
    await renderAuthenticatedApp()
    fireEvent.click(within(screen.getByRole('navigation', { name: '主导航' })).getByRole('button', { name: '数据源设置' }))
    const input = await screen.findByLabelText('SerpApi 密钥')
    fireEvent.change(input, { target: { value: 'secret-key' } })
    fireEvent.click(screen.getByRole('button', { name: '保存数据源配置' }))
    expect(await screen.findByRole('status')).toHaveTextContent('已安全保存')
    expect(window.seoDesktop?.saveSettings).toHaveBeenCalledWith({ serpApiKey: 'secret-key', baiduId: '', baiduKey: '' })
  })

  it('百度指数说明链接随数据源切换', async () => {
    await renderAuthenticatedApp()
    fireEvent.click(within(screen.getByRole('navigation', { name: '主导航' })).getByRole('button', { name: '关键词趋势' }))
    fireEvent.click(screen.getByRole('button', { name: '百度指数' }))
    expect(await screen.findByRole('link', { name: '查看百度指数数据源说明' })).toHaveAttribute('href', 'https://cn.apihz.cn/api/wangzhan/bdzs.php')
    expect(screen.getByText(/不合成走势曲线/)).toBeInTheDocument()
  })

  it('主题切换会更新根节点类名', async () => {
    await renderAuthenticatedApp()
    fireEvent.click(screen.getByRole('button', { name: '切换到深色模式' }))
    expect(document.documentElement).toHaveClass('dark')
  })

  it('建站优化页提供真实官网咨询入口', async () => {
    await renderAuthenticatedApp()
    fireEvent.click(within(screen.getByRole('navigation', { name: '主导航' })).getByRole('button', { name: '建站优化' }))
    expect(screen.getByRole('heading', { name: '把诊断结果，变成下一步增长行动。' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '提交优化需求' })).toHaveAttribute('href', 'https://junyuehub.com/site/contact')
    expect(screen.getByText(/不在工具中预设价格或交期/)).toBeInTheDocument()
  })

  it('报告默认使用表格，完整诊断详情按需打开', async () => {
    await renderAuthenticatedApp()
    fireEvent.change(screen.getByLabelText('目标网址'), { target: { value: 'https://example.com/' } })
    fireEvent.click(screen.getByRole('button', { name: '开始检测' }))
    expect(await screen.findByRole('table', { name: 'SEO 与 GEO 检查明细' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '完整诊断详情' }))
    expect(await screen.findByRole('dialog', { name: '完整诊断详情' })).toHaveTextContent('搜索结果预览')
    expect(document.body.style.overflow).toBe('hidden')
    fireEvent.click(screen.getByRole('button', { name: '关闭完整诊断详情' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.body.style.overflow).not.toBe('hidden')
  })

  it('未登录时显示登录页，验证成功后进入工作空间', async () => {
    if (window.seoDesktop) window.seoDesktop.getSession = vi.fn().mockResolvedValue(null)
    render(<App />)
    expect(await screen.findByRole('heading', { name: '登录工作空间' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('用户名'), { target: { value: ' admin ' } })
    fireEvent.change(screen.getByLabelText('密码'), { target: { value: 'secret123' } })
    fireEvent.click(screen.getByRole('button', { name: '登录工作空间' }))
    expect(await screen.findByRole('navigation', { name: '主导航' })).toBeInTheDocument()
    expect(window.seoDesktop?.login).toHaveBeenCalledWith({ username: 'admin', password: 'secret123' })
    expect(screen.getByText('管理员')).toBeInTheDocument()
  })

  it('登录失败显示 CMS 返回的错误', async () => {
    if (window.seoDesktop) {
      window.seoDesktop.getSession = vi.fn().mockResolvedValue(null)
      window.seoDesktop.login = vi.fn().mockRejectedValue(new Error('用户名或密码错误'))
    }
    render(<App />)
    await screen.findByRole('heading', { name: '登录工作空间' })
    fireEvent.change(screen.getByLabelText('用户名'), { target: { value: 'admin' } })
    fireEvent.change(screen.getByLabelText('密码'), { target: { value: 'wrong123' } })
    fireEvent.click(screen.getByRole('button', { name: '登录工作空间' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('用户名或密码错误')
    expect(screen.queryByRole('navigation', { name: '主导航' })).not.toBeInTheDocument()
  })

  it('注册成功后自动进入工作空间并保存 CMS 会话', async () => {
    await renderRegistrationForm()
    fillRegistrationForm()
    fireEvent.click(screen.getByRole('checkbox', { name: /我已阅读并同意/ }))
    fireEvent.click(screen.getByRole('button', { name: '立即注册并进入' }))

    expect(await screen.findByRole('navigation', { name: '主导航' })).toBeInTheDocument()
    expect(window.seoDesktop?.register).toHaveBeenCalledWith({
      tenantName: '君悦测试科技',
      username: 'junyue2026',
      password: 'Abc12345!',
      confirmPassword: 'Abc12345!',
      email: 'test@example.com',
      phone: '13800138000',
      agreeTerms: true,
    })
    expect(window.seoDesktop?.login).not.toHaveBeenCalled()
  })

  it('注册用户名不符合 PC 端规则时显示错误且不请求', async () => {
    await renderRegistrationForm()
    fillRegistrationForm()
    fireEvent.change(screen.getByLabelText('用户名'), { target: { value: 'noah.pu' } })
    fireEvent.click(screen.getByRole('checkbox', { name: /我已阅读并同意/ }))
    fireEvent.click(screen.getByRole('button', { name: '立即注册并进入' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('用户名须字母开头、包含数字、仅限字母和数字，长度 8-20 位')
    expect(window.seoDesktop?.register).not.toHaveBeenCalled()
  })

  it('注册前必须同意服务协议和隐私政策', async () => {
    await renderRegistrationForm()
    fillRegistrationForm()
    fireEvent.click(screen.getByRole('button', { name: '立即注册并进入' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('请先同意服务协议和隐私政策')
    expect(window.seoDesktop?.register).not.toHaveBeenCalled()
  })

  it('注册失败时显示 CMS 返回的错误', async () => {
    if (window.seoDesktop) window.seoDesktop.register = vi.fn().mockRejectedValue(new Error('公司名称已存在，请更换'))
    await renderRegistrationForm()
    fillRegistrationForm()
    fireEvent.click(screen.getByRole('checkbox', { name: /我已阅读并同意/ }))
    fireEvent.click(screen.getByRole('button', { name: '立即注册并进入' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('公司名称已存在，请更换')
    expect(screen.queryByRole('navigation', { name: '主导航' })).not.toBeInTheDocument()
  })

  it('退出登录后返回登录页并清空当前报告', async () => {
    await renderAuthenticatedApp()
    fireEvent.click(screen.getByRole('button', { name: '退出登录' }))
    expect(await screen.findByRole('heading', { name: '登录工作空间' })).toBeInTheDocument()
    expect(window.seoDesktop?.logout).toHaveBeenCalledOnce()
    expect(screen.queryByRole('navigation', { name: '主导航' })).not.toBeInTheDocument()
  })

  it('浏览器预览提示使用桌面版且禁止登录', async () => {
    delete window.seoDesktop
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('浏览器预览无法登录')
    expect(screen.getByRole('button', { name: '登录工作空间' })).toBeDisabled()
  })
})
