import { describe, expect, it } from 'vitest'
import { analyze } from '../src/analyze'
import { readFixture } from './fixtures'

describe('analyze', () => {
  it('returns nothing for empty text', () => {
    expect(analyze('   ')).toEqual({ detected: 'unknown', format: 'unknown', problems: [], config: null })
  })

  it('still detects the tool when the JSON has a trailing comma', () => {
    const result = analyze(readFixture('claude-desktop', 'broken-trailing-comma.json'))
    expect(result.detected).toBe('claude-desktop')
    expect(result.problems).toHaveLength(1)
    expect(result.problems[0].line).toBe(6)
  })

  it('lets a picked tool win over the guess', () => {
    const result = analyze(readFixture('claude-desktop', 'valid.json'), 'vscode')
    expect(result.detected).toBe('claude-desktop')
    expect(result.format).toBe('vscode')
    expect(result.problems[0].message).toMatch(/No "servers" key found/)
  })

  it('reports broken JSON even when the tool is unknown', () => {
    const result = analyze('{"other": 1,}')
    expect(result.format).toBe('unknown')
    expect(result.problems[0].message).toMatch(/trailing comma/)
  })
})
