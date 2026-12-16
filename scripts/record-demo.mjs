// Records the 30-second demo clip by driving the real app in a browser.
//
//   npm run build && npx vite preview --port 4173 &
//   node scripts/record-demo.mjs [http://localhost:4173]
//
// Needs Playwright and ffmpeg on your machine (Playwright is not a project
// dependency: `npx playwright install chromium` once). Writes:
//   public/demo/demo.mp4, public/demo/demo.webm, public/demo/poster.webp
//   public/demo/shot-*.webp (stills for the landing page)
//   demo-out/demo-x.mp4 (a higher quality copy to upload to X)
// Uses example data only: the token below is not a real key.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const BASE = process.argv[2] ?? 'http://localhost:4173'
const SIZE = { width: 1280, height: 720 }
const OUT = 'public/demo'
const X_OUT = 'demo-out'

const BROKEN_CURSOR = `{
  "mcpServers": {
    "filesystem": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem@2026.1.14", "\${workspaceFolder}"]
    }
    "sentry": {
      "url": "https://mcp.sentry.dev/mcp",
      "headers": { "Authorization": "Bearer \${env:SENTRY_TOKEN}" }
    }
  }
}
`

// A caption pill, a visible mouse pointer and an end card, drawn over the page
// for the recording only. Nothing here ships in the app.
const OVERLAY = () => {
  const style = document.createElement('style')
  style.textContent = `
    #demo-caption { position: fixed; left: 50%; bottom: 28px; transform: translate(-50%, 12px); z-index: 99;
      padding: 12px 22px; border-radius: 999px; background: rgba(2,6,23,.92); border: 1px solid #334155;
      color: #f8fafc; font: 600 22px/1.2 Inter, system-ui, sans-serif; opacity: 0; transition: all .35s ease;
      box-shadow: 0 10px 40px rgba(0,0,0,.5); white-space: nowrap; }
    #demo-caption.on { opacity: 1; transform: translate(-50%, 0); }
    #demo-pointer { position: fixed; z-index: 100; width: 22px; height: 22px; margin: -11px 0 0 -11px;
      border-radius: 50%; background: rgba(56,189,248,.35); border: 2px solid #38bdf8; pointer-events: none;
      transition: transform .15s ease; left: -50px; top: -50px; }
    #demo-pointer.down { transform: scale(.7); background: rgba(56,189,248,.7); }
    #demo-card { position: fixed; inset: 0; z-index: 101; display: flex; flex-direction: column; gap: 18px;
      align-items: center; justify-content: center; background: radial-gradient(circle at 50% 40%, #0c4a6e 0%, #020617 60%);
      color: #f8fafc; font-family: Inter, system-ui, sans-serif; opacity: 0; transition: opacity .5s ease; pointer-events: none; }
    #demo-card.on { opacity: 1; }
    #demo-card h1 { font-size: 56px; font-weight: 650; letter-spacing: -0.02em; margin: 0; }
    #demo-card p { font-size: 26px; color: #cbd5e1; margin: 0; }
    #demo-card code { font: 500 24px ui-monospace, monospace; color: #7dd3fc; margin-top: 8px; }
    /* Show only the editor, a little larger, so the frame stays still and readable. */
    html { zoom: 1.25; }
    #root > div > nav, #root > div > section, #root > div > main ~ * { display: none !important; }
    #demo-caption, #demo-pointer, #demo-card { zoom: 0.8; }`
  document.head.append(style)
  const caption = Object.assign(document.createElement('div'), { id: 'demo-caption' })
  const pointer = Object.assign(document.createElement('div'), { id: 'demo-pointer' })
  const card = Object.assign(document.createElement('div'), { id: 'demo-card' })
  card.innerHTML = '<h1>MCP Config Studio</h1><p>Nothing leaves your browser.</p><code>mcp-config-studio.vercel.app</code>'
  document.body.append(caption, pointer, card)
  addEventListener('mousemove', (e) => { pointer.style.left = e.clientX + 'px'; pointer.style.top = e.clientY + 'px' }, true)
  addEventListener('mousedown', () => pointer.classList.add('down'), true)
  addEventListener('mouseup', () => pointer.classList.remove('down'), true)
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

async function main() {
  const videoDir = mkdtempSync(join(tmpdir(), 'demo-'))
  const browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: SIZE,
    recordVideo: { dir: videoDir, size: SIZE },
    permissions: ['clipboard-read', 'clipboard-write'],
    colorScheme: 'dark',
  })
  const page = await context.newPage()
  const started = Date.now()
  const marks = {}
  const mark = (name) => (marks[name] = (Date.now() - started) / 1000)

  let mouse = { x: 640, y: 360 }
  const moveTo = async (locator) => {
    await locator.scrollIntoViewIfNeeded()
    const box = await locator.boundingBox()
    const target = { x: box.x + Math.min(box.width / 2, 60), y: box.y + box.height / 2 }
    await page.mouse.move(target.x, target.y, { steps: 20 })
    mouse = target
  }
  const click = async (locator) => {
    await moveTo(locator)
    await wait(150)
    await page.mouse.down()
    await wait(80)
    await page.mouse.up()
    await wait(250)
  }
  const caption = (text) =>
    page.evaluate((t) => {
      const el = document.getElementById('demo-caption')
      el.classList.remove('on')
      setTimeout(() => { el.textContent = t; if (t) el.classList.add('on') }, t && el.textContent ? 300 : 0)
    }, text)
  const typeSlow = async (text) => page.keyboard.type(text, { delay: 55 })
  // Stills for the landing page, without the caption and pointer.
  const still = async (name) => {
    const hide = (v) =>
      page.evaluate((value) => {
        for (const id of ['demo-caption', 'demo-pointer']) document.getElementById(id).style.display = value
      }, v)
    await hide('none')
    await page.screenshot({ path: join(videoDir, `${name}.png`) })
    await hide('')
  }

  await page.goto(BASE)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.evaluate(OVERLAY)
  await page.mouse.move(mouse.x, mouse.y)
  mark('start')

  // 1. The broken config.
  await caption('One missing comma. Every server down.')
  await click(page.locator('.cm-content'))
  await page.keyboard.insertText(BROKEN_CURSOR)
  await wait(2600)

  // 2. Click the problem, fix the line, badge turns green.
  await caption('Paste. See the broken line.')
  await wait(700)
  await click(page.getByRole('list', { name: 'Problems' }).getByRole('button').first())
  await wait(900)
  await still('problems')
  await click(page.locator('.cm-line').nth(6))
  await page.keyboard.press('End')
  await wait(300)
  await typeSlow(',')
  await wait(1800)

  // 3. Add a server in the form; the token shows as dots.
  await caption('Edit without touching JSON.')
  await click(page.getByRole('button', { name: 'Add server' }))
  const form = page.locator('form')
  await click(form.getByPlaceholder('npx'))
  await page.keyboard.press('ControlOrMeta+a')
  await typeSlow('npx')
  await click(form.getByRole('button', { name: '+ Add arg' }))
  await click(form.getByLabel('Args 1', { exact: true }))
  await typeSlow('-y')
  await click(form.getByRole('button', { name: '+ Add arg' }))
  await click(form.getByLabel('Args 2', { exact: true }))
  await typeSlow('@acme/mcp-server')
  await click(form.getByRole('button', { name: /\+ Add env/ }))
  await click(form.getByLabel('Env name 1', { exact: true }))
  await page.keyboard.press('ControlOrMeta+a')
  await typeSlow('API_TOKEN')
  await click(form.getByLabel('Env value 1', { exact: true }))
  await page.keyboard.press('ControlOrMeta+a')
  await typeSlow('sk-demo-not-real-123')
  // Click away so the secret field hides its value again.
  await click(form.getByLabel('Name', { exact: true }))
  await wait(1200)
  await still('form')

  // 4. Export for VS Code and copy.
  await caption('Convert to any tool.')
  const exportTabs = page.getByRole('tablist', { name: 'Export for' })
  await exportTabs.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  await wait(900)
  await click(exportTabs.getByRole('tab', { name: 'VS Code' }))
  await wait(1400)
  await still('export')
  await click(page.getByRole('button', { name: 'Copy' }))
  await wait(1600)

  // 5. End card.
  await caption('')
  await page.evaluate(() => document.getElementById('demo-card').classList.add('on'))
  await wait(3000)
  mark('end')

  await context.close()
  await browser.close()

  const webm = readdirSync(videoDir).find((f) => f.endsWith('.webm'))
  const raw = join(videoDir, webm)
  mkdirSync(OUT, { recursive: true })
  mkdirSync(X_OUT, { recursive: true })
  const trim = ['-ss', String(marks.start), '-to', String(marks.end)]
  const ff = (...args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' })
  ff(...trim, '-i', raw, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', `${OUT}/demo.mp4`)
  ff(...trim, '-i', raw, '-an', '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', '0', '-r', '30', '-row-mt', '1', `${OUT}/demo.webm`)
  ff(...trim, '-i', raw, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', `${X_OUT}/demo-x.mp4`)
  for (const name of ['problems', 'form', 'export']) {
    ff('-i', join(videoDir, `${name}.png`), '-c:v', 'libwebp', '-quality', '82', `${OUT}/shot-${name}.webp`)
  }
  // The poster is the moment the problem is found, so the frame tells the story.
  ff('-i', join(videoDir, 'problems.png'), '-c:v', 'libwebp', '-quality', '75', `${OUT}/poster.webp`)
  rmSync(videoDir, { recursive: true })
  console.log(`Clip: ${(marks.end - marks.start).toFixed(1)} s, written to ${OUT}/ and ${X_OUT}/`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
