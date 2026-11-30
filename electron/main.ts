import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from 'electron'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { scanUrl } from './scanner.js'
import { queryTrends } from './trends.js'
import { getSettings, saveSettings } from './settings.js'
import { getSession, login, logout, register, requireAuth } from './auth.js'
import { exportReport as saveReport } from './report-export.js'
import { createApplicationMenuTemplate } from './menu.js'
import type { AppSettings, SeoReport, TrendQueryRequest } from '../shared/types.js'

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const rendererUrl = process.env.ELECTRON_RENDERER_URL ?? 'http://127.0.0.1:5173'
const rendererFileUrl = pathToFileURL(path.join(currentDir, '../../dist/index.html')).href
let mainWindow: BrowserWindow | null = null

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requireTrustedSender(event: Electron.IpcMainInvokeEvent): void {
  if (!mainWindow || event.sender !== mainWindow.webContents) {
    throw new Error('拒绝来自未知窗口的桌面功能调用')
  }
}

function parseSettings(value: unknown): AppSettings {
  if (!isRecord(value)) throw new Error('设置数据格式无效')
  const result: AppSettings = { serpApiKey: '', baiduId: '', baiduKey: '' }
  for (const key of Object.keys(result) as Array<keyof AppSettings>) {
    if (typeof value[key] !== 'string') throw new Error('设置数据格式无效')
    result[key] = value[key]
  }
  return result
}

function parseTrendRequest(value: unknown): TrendQueryRequest {
  if (!isRecord(value)) throw new Error('关键词查询参数无效')
  if (value.provider !== 'google' && value.provider !== 'baidu') throw new Error('关键词数据源无效')
  if (!Array.isArray(value.keywords) || value.keywords.some((keyword) => typeof keyword !== 'string')) {
    throw new Error('关键词格式无效')
  }
  if (typeof value.geo !== 'string' || typeof value.dateRange !== 'string') throw new Error('关键词查询参数无效')
  return {
    provider: value.provider,
    keywords: value.keywords,
    geo: value.geo,
    dateRange: value.dateRange,
  }
}

function parseLoginRequest(value: unknown): { username: string; password: string } {
  if (!isRecord(value) || typeof value.username !== 'string' || typeof value.password !== 'string') {
    throw new Error('请输入用户名和密码')
  }
  return { username: value.username, password: value.password }
}

function registerIpc(): void {
  ipcMain.handle('auth:login', async (event, value) => {
    requireTrustedSender(event)
    return login(parseLoginRequest(value))
  })

  ipcMain.handle('auth:register', async (event, value) => {
    requireTrustedSender(event)
    return register(value)
  })

  ipcMain.handle('auth:session', async (event) => {
    requireTrustedSender(event)
    return getSession()
  })

  ipcMain.handle('auth:logout', async (event) => {
    requireTrustedSender(event)
    return logout()
  })

  ipcMain.handle('seo:scan', async (event, value) => {
    requireTrustedSender(event)
    await requireAuth()
    if (!isRecord(value) || typeof value.url !== 'string') throw new Error('请输入有效网址')
    return scanUrl(value.url)
  })

  ipcMain.handle('trends:query', async (event, value) => {
    requireTrustedSender(event)
    await requireAuth()
    return queryTrends(parseTrendRequest(value))
  })

  ipcMain.handle('settings:get', async (event) => {
    requireTrustedSender(event)
    await requireAuth()
    return getSettings()
  })

  ipcMain.handle('settings:save', async (event, value) => {
    requireTrustedSender(event)
    await requireAuth()
    return saveSettings(parseSettings(value))
  })

  ipcMain.handle('report:export', async (event, value) => {
    requireTrustedSender(event)
    await requireAuth()
    if (!isRecord(value) || (value.format !== 'json' && value.format !== 'html') || !isRecord(value.report)) {
      throw new Error('导出参数无效')
    }
    return saveReport(value.report as unknown as SeoReport, value.format)
  })
}

function isRendererNavigation(url: string): boolean {
  if (process.env.ELECTRON_RENDERER_URL) {
    try {
      return new URL(url).origin === new URL(rendererUrl).origin
    } catch {
      return false
    }
  }
  return url.split('#')[0] === rendererFileUrl
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1080,
    minHeight: 720,
    show: false,
    backgroundColor: '#f4f7fb',
    title: 'JunYue SEO',
    icon: path.join(currentDir, '../../dist/logo.png'),
    webPreferences: {
      preload: path.join(currentDir, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: true,
    },
  })

  mainWindow.once('ready-to-show', () => mainWindow?.show())
  mainWindow.on('closed', () => {
    mainWindow = null
  })
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isRendererNavigation(url)) event.preventDefault()
  })
  mainWindow.webContents.on('will-attach-webview', (event) => event.preventDefault())

  if (process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(rendererUrl)
  } else {
    void mainWindow.loadFile(path.join(currentDir, '../../dist/index.html'))
  }
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })
  app.whenReady().then(() => {
    app.setAppUserModelId('cn.junyue.seo')
    registerIpc()
    Menu.setApplicationMenu(Menu.buildFromTemplate(createApplicationMenuTemplate({
      openExternal: (url) => { void shell.openExternal(url) },
      showAbout: () => {
        const options = {
          type: 'info' as const,
          title: '关于 JunYue SEO',
          message: 'JunYue SEO 商业诊断工作空间',
          detail: `版本 ${app.getVersion()}\n提供页面 SEO / GEO 诊断、关键词趋势与建站优化咨询入口。`,
          buttons: ['确定'],
        }
        const aboutWindow = BrowserWindow.getFocusedWindow() ?? mainWindow
        if (aboutWindow) void dialog.showMessageBox(aboutWindow, options)
        else void dialog.showMessageBox(options)
      },
    })))
    app.on('web-contents-created', (_event, contents) => {
      contents.session.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false))
      contents.session.setPermissionCheckHandler(() => false)
    })
    createWindow()
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
