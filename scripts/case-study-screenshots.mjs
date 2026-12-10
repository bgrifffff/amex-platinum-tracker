// Usage: node shoot.mjs <baseUrl> <outDir> <prefix> <tabLabels comma-separated>
// Drives headless Chrome over the DevTools protocol and saves full-page PNGs for each
// tab at desktop and phone width, in light and dark.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [base, outDir, prefix, tabsArg] = process.argv.slice(2)
const tabs = tabsArg.split(',')
mkdirSync(outDir, { recursive: true })

const port = 9333 + Math.floor(Math.random() * 500)
const profile = mkdtempSync(join(tmpdir(), 'shoot-'))
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--hide-scrollbars', 'about:blank',
], { stdio: 'ignore' })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let target
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200)
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
    target = list.find((t) => t.type === 'page')
  } catch { /* not up yet */ }
}
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0
const pending = new Map()
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data)
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id) }
})
const send = (method, params = {}) => new Promise((r) => {
  const n = ++id
  pending.set(n, r)
  ws.send(JSON.stringify({ id: n, method, params }))
})
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value

await send('Page.enable')
const sizes = { desktop: [1280, 900, false], phone: [390, 844, true] }
for (const scheme of ['light', 'dark']) {
  for (const [sizeName, [w, h, mobile]] of Object.entries(sizes)) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
    await send('Page.navigate', { url: base })
    await sleep(1500)
    // Force the app's own saved theme to match, then reload.
    await evalJs(`localStorage.setItem('amex-platinum-tracker.theme', '${scheme}'); localStorage.removeItem('amex-platinum-tracker.v1'); true`)
    await send('Page.reload')
    await sleep(2500)
    for (const label of tabs) {
      const clicked = await evalJs(`(() => {
        const els = [...document.querySelectorAll('[role=tab]')]
        const el = els.find((e) => e.textContent.trim().startsWith(${JSON.stringify(label)}))
        if (el) { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); el.click(); return true }
        return false
      })()`)
      if (!clicked) { console.log('no tab', label); continue }
      await sleep(900)
      await evalJs('window.scrollTo(0, 0); true')
      // Grow the viewport to the page height so fixed bars sit at the real bottom.
      const full = await evalJs('document.documentElement.scrollHeight')
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: Math.max(h, full), deviceScaleFactor: 2, mobile })
      await sleep(400)
      const { result } = await send('Page.captureScreenshot', { format: 'png' })
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile })
      const name = `${prefix}-${label.toLowerCase().replace(/\W+/g, '-')}-${sizeName}-${scheme}.png`
      writeFileSync(join(outDir, name), Buffer.from(result.data, 'base64'))
      console.log('saved', name)
    }
  }
}
ws.close()
chrome.kill()
