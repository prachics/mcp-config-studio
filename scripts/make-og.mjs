// Draws the 1200x630 share preview (public/og.png) from the demo poster.
//
//   node scripts/make-og.mjs
//
// Needs Playwright (see scripts/record-demo.mjs). Run it after the poster changes.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const poster = readFileSync('public/demo/poster.webp').toString('base64')
const html = `<!doctype html><html><body style="margin:0">
<div style="width:1200px;height:630px;box-sizing:border-box;padding:64px 0 0 72px;overflow:hidden;position:relative;
  background:radial-gradient(70% 60% at 80% 20%,#0c4a6e 0%,#020617 70%);color:#f8fafc;font-family:Inter,system-ui,sans-serif">
  <div style="font-size:26px;font-weight:600;color:#7dd3fc">MCP Config Studio</div>
  <div style="font-size:60px;font-weight:650;letter-spacing:-0.02em;line-height:1.08;margin-top:22px;width:600px">
    Fix and convert MCP configs for every AI tool.</div>
  <div style="font-size:26px;color:#cbd5e1;margin-top:26px;width:560px;line-height:1.35">
    Claude Desktop, Claude Code, Cursor and VS Code. Nothing leaves your browser.</div>
  <div style="font-size:22px;color:#94a3b8;margin-top:40px;font-family:ui-monospace,monospace">mcp-config-studio.vercel.app</div>
  <div style="position:absolute;left:680px;top:120px;width:600px;height:460px;overflow:hidden;border-radius:14px;
    border:1px solid #334155;box-shadow:0 30px 80px rgba(0,0,0,.6)">
    <img src="data:image/webp;base64,${poster}" style="width:1000px;margin-left:-380px;display:block">
  </div>
</div></body></html>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(html)
await page.screenshot({ path: 'public/og.png' })
await browser.close()
console.log('Wrote public/og.png')
