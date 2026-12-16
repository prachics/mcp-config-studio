import { describe, expect, it } from 'vitest'
import { toFormat } from '../src/formats/convert'
import { readConfig } from '../src/formats/read'
import { validate } from '../src/formats/validate'
import { TOOL_IDS, type ToolId } from '../src/model'
import { readFixture } from './fixtures'

const load = (tool: ToolId) => readConfig(JSON.parse(readFixture(tool, 'valid.json')), tool)
const pairs = TOOL_IDS.flatMap((from) => TOOL_IDS.map((to) => [from, to] as const))

describe('toFormat round trips', () => {
  it.each(pairs)('%s -> %s passes the target tool\'s error rules', (from, to) => {
    const { text } = toFormat(load(from), to)
    expect(validate(text, to).filter((p) => p.severity === 'error')).toEqual([])
  })

  it.each(TOOL_IDS)('%s -> itself gives back the same file', (tool) => {
    expect(JSON.parse(toFormat(load(tool), tool).text)).toEqual(JSON.parse(readFixture(tool, 'valid.json')))
  })
})

describe('toFormat details', () => {
  it('Claude Desktop -> VS Code uses servers and adds type stdio', () => {
    const out = JSON.parse(toFormat(load('claude-desktop'), 'vscode').text)
    expect(Object.keys(out)).toEqual(['servers'])
    expect(out.servers.filesystem.type).toBe('stdio')
  })

  it('Claude Code ${VAR} -> Cursor ${env:VAR}', () => {
    const out = JSON.parse(toFormat(load('claude-code'), 'cursor').text)
    expect(out.mcpServers.sentry.headers.Authorization).toBe('Bearer ${env:SENTRY_TOKEN}')
  })

  it('Cursor ${env:VAR} -> Claude Code ${VAR}', () => {
    const out = JSON.parse(toFormat(load('cursor'), 'claude-code').text)
    expect(out.mcpServers.sentry.headers.Authorization).toBe('Bearer ${SENTRY_TOKEN}')
    expect(out.mcpServers.sentry.type).toBe('http')
  })

  it('drops the default from ${VAR:-default} with a warning', () => {
    const config = readConfig({ mcpServers: { a: { command: 'x', env: { P: '${PORT:-3000}' } } } }, 'claude-code')
    const { text, warnings } = toFormat(config, 'vscode')
    expect(JSON.parse(text).servers.a.env.P).toBe('${env:PORT}')
    expect(warnings).toEqual(['"a": VS Code has no default values for variables, so the default in ${PORT:-3000} was dropped.'])
  })

  it('VS Code ${input:id} -> ${env:ID} with a warning, and inputs are dropped', () => {
    const { text, warnings } = toFormat(load('vscode'), 'cursor')
    expect(JSON.parse(text).mcpServers.github.env.GITHUB_PERSONAL_ACCESS_TOKEN).toBe('${env:GITHUB_TOKEN}')
    expect(warnings).toEqual([
      '"github": VS Code prompts like ${input:github-token} have no match in Cursor, so they became the environment variable GITHUB_TOKEN. Set GITHUB_TOKEN before starting the tool.',
      'The "inputs" prompts are a VS Code feature, so they were left out.',
    ])
  })

  it('leaves remote servers out of Claude Desktop with a warning', () => {
    const { text, warnings } = toFormat(load('claude-code'), 'claude-desktop')
    expect(Object.keys(JSON.parse(text).mcpServers)).toEqual(['filesystem'])
    expect(warnings[0]).toMatch(/^"sentry" is a remote server/)
  })

  it('warns that Claude Desktop does not fill in variables', () => {
    const { warnings } = toFormat(load('cursor'), 'claude-desktop')
    expect(warnings).toContain(
      '"filesystem": Claude Desktop doesn\'t fill in variables like ${workspaceFolder}. Replace them with real values before you save the file.',
    )
  })

  it('drops tool-only fields the target does not support', () => {
    const { text, warnings } = toFormat(load('cursor'), 'claude-code')
    expect(JSON.parse(text).mcpServers.filesystem.envFile).toBeUndefined()
    expect(warnings).toContain('"filesystem": "envFile" isn\'t supported by Claude Code, so it was dropped.')
  })

  it('keeps envFile from Cursor to VS Code', () => {
    expect(JSON.parse(toFormat(load('cursor'), 'vscode').text).servers.filesystem.envFile).toBe('.env')
  })
})

describe('toFormat editor variables', () => {
  it('keeps ${workspaceFolder} for VS Code and warns for Claude Code', () => {
    expect(JSON.parse(toFormat(load('cursor'), 'vscode').text).servers.filesystem.args[2]).toBe('${workspaceFolder}')
    const { text, warnings } = toFormat(load('cursor'), 'claude-code')
    expect(JSON.parse(text).mcpServers.filesystem.args[2]).toBe('${workspaceFolder}')
    expect(warnings).toContain('"filesystem": Claude Code doesn\'t know ${workspaceFolder}. It was kept as-is; replace it with a real value.')
  })
})
