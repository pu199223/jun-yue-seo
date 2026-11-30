import { app, safeStorage } from 'electron'
import { readFile, rename, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { AuthUser, LoginRequest, RegisterRequest } from '../shared/types.js'
import { validateRegistration } from '../shared/registration.js'

interface StoredSession {
  version: 1
  encryptedToken: string
  expiresAt: number
}

interface CmsResult<T> {
  code: number
  message?: string
  data?: T
}

interface LoginData {
  token?: unknown
  expires?: unknown
}

class CmsRequestError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message)
    this.name = 'CmsRequestError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function sessionPath(): string {
  return path.join(app.getPath('userData'), 'auth.json')
}

function cmsApiBase(): string {
  const value = (process.env.JUNYUE_CMS_API_URL ?? 'https://www.junyuehub.com/api').trim().replace(/\/+$/, '')
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error('CMS 接口地址配置无效')
  }
  const localDevelopment = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)
  if (url.protocol !== 'https:' && !localDevelopment) {
    throw new Error('CMS 登录接口必须使用 HTTPS')
  }
  return value
}

function authHeaders(token?: string): Record<string, string> {
  return {
    accept: 'application/json',
    'accept-language': 'zh-CN',
    'x-api-version': 'v1',
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  }
}

async function cmsRequest<T>(route: string, options: { method?: string; token?: string; body?: unknown } = {}): Promise<T> {
  const hasBody = options.body !== undefined
  let response: Response
  try {
    response = await fetch(`${cmsApiBase()}${route}`, {
      method: options.method ?? 'GET',
      headers: {
        ...authHeaders(options.token),
        ...(hasBody ? { 'content-type': 'application/json' } : {}),
      },
      ...(hasBody ? { body: JSON.stringify(options.body) } : {}),
      redirect: 'error',
      signal: AbortSignal.timeout(20_000),
    })
  } catch (error) {
    if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      throw new Error('连接 CMS 超时，请检查网络后重试')
    }
    throw new Error('无法连接 CMS，请检查网络或接口地址后重试')
  }

  let payload: CmsResult<T> | null = null
  try {
    payload = JSON.parse(await response.text()) as CmsResult<T>
  } catch {
    payload = null
  }

  if (response.status === 401 || payload?.code === 401) {
    throw new CmsRequestError('登录状态已失效，请重新登录', 401)
  }
  if (!response.ok || !payload || payload.code !== 200) {
    const message = payload?.message || `CMS 请求失败（HTTP ${response.status}）`
    throw new CmsRequestError(message, response.status)
  }
  return payload.data as T
}

function asString(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return undefined
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function normalizeUser(value: unknown): AuthUser {
  if (!isRecord(value)) throw new Error('CMS 用户信息格式无效')
  const userId = asString(value.userId)
  const username = asString(value.username)
  if (!userId || !username) throw new Error('CMS 用户信息格式无效')
  return {
    userId,
    username,
    nickname: asString(value.nickname) ?? '',
    avatar: asString(value.avatar),
    email: asString(value.email),
    phone: asString(value.phone),
    tenantId: asString(value.tenantId),
    tenantName: asString(value.tenantName),
    roles: asStringArray(value.roles),
    permissions: asStringArray(value.permissions),
    planName: asString(value.planName),
    websiteUrl: asString(value.websiteUrl),
  }
}

async function readStoredSession(): Promise<StoredSession | null> {
  let raw: string
  try {
    raw = await readFile(sessionPath(), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }

  const parsed: unknown = JSON.parse(raw)
  if (!isRecord(parsed) || parsed.version !== 1 || typeof parsed.encryptedToken !== 'string' || typeof parsed.expiresAt !== 'number') {
    throw new Error('本地登录信息格式无效')
  }
  return parsed as unknown as StoredSession
}

async function readToken(): Promise<string | null> {
  let session: StoredSession | null
  try {
    session = await readStoredSession()
  } catch {
    try {
      await clearSession()
    } catch {
      return null
    }
    return null
  }
  if (!session) return null
  try {
    return safeStorage.decryptString(Buffer.from(session.encryptedToken, 'base64'))
  } catch {
    await clearSession()
    return null
  }
}

async function saveSession(token: string, expiresAt: number): Promise<void> {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('当前系统无法安全保存登录状态，请升级操作系统或使用桌面版运行')
  }
  const filePath = sessionPath()
  const tempPath = `${filePath}.tmp`
  const stored: StoredSession = {
    version: 1,
    encryptedToken: safeStorage.encryptString(token).toString('base64'),
    expiresAt,
  }
  await writeFile(tempPath, JSON.stringify(stored, null, 2), { encoding: 'utf8', mode: 0o600 })
  await rename(tempPath, filePath)
}

async function clearSession(): Promise<void> {
  for (const filePath of [sessionPath(), `${sessionPath()}.tmp`]) {
    try {
      await unlink(filePath)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
  }
}

async function currentUser(token: string): Promise<AuthUser> {
  return normalizeUser(await cmsRequest<unknown>('/auth/me', { token }))
}

async function establishSession(data: LoginData): Promise<AuthUser> {
  const token = asString(data.token)
  if (!token) throw new Error('CMS 登录响应缺少令牌')
  const expires = Number(data.expires)
  const expiresAt = Number.isFinite(expires) && expires > 0 ? Date.now() + expires * 1000 : Date.now() + 30 * 24 * 60 * 60 * 1000

  try {
    await saveSession(token, expiresAt)
    return await currentUser(token)
  } catch (error) {
    await clearSession()
    throw error
  }
}

export async function login(input: LoginRequest): Promise<AuthUser> {
  const username = input.username.trim()
  const password = input.password
  if (!username) throw new Error('请输入用户名')
  if (username.length > 50) throw new Error('用户名不能超过 50 个字符')
  if (password.length < 6 || password.length > 50) throw new Error('密码长度须为 6-50 个字符')

  const data = await cmsRequest<LoginData>('/auth/login', {
    method: 'POST',
    body: { username, password },
  })
  return establishSession(data)
}

export async function register(input: RegisterRequest): Promise<AuthUser> {
  const request = validateRegistration(input)
  const data = await cmsRequest<LoginData>('/auth/register', {
    method: 'POST',
    body: request,
  })
  return establishSession(data)
}

export async function getSession(): Promise<AuthUser | null> {
  const token = await readToken()
  if (!token) return null
  try {
    return await currentUser(token)
  } catch (error) {
    if (error instanceof CmsRequestError && error.status === 401) {
      await clearSession()
      return null
    }
    throw error
  }
}

export async function logout(): Promise<void> {
  const token = await readToken()
  await clearSession()
  if (!token) return
  try {
    await cmsRequest<void>('/auth/logout', { method: 'POST', token })
  } catch {
    return
  }
}

export async function requireAuth(): Promise<string> {
  const token = await readToken()
  if (!token) throw new Error('请先登录 CMS 账号')
  return token
}
