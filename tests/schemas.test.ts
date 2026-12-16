import { describe, expect, it } from 'vitest'
import { schemas } from '../src/formats'
import { TOOL_IDS } from '../src/model'
import { readFixture } from './fixtures'

describe('format schemas', () => {
  it.each(TOOL_IDS)('%s: accepts its valid fixture', (tool) => {
    const json: unknown = JSON.parse(readFixture(tool, 'valid.json'))
    const result = schemas[tool].safeParse(json)
    expect(result.error?.issues).toBeUndefined()
    expect(result.success).toBe(true)
  })

  it('VS Code rejects the mcpServers key', () => {
    const json: unknown = JSON.parse(readFixture('claude-desktop', 'valid.json'))
    expect(schemas.vscode.safeParse(json).success).toBe(false)
  })

  it('Claude Desktop rejects a remote url server', () => {
    const json = { mcpServers: { remote: { url: 'https://example.com/mcp' } } }
    expect(schemas['claude-desktop'].safeParse(json).success).toBe(false)
  })

  it('Claude Code rejects a url with no type', () => {
    const json = { mcpServers: { remote: { url: 'https://example.com/mcp' } } }
    expect(schemas['claude-code'].safeParse(json).success).toBe(false)
  })

  it('Cursor accepts a url with no type', () => {
    const json = { mcpServers: { remote: { url: 'https://example.com/mcp' } } }
    expect(schemas.cursor.safeParse(json).success).toBe(true)
  })

  it('rejects args that are not a list of strings', () => {
    const json = { mcpServers: { bad: { command: 'npx', args: '-y pkg' } } }
    expect(schemas.cursor.safeParse(json).success).toBe(false)
  })

  it('rejects a non-http url', () => {
    const json = { mcpServers: { bad: { type: 'http', url: 'ftp://example.com' } } }
    expect(schemas['claude-code'].safeParse(json).success).toBe(false)
  })
})
