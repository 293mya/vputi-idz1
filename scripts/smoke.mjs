import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

const port = 4174
const baseUrl = `http://127.0.0.1:${port}`
const appBase = process.env.GITHUB_ACTIONS ? '/vputi-idz1' : ''

if (!existsSync('dist/index.html')) {
  throw new Error('Нет production-сборки. Сначала выполните npm run build.')
}

const server = spawn(process.execPath, [
  'node_modules/vite/bin/vite.js',
  'preview',
  '--host', '127.0.0.1',
  '--port', String(port),
  '--strictPort',
], { stdio: 'ignore' })

async function waitForServer() {
  let lastError

  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}${appBase}/`)
      if (response.ok) return
      lastError = new Error(`Главная страница вернула HTTP ${response.status}`)
    } catch (error) {
      lastError = error
    }

    await new Promise((resolve) => setTimeout(resolve, 100))
  }

  throw lastError ?? new Error('Preview-сервер не запустился')
}

try {
  await waitForServer()

  for (const path of ['/', '/add']) {
    const response = await fetch(`${baseUrl}${appBase}${path}`)
    const html = await response.text()

    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`)
    if (!html.includes('<div id="root"></div>')) {
      throw new Error(`${path}: не получена оболочка React-приложения`)
    }
  }

  console.log('Smoke test passed: production preview and direct route are available.')
} finally {
  server.kill('SIGTERM')
}
