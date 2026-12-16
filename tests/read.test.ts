import { describe, expect, it } from 'vitest'
import { readConfig } from '../src/formats/read'
import { TOOL_IDS } from '../src/model'
import { readFixture } from './fixtures'

describe('readConfig', () => {
  it.each(TOOL_IDS)('%s: reads both servers of the valid fixture', (tool) => {
    const config = readConfig(JSON.parse(readFixture(tool, 'valid.json')), tool)
    expect(config.servers).toHaveLength(2)
  })

  it('reads a stdio server', () => {
    const config = readConfig(JSON.parse(readFixture('claude-desktop', 'valid.json')), 'claude-desktop')
    expect(config.servers[1]).toEqual({
      name: 'github',
      transport: 'stdio',
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-github@2025.4.8'],
      env: { GITHUB_PERSONAL_ACCESS_TOKEN: 'ghp_example_not_real' },
      cwd: undefined,
      url: undefined,
      headers: {},
      extras: {},
    })
  })

  it('reads a remote server and keeps unknown fields in extras', () => {
    const config = readConfig(JSON.parse(readFixture('cursor', 'valid.json')), 'cursor')
    expect(config.servers[0].extras).toEqual({ type: 'stdio', envFile: '.env' })
    expect(config.servers[1]).toMatchObject({ name: 'sentry', transport: 'http', url: 'https://mcp.sentry.dev/mcp' })
  })

  it('reads VS Code inputs', () => {
    const config = readConfig(JSON.parse(readFixture('vscode', 'valid.json')), 'vscode')
    expect(config.inputs).toEqual([
      { type: 'promptString', id: 'github-token', description: 'GitHub personal access token', password: true },
    ])
  })

  it('turns VS Code number and null env values into text', () => {
    const config = readConfig({ servers: { a: { type: 'stdio', command: 'x', env: { PORT: 3000, X: null } } } }, 'vscode')
    expect(config.servers[0].env).toEqual({ PORT: '3000', X: '' })
  })

  it('skips entries that are not objects', () => {
    expect(readConfig({ mcpServers: { a: 'npx' } }, 'cursor').servers).toEqual([])
  })
})

describe('readConfig string args (audit bug 1)', () => {
  it('splits args written as one string into a list', () => {
    const config = readConfig({ mcpServers: { db: { command: 'npx', args: '-y  @bytebase/dbhub' } } }, 'claude-desktop')
    expect(config.servers[0].args).toEqual(['-y', '@bytebase/dbhub'])
  })
})
