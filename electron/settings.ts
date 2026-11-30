import { app, safeStorage } from 'electron'
import { readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { AppSettings } from '../shared/types.js'

interface StoredSettings {
  version: 1
  encrypted: Partial<Record<keyof AppSettings, string>>
}

const emptySettings = (): AppSettings => ({
  serpApiKey: '',
  baiduId: '',
  baiduKey: '',
})

function settingsPath(): string {
  return path.join(app.getPath('userData'), 'settings.json')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function decryptValue(value: string): string {
  return safeStorage.decryptString(Buffer.from(value, 'base64'))
}

function encryptValue(value: string): string {
  return safeStorage.encryptString(value).toString('base64')
}

function sanitizeSettings(settings: AppSettings): AppSettings {
  const result = emptySettings()
  for (const key of Object.keys(result) as Array<keyof AppSettings>) {
    const value = settings[key]
    if (typeof value !== 'string') continue
    if (value.length > 512) throw new Error('密钥或账号长度不能超过 512 个字符')
    result[key] = value.trim()
  }
  return result
}

export async function getSettings(): Promise<AppSettings> {
  let raw: string
  try {
    raw = await readFile(settingsPath(), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return emptySettings()
    throw error
  }

  const parsed: unknown = JSON.parse(raw)
  if (!isRecord(parsed) || parsed.version !== 1 || !isRecord(parsed.encrypted)) {
    throw new Error('本地设置文件格式无效，请重新保存数据源配置')
  }

  const result = emptySettings()
  for (const key of Object.keys(result) as Array<keyof AppSettings>) {
    const encrypted = parsed.encrypted[key]
    if (typeof encrypted === 'string' && encrypted.length > 0) {
      result[key] = decryptValue(encrypted)
    }
  }
  return result
}

export async function saveSettings(input: AppSettings): Promise<{ savedAt: string }> {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('当前系统无法安全保存密钥，请升级操作系统或使用桌面版运行')
  }

  const settings = sanitizeSettings(input)
  const encrypted: StoredSettings['encrypted'] = {}
  for (const key of Object.keys(settings) as Array<keyof AppSettings>) {
    if (settings[key].length > 0) encrypted[key] = encryptValue(settings[key])
  }

  const filePath = settingsPath()
  const tempPath = `${filePath}.tmp`
  await writeFile(tempPath, JSON.stringify({ version: 1, encrypted }, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  })
  await rename(tempPath, filePath)
  return { savedAt: new Date().toISOString() }
}
