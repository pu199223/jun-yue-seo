import type { RegisterRequest } from './types.js'

const USERNAME_PATTERN = /^(?=.*\d)[A-Za-z][A-Za-z0-9]{7,19}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^1[3-9]\d{9}$/
const PASSWORD_SPECIAL_CHARACTERS = new Set("!@#$%^&*()_+-=[]{}|;':\",./<>?")

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requiredString(value: unknown, label: string, trim = true): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`请输入${label}`)
  return trim ? value.trim() : value
}

function optionalString(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') throw new Error('注册信息格式无效')
  return value.trim() || undefined
}

export function validateRegistration(value: unknown): RegisterRequest {
  if (!isRecord(value)) throw new Error('注册信息格式无效')
  if (value.agreeTerms !== true) throw new Error('请先同意服务协议和隐私政策')

  const tenantName = requiredString(value.tenantName, '企业名称')
  if (tenantName.length > 100) throw new Error('企业名称不能超过 100 个字符')

  const username = requiredString(value.username, '用户名')
  if (!USERNAME_PATTERN.test(username)) {
    throw new Error('用户名须字母开头、包含数字、仅限字母和数字，长度 8-20 位')
  }

  const password = requiredString(value.password, '密码', false)
  if (password.length < 8 || password.length > 50) throw new Error('密码长度须为 8-50 个字符')
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)
    || !Array.from(password).some((character) => PASSWORD_SPECIAL_CHARACTERS.has(character))) {
    throw new Error('密码须包含大写字母、小写字母、数字和特殊字符')
  }

  const confirmPassword = requiredString(value.confirmPassword, '确认密码', false)
  if (password !== confirmPassword) throw new Error('两次输入的密码不一致')

  const email = optionalString(value.email)
  if (email && !EMAIL_PATTERN.test(email)) throw new Error('邮箱格式不正确')
  const phone = optionalString(value.phone)
  if (phone && !PHONE_PATTERN.test(phone)) throw new Error('手机号格式不正确')

  return {
    tenantName,
    username,
    password,
    confirmPassword,
    ...(email ? { email } : {}),
    ...(phone ? { phone } : {}),
    agreeTerms: true,
  }
}
