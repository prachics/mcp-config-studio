// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import { readFixture } from './fixtures'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const open = (fixture: [Parameters<typeof readFixture>[0], string], name: RegExp) => {
  localStorage.setItem('mcp-studio:v1', JSON.stringify({ text: readFixture(...fixture) }))
  render(<App />)
  fireEvent.click(within(screen.getByRole('list', { name: 'Servers' })).getByRole('button', { name }))
}

describe('Copy start command', () => {
  it('shows the start command with secrets hidden, and copies the real one', async () => {
    const writes: string[] = []
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => void writes.push(t) }, configurable: true })
    open(['claude-code', 'warn-plain-remote-secrets.json'], /tool/)
    const shown = screen.getByLabelText('Start it').textContent ?? ''
    expect(shown).toContain('npx -y some-mcp@1.0.0 --api-key')
    expect(shown).not.toContain('sk-not-real')
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy start command' })))
    expect(writes[0]).toBe("npx -y some-mcp@1.0.0 --api-key sk-not-real --auth-token=also-not-real")
    expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy()
  })

  it('switches shells', () => {
    open(['claude-desktop', 'ugly-windows.json'], /filesystem/)
    fireEvent.click(screen.getByRole('tab', { name: 'PowerShell' }))
    expect(screen.getByLabelText('Start it').textContent).toMatch(/^& 'C:\\Program Files\\nodejs\\npx\.cmd' -y/)
    fireEvent.click(screen.getByRole('tab', { name: 'Command Prompt' }))
    expect(screen.getByLabelText('Start it').textContent).toMatch(/^"C:\\Program Files\\nodejs\\npx\.cmd" -y/)
  })

  it('gives remote servers an Inspector check instead of a start command', () => {
    open(['claude-code', 'warn-plain-remote-secrets.json'], /linear/)
    expect(screen.queryByLabelText('Start it')).toBeNull()
    const check = screen.getByLabelText('Test it with the MCP Inspector').textContent ?? ''
    expect(check).toContain('--transport http')
    expect(check).not.toContain('lin_not_real')
    expect(screen.getByRole('button', { name: 'Copy check command' })).toBeTruthy()
  })
})
