import type { DesktopApi } from '../../shared/types'

export function isDesktop(): boolean {
  return Boolean(window.seoDesktop)
}

export function getDesktopApi(): DesktopApi {
  if (!window.seoDesktop) throw new Error('请使用 JunYue SEO 桌面版运行扫描和关键词查询')
  return window.seoDesktop
}

export function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : '操作失败，请稍后重试'
  return message.replace(/^Error invoking remote method '[^']+':\s*/, '')
}
