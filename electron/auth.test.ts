import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '../shared/types.js'

const mocks = vi.hoisted(() => ({
  userData: '',
  encryptString: vi.fn((value: string) => Buffer.from(`encrypted:${value}`)),
  decryptString: vi.fn((value: Buffer) => value.toString().replace(/^encrypted:/, '')),
  isEncryptionAvailable: vi.fn(() => true),
}))

vi.mock('electron', () => ({
  app: { getPath: () => mocks.userData },
  safeStorage: {
    encryptString: mocks.encryptString,
    decryptString: mocks.decryptString,
    isEncryptionAvailable: mocks.isEncryptionAvailable,
  },
}))

import { getSession, login, logout, register, requireAuth } from './auth.js'
import type { RegisterRequest } from '../shared/types.js'

const user: AuthUser = {
  userId: '1',
  username: 'admin',
  nickname: '管理员',
  tenantId: '1',
  tenantName: '君越科技',
  roles: ['admin'],
  permissions: ['content:view'],
}

const registrationInput: RegisterRequest = {
  tenantName: '君越测试科技',
  username: 'junyue2026',
  password: 'Abc12345!',
  confirmPassword: 'Abc12345!',
  email: 'test@example.com',
  phone: '13800138000',
  agreeTerms: true,
}

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function loginResponse() {
  return response({ code: 200, data: { token: 'cms-token', expires: 3600, userId: 1, username: 'admin' } })
}

function meResponse() {
  return response({ code: 200, data: { ...user, userId: 1, tenantId: 1 } })
}

describe('CMS 桌面认证', () => {
  beforeEach(async () => {
    mocks.userData = await mkdtemp(path.join(os.tmpdir(), 'junyue-seo-auth-'))
    mocks.encryptString.mockClear()
    mocks.decryptString.mockClear()
    mocks.isEncryptionAvailable.mockReturnValue(true)
    vi.stubEnv('JUNYUE_CMS_API_URL', 'https://cms.example.com/api')
  })

  afterEach(async () => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    await rm(mocks.userData, { recursive: true, force: true })
  })

  it('登录成功后会验证用户信息并加密保存令牌', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(loginResponse())
      .mockResolvedValueOnce(meResponse())
    vi.stubGlobal('fetch', fetchMock)

    await expect(login({ username: ' admin ', password: 'secret123' })).resolves.toEqual(user)
    expect(fetchMock).toHaveBeenNthCalledWith(1, 'https://cms.example.com/api/auth/login', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ username: 'admin', password: 'secret123' }),
    }))
    expect(fetchMock).toHaveBeenNthCalledWith(2, 'https://cms.example.com/api/auth/me', expect.objectContaining({
      headers: expect.objectContaining({ authorization: 'Bearer cms-token', 'x-api-version': 'v1' }),
    }))

    const stored = await readFile(path.join(mocks.userData, 'auth.json'), 'utf8')
    expect(stored).toContain('encryptedToken')
    expect(stored).not.toContain('cms-token')
    expect(stored).not.toContain('secret123')
    await expect(requireAuth()).resolves.toBe('cms-token')
  })

  it('注册成功后直接使用返回令牌建立会话，不重复登录', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(loginResponse())
      .mockResolvedValueOnce(meResponse())
    vi.stubGlobal('fetch', fetchMock)

    await expect(register({ ...registrationInput, tenantName: ' 君越测试科技 ', email: ' test@example.com ' })).resolves.toEqual(user)
    expect(fetchMock).toHaveBeenNthCalledWith(1, 'https://cms.example.com/api/auth/register', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify(registrationInput),
    }))
    expect(fetchMock).toHaveBeenNthCalledWith(2, 'https://cms.example.com/api/auth/me', expect.objectContaining({
      headers: expect.objectContaining({ authorization: 'Bearer cms-token' }),
    }))
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const stored = await readFile(path.join(mocks.userData, 'auth.json'), 'utf8')
    expect(stored).not.toContain('Abc12345!')
    expect(stored).not.toContain('cms-token')
  })

  it('注册密码保留首尾空格并原样传递', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(loginResponse())
      .mockResolvedValueOnce(meResponse())
    vi.stubGlobal('fetch', fetchMock)
    const input = { ...registrationInput, password: ' Abc12345! ', confirmPassword: ' Abc12345! ' }

    await register(input)
    expect(fetchMock).toHaveBeenNthCalledWith(1, 'https://cms.example.com/api/auth/register', expect.objectContaining({
      body: JSON.stringify(input),
    }))
  })

  it('注册密码不符合后端复杂度规则时不发起请求', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(register({ ...registrationInput, password: 'abc12345', confirmPassword: 'abc12345' }))
      .rejects.toThrow('密码须包含大写字母、小写字母、数字和特殊字符')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('未同意协议时不发起注册请求', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(register({ ...registrationInput, agreeTerms: false })).rejects.toThrow('请先同意服务协议和隐私政策')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('CMS 拒绝注册时不会写入本地会话', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ code: 2011, message: '公司名称已存在，请更换' })))
    await expect(register(registrationInput)).rejects.toThrow('公司名称已存在，请更换')
    await expect(readFile(path.join(mocks.userData, 'auth.json'), 'utf8')).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('CMS 拒绝登录时不会写入本地会话', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ code: 2011, message: '用户名或密码错误' })))
    await expect(login({ username: 'admin', password: 'wrong123' })).rejects.toThrow('用户名或密码错误')
    await expect(readFile(path.join(mocks.userData, 'auth.json'), 'utf8')).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('启动时通过当前用户接口恢复有效会话', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(loginResponse())
      .mockResolvedValueOnce(meResponse())
      .mockResolvedValueOnce(meResponse())
    vi.stubGlobal('fetch', fetchMock)

    await login({ username: 'admin', password: 'secret123' })
    await expect(getSession()).resolves.toEqual(user)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('当前用户接口返回 401 时清除失效会话', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(loginResponse())
      .mockResolvedValueOnce(meResponse())
      .mockResolvedValueOnce(response({ code: 401, message: '未登录或登录已过期' }, 401))
    vi.stubGlobal('fetch', fetchMock)

    await login({ username: 'admin', password: 'secret123' })
    await expect(getSession()).resolves.toBeNull()
    await expect(readFile(path.join(mocks.userData, 'auth.json'), 'utf8')).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('远端登出失败仍会清除本地登录状态', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(loginResponse())
      .mockResolvedValueOnce(meResponse())
      .mockRejectedValueOnce(new Error('network unavailable'))
    vi.stubGlobal('fetch', fetchMock)

    await login({ username: 'admin', password: 'secret123' })
    await expect(logout()).resolves.toBeUndefined()
    await expect(readFile(path.join(mocks.userData, 'auth.json'), 'utf8')).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('没有本地会话时拒绝访问受保护功能', async () => {
    await expect(requireAuth()).rejects.toThrow('请先登录 CMS 账号')
  })

  it('本地会话文件损坏时安全清除并要求重新登录', async () => {
    const authPath = path.join(mocks.userData, 'auth.json')
    await writeFile(authPath, '{broken-json', 'utf8')
    await expect(getSession()).resolves.toBeNull()
    await expect(readFile(authPath, 'utf8')).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(requireAuth()).rejects.toThrow('请先登录 CMS 账号')
  })

  it('密码长度不符合 CMS 规则时不发起请求', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    await expect(login({ username: 'admin', password: '123' })).rejects.toThrow('密码长度须为 6-50 个字符')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
