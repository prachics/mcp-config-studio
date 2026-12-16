import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const html = readFileSync('index.html', 'utf8')
const meta = (key: string) =>
  html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))?.[1]

describe('share previews', () => {
  it('points Open Graph and X at a 1200x630 image that exists', () => {
    expect(meta('og:image')).toBe('https://mcp-config-studio.vercel.app/og.png')
    expect(meta('twitter:image')).toBe(meta('og:image'))
    expect(meta('og:image:width')).toBe('1200')
    expect(meta('og:image:height')).toBe('630')
    expect(meta('twitter:card')).toBe('summary_large_image')
    expect(existsSync('public/og.png')).toBe(true)
    // PNG stores width and height at bytes 16 to 23.
    const png = readFileSync('public/og.png')
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
  })

  it('keeps the privacy promise in the descriptions', () => {
    expect(meta('og:description')).toContain('Nothing leaves your browser')
    expect(meta('twitter:description')).toContain('Nothing leaves your browser')
  })
})
