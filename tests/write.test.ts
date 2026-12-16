import { describe, expect, it } from 'vitest'
import { replaceServer } from '../src/formats/edit'
import { readConfig } from '../src/formats/read'
import { validate } from '../src/formats/validate'
import { writeServer } from '../src/formats/write'
import { emptyServer, TOOL_IDS } from '../src/model'
import { readFixture } from './fixtures'

describe('writeServer', () => {
  it('adds type "stdio" for Cursor and VS Code only', () => {
    const server = { ...emptyServer('a'), command: 'npx' }
    expect(writeServer(server, 'cursor')).toEqual({ type: 'stdio', command: 'npx' })
    expect(writeServer(server, 'vscode')).toEqual({ type: 'stdio', command: 'npx' })
    expect(writeServer(server, 'claude-code')).toEqual({ command: 'npx' })
    expect(writeServer(server, 'claude-desktop')).toEqual({ command: 'npx' })
  })

  it('writes remote servers with a type, except for Cursor', () => {
    const server = { ...emptyServer('a', 'http'), url: 'https://x.dev/mcp' }
    expect(writeServer(server, 'claude-code')).toEqual({ type: 'http', url: 'https://x.dev/mcp' })
    expect(writeServer(server, 'cursor')).toEqual({ url: 'https://x.dev/mcp' })
  })

  it('keeps extras', () => {
    const server = { ...emptyServer('a'), command: 'x', extras: { envFile: '.env' } }
    expect(writeServer(server, 'cursor')).toEqual({ type: 'stdio', command: 'x', envFile: '.env' })
  })

  it.each(TOOL_IDS)('%s: writing back what was read keeps the fixture valid', (tool) => {
    let text = readFixture(tool, 'valid.json')
    for (const server of readConfig(JSON.parse(text), tool).servers) {
      text = replaceServer(text, tool, server.name, server)
    }
    expect(validate(text, tool).filter((p) => p.severity === 'error')).toEqual([])
    expect(JSON.parse(text)).toEqual(JSON.parse(readFixture(tool, 'valid.json')))
  })
})

describe('replaceServer', () => {
  it('changes one server and leaves comments and other servers alone', () => {
    const text = '{\n  // my servers\n  "servers": {\n    "a": { "type": "stdio", "command": "old" },\n    "b": { "type": "stdio", "command": "keep" }\n  }\n}\n'
    const server = readConfig({ servers: { a: { type: 'stdio', command: 'new' } } }, 'vscode').servers[0]
    const out = replaceServer(text, 'vscode', 'a', server)
    expect(out).toContain('// my servers')
    expect(out).toContain('"b": { "type": "stdio", "command": "keep" }')
    expect(out).toContain('"command": "new"')
  })
})

describe('writeServer type from the file (audit bug 1)', () => {
  it('keeps a "type" the file spelled out, but drops it if the transport changed', async () => {
    const { emptyServer } = await import('../src/model')
    const server = { ...emptyServer('db', 'stdio'), command: 'npx', extras: { type: 'stdio' } }
    expect(writeServer(server, 'claude-desktop')).toEqual({ type: 'stdio', command: 'npx' })
    expect(writeServer({ ...server, transport: 'http', url: 'https://x' }, 'cursor')).toEqual({ url: 'https://x' })
  })
})
