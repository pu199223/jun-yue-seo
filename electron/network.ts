import { lookup as dnsLookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import ipaddr from 'ipaddr.js'
import { Agent, fetch as undiciFetch } from 'undici'

export const MAX_RESPONSE_BYTES = 3 * 1024 * 1024

export interface FetchedResource {
  status: number
  statusText: string
  headers: Record<string, string>
  body: Buffer
  responseTimeMs: number
}

interface FetchOptions {
  timeoutMs?: number
  maxBytes?: number
  accept?: string
  userAgent?: string
}

function normalizeHostname(hostname: string): string {
  return hostname.replace(/^\[|\]$/g, '')
}

export function isPublicAddress(address: string): boolean {
  try {
    return ipaddr.parse(address).range() === 'unicast'
  } catch {
    return false
  }
}

function isBlockedHostname(hostname: string): boolean {
  const value = hostname.toLowerCase().replace(/\.$/, '')
  return value === 'localhost'
    || value.endsWith('.localhost')
    || value.endsWith('.local')
    || value.endsWith('.internal')
    || value.endsWith('.home.arpa')
}

export function normalizeUrl(input: string): URL {
  const trimmed = input.trim()
  if (trimmed.length === 0) throw new Error('请输入需要检测的网址')
  if (trimmed.length > 2048) throw new Error('网址长度不能超过 2048 个字符')

  const withProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  let url: URL
  try {
    url = new URL(withProtocol)
  } catch {
    throw new Error('网址格式无效，请输入完整的域名或页面地址')
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('仅支持 HTTP 和 HTTPS 网址')
  }
  if (url.username || url.password) throw new Error('网址中不能包含账号或密码')
  if (!url.hostname) throw new Error('网址缺少有效域名')
  if (url.port && !['80', '443', '8080', '8443'].includes(url.port)) {
    throw new Error('为保护本机与内网服务，仅允许常见公开端口')
  }
  url.hash = ''
  return url
}

export async function resolvePublicAddress(hostnameInput: string): Promise<{ address: string; family: number }> {
  const hostname = normalizeHostname(hostnameInput)
  if (isBlockedHostname(hostname)) throw new Error('不允许扫描本地域名或内网服务')

  if (isIP(hostname) > 0) {
    if (!isPublicAddress(hostname)) throw new Error('不允许扫描私有、保留或回环 IP 地址')
    return { address: hostname, family: isIP(hostname) }
  }

  let addresses: Array<{ address: string; family: number }>
  try {
    addresses = await dnsLookup(hostname, { all: true, verbatim: true })
  } catch {
    throw new Error(`无法解析域名：${hostname}`)
  }

  if (addresses.length === 0) throw new Error(`域名没有可用 IP 地址：${hostname}`)
  if (addresses.some((entry) => !isPublicAddress(entry.address))) {
    throw new Error('域名解析到私有、保留或回环地址，已阻止扫描')
  }
  return addresses[0]
}

function createPinnedAgent(address: string, family: number): Agent {
  return new Agent({
    connect: {
      lookup: (_hostname, options, callback) => {
        if (options.all) {
          callback(null, [{ address, family }])
        } else {
          callback(null, address, family)
        }
      },
    },
  })
}

export async function fetchResource(input: string | URL, options: FetchOptions = {}): Promise<FetchedResource> {
  const url = normalizeUrl(input.toString())
  const resolved = await resolvePublicAddress(url.hostname)
  const dispatcher = createPinnedAgent(resolved.address, resolved.family)
  const startedAt = performance.now()

  try {
    const response = await undiciFetch(url, {
      method: 'GET',
      redirect: 'manual',
      dispatcher,
      signal: AbortSignal.timeout(options.timeoutMs ?? 15_000),
      headers: {
        'user-agent': options.userAgent ?? 'JunYueSEO/1.0 (desktop audit)',
        accept: options.accept ?? 'text/html,application/xhtml+xml,text/plain,application/xml;q=0.9,*/*;q=0.5',
        'accept-encoding': 'identity',
      },
    })

    const declaredLength = Number(response.headers.get('content-length') ?? 0)
    const maxBytes = options.maxBytes ?? MAX_RESPONSE_BYTES
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      await response.body?.cancel()
      throw new Error(`响应体超过 ${Math.round(maxBytes / 1024 / 1024)} MB 限制`)
    }

    const chunks: Buffer[] = []
    let totalBytes = 0
    if (response.body) {
      for await (const chunk of response.body) {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
        totalBytes += buffer.length
        if (totalBytes > maxBytes) {
          await response.body.cancel()
          throw new Error(`响应体超过 ${Math.round(maxBytes / 1024 / 1024)} MB 限制`)
        }
        chunks.push(buffer)
      }
    }

    return {
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers),
      body: Buffer.concat(chunks),
      responseTimeMs: Math.round(performance.now() - startedAt),
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new Error('请求超时，目标网站未在限定时间内响应')
    }
    throw error
  } finally {
    await dispatcher.close()
  }
}
