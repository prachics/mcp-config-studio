import { describe, expect, it } from 'vitest'
import { EXPORT_TARGETS } from '../src/formats/paths'
import { TOOL_IDS } from '../src/model'

describe('export targets', () => {
  it.each(TOOL_IDS)('%s has a file name and at least one location', (tool) => {
    expect(EXPORT_TARGETS[tool].fileName).toMatch(/\.json$/)
    expect(EXPORT_TARGETS[tool].fileName.startsWith('.')).toBe(false)
    expect(EXPORT_TARGETS[tool].locations.length).toBeGreaterThan(0)
  })

  it('lists every OS for Claude Desktop', () => {
    expect(EXPORT_TARGETS['claude-desktop'].locations.map((l) => l.label)).toEqual(['macOS', 'Windows', 'Linux'])
  })
})
