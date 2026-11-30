import { spawn } from 'node:child_process'

const url = process.env.VITE_DEV_SERVER_URL ?? 'http://127.0.0.1:5173'

async function waitForRenderer() {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // Vite is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`Vite 开发服务器未启动：${url}`)
}

await waitForRenderer()

const child = spawn(process.execPath, ['.'], {
  cwd: process.cwd(),
  env: { ...process.env, VITE_DEV_SERVER_URL: url, ELECTRON_RENDERER_URL: url },
  stdio: 'inherit',
})

child.on('exit', (code) => {
  process.exitCode = code ?? 0
})
