// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import { readFixture } from './fixtures'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('form hides secrets passed in args', () => {
  it('shows the value after --api-key and a --auth-token=... arg as dots', () => {
    localStorage.setItem('mcp-studio:v1', JSON.stringify({ text: readFixture('claude-code', 'warn-plain-remote-secrets.json') }))
    render(<App />)
    fireEvent.click(within(screen.getByRole('list', { name: 'Servers' })).getByRole('button', { name: /tool/ }))
    expect(screen.getByLabelText('Args 3')).toHaveProperty('type', 'text') // --api-key itself
    expect(screen.getByLabelText('Args 4')).toHaveProperty('type', 'password')
    expect(screen.getByLabelText('Args 5')).toHaveProperty('type', 'password')
  })
})
