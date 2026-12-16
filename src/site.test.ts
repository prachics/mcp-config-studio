import { describe, expect, it } from 'vitest'
import { APP_NAME, TAGLINE } from './site'

describe('site copy', () => {
  it('names the app', () => {
    expect(APP_NAME).toBe('MCP Config Studio')
  })

  it('keeps the privacy promise in the tagline', () => {
    expect(TAGLINE).toContain('Nothing leaves your browser')
  })
})
