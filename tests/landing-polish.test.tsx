// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

// Polish items from the audit: an icon, a sticky nav with section links,
// a pausable video, a trust line under the main button, dark scrollbars.
describe('landing page polish', () => {
  it('shows the icon, section links and a skip link in a sticky nav', () => {
    render(<App />)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav.className).toContain('sticky')
    expect(nav.querySelector('img[src="/favicon.svg"]')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Features' }).getAttribute('href')).toBe('#features')
    expect(screen.getByRole('link', { name: 'Skip to the editor' }).getAttribute('href')).toBe('#editor')
  })

  it('gives the demo video controls so it can be paused', () => {
    render(<App />)
    expect(document.querySelector('video')?.controls).toBe(true)
  })

  it('has a trust line under the main button', () => {
    render(<App />)
    expect(screen.getByText('Free · No sign-up · Runs in your browser · MIT licensed')).toBeTruthy()
  })

  it('uses the new icon, not the Vite logo, and dark scrollbars', () => {
    const root = join(import.meta.dirname, '..')
    const favicon = readFileSync(join(root, 'public/favicon.svg'), 'utf8')
    expect(favicon).not.toContain('#863bff') // Vite's purple
    expect(readFileSync(join(root, 'index.html'), 'utf8')).toContain('apple-touch-icon.png')
    expect(readFileSync(join(root, 'src/index.css'), 'utf8')).toContain('color-scheme: dark')
  })
})
