import { describe, expect, it, vi } from 'vitest'
import type { MenuItemConstructorOptions } from 'electron'
import { createApplicationMenuTemplate } from './menu.js'

function getSubmenu(template: MenuItemConstructorOptions[], label: string) {
  const item = template.find((entry) => entry.label === label)
  if (!item || !Array.isArray(item.submenu)) throw new Error(`未找到菜单：${label}`)
  return item.submenu
}

describe('桌面应用中文菜单', () => {
  it('顶部菜单与常用操作全部使用中文标签', () => {
    const template = createApplicationMenuTemplate({ openExternal: vi.fn(), showAbout: vi.fn() })
    expect(template.map((item) => item.label)).toEqual(['文件', '编辑', '视图', '窗口', '帮助'])
    expect(getSubmenu(template, '编辑').map((item) => item.label)).toEqual(['撤销', '重做', undefined, '剪切', '复制', '粘贴', '全选'])
    expect(getSubmenu(template, '视图').some((item) => item.role === 'toggleDevTools')).toBe(true)
  })

  it('帮助菜单打开真实官网联系页', () => {
    const openExternal = vi.fn()
    const template = createApplicationMenuTemplate({ openExternal, showAbout: vi.fn() })
    const contact = getSubmenu(template, '帮助').find((item) => item.label === '建站优化与联系我们')
    expect(contact?.click).toBeTypeOf('function')
    ;(contact?.click as () => void)()
    expect(openExternal).toHaveBeenCalledWith('https://junyuehub.com/site/contact')
  })
})
