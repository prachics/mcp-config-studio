import { describe, expect, it } from 'vitest'
import { findSecretRanges, looksSecret, maskSecrets } from '../src/secrets'

describe('secrets', () => {
  it.each(['API_KEY', 'GITHUB_TOKEN', 'Authorization', 'client_secret', 'DB_PASSWORD'])('%s looks secret', (name) => {
    expect(looksSecret(name)).toBe(true)
  })

  it.each(['PORT', 'command', 'HOME'])('%s does not look secret', (name) => {
    expect(looksSecret(name)).toBe(false)
  })

  it('finds the value inside the quotes', () => {
    const text = '{"API_KEY": "abc123"}'
    const [range] = findSecretRanges(text)
    expect(text.slice(range.from, range.to)).toBe('abc123')
  })

  it('leaves variables and empty values alone', () => {
    expect(findSecretRanges('{"API_KEY": "${env:API_KEY}", "TOKEN": ""}')).toEqual([])
  })

  it('masks for display', () => {
    expect(maskSecrets('{"TOKEN": "abc", "PORT": "1"}')).toBe('{"TOKEN": "•••", "PORT": "1"}')
  })

  it('handles escaped quotes in values', () => {
    expect(maskSecrets('{"TOKEN": "a\\"b"}')).toBe('{"TOKEN": "••••"}')
  })
})
