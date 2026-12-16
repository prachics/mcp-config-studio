import { describe, expect, it } from 'vitest'
import { detectFormat } from '../src/formats/detect'
import { TOOL_IDS } from '../src/model'
import { readFixture } from './fixtures'

describe('detectFormat', () => {
  it.each(TOOL_IDS)('detects the %s fixture', (tool) => {
    expect(detectFormat(JSON.parse(readFixture(tool, 'valid.json')))).toBe(tool)
  })

  it('calls plain stdio-only mcpServers Claude Desktop', () => {
    const json = { mcpServers: { files: { command: 'npx', args: ['-y', 'pkg'] } } }
    expect(detectFormat(json)).toBe('claude-desktop')
  })

  it('treats ${env:VAR} as Cursor even with no other hints', () => {
    const json = { mcpServers: { gh: { command: 'npx', env: { TOKEN: '${env:GH_TOKEN}' } } } }
    expect(detectFormat(json)).toBe('cursor')
  })

  it('treats ${VAR} as Claude Code', () => {
    const json = { mcpServers: { gh: { command: 'npx', env: { TOKEN: '${GH_TOKEN}' } } } }
    expect(detectFormat(json)).toBe('claude-code')
  })

  it('returns unknown when both servers and mcpServers are present', () => {
    expect(detectFormat({ servers: {}, mcpServers: {} })).toBe('unknown')
  })

  it.each([null, [], 'text', 42, {}, { other: {} }])('returns unknown for %j', (json) => {
    expect(detectFormat(json)).toBe('unknown')
  })
})
