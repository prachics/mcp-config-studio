import { parse } from 'jsonc-parser'
import { describe, expect, it } from 'vitest'
import { analyze } from '../src/analyze'
import { toFormat, type ExportId } from '../src/formats/convert'
import { validate } from '../src/formats/validate'
import { TOOL_IDS, type McpServer, type ToolId } from '../src/model'
import { maskSecrets } from '../src/secrets'
import { readFixture } from './fixtures'

// Real configs are messy: Windows paths with spaces, quotes inside args,
// remote servers with auth headers. Each one must check clean, convert to
// every tool without losing a character, and keep its secrets masked.
const UGLY: [ToolId, string][] = [
  ['claude-desktop', 'ugly-windows.json'],
  ['claude-desktop', 'ugly-escaped-quotes.json'],
  ['claude-code', 'ugly-remote-headers.json'],
  ['cursor', 'ugly-remote-headers.json'],
  ['vscode', 'ugly-windows.json'],
]
const TARGETS: ExportId[] = [...TOOL_IDS, 'vscode-copilot']
const VARIABLE = /\$\{/

const serversOf = (tool: ToolId, file: string) => {
  const result = analyze(readFixture(tool, file))
  expect(result.detected).toBe(tool)
  return result.config!.servers
}

/** Strings that have no variables in them must come out exactly the same. */
const literalParts = (server: McpServer) =>
  [server.command, server.url, ...server.args, ...Object.values(server.env), ...Object.values(server.headers)].filter(
    (value): value is string => typeof value === 'string' && !VARIABLE.test(value),
  )

describe('ugly configs check clean', () => {
  it.each(UGLY)('%s %s has no errors', (tool, file) => {
    const errors = validate(readFixture(tool, file), tool).filter((p) => p.severity === 'error')
    expect(errors).toEqual([])
  })
})

describe('ugly configs convert without losing anything', () => {
  const cases = UGLY.flatMap(([tool, file]) => TARGETS.map((target) => [tool, file, target] as const))

  it.each(cases)('%s %s -> %s', (tool, file, target) => {
    const servers = serversOf(tool, file)
    const { text } = toFormat(analyze(readFixture(tool, file)).config!, target)
    const checkAs: ToolId = target === 'vscode-copilot' ? 'claude-code' : target
    expect(validate(text, checkAs).filter((p) => p.severity === 'error')).toEqual([])

    const back = analyze(text, checkAs).config!.servers
    for (const server of servers) {
      const out = back.find((s) => s.name === server.name)
      if (target === 'claude-desktop' && server.transport !== 'stdio') {
        expect(out).toBeUndefined() // left out, with a warning
        continue
      }
      expect(out).toBeDefined()
      expect(literalParts(out!)).toEqual(literalParts(server))
    }
  })

  it.each(UGLY)('%s %s -> itself gives back the same servers', (tool, file) => {
    const before = parse(readFixture(tool, file))
    const { text } = toFormat(analyze(readFixture(tool, file)).config!, tool)
    expect(JSON.parse(text)).toEqual(before)
  })
})

describe('Windows mistakes get a plain fix', () => {
  it('a single backslash in a path', () => {
    expect(validate(readFixture('claude-desktop', 'broken-single-backslash.json'), 'claude-desktop')).toEqual([
      {
        severity: 'error',
        line: 4,
        message: 'Not valid JSON (column 18): a single backslash starts an escape in JSON. In Windows paths write each one twice, like "C:\\\\Users\\\\me".',
      },
    ])
  })

  it('curly quotes from a word processor', () => {
    expect(validate(readFixture('claude-desktop', 'broken-curly-quotes.json'), 'claude-desktop')).toEqual([
      {
        severity: 'error',
        line: 2,
        message: 'Not valid JSON (column 3): these are curly quotes (“ ”), which a word processor or chat app adds. Replace them with straight double quotes (").',
      },
    ])
  })

  it.each([
    ['C:\\Program Files\\nodejs\\npx.cmd', ['-y', 'some-mcp']],
    ['cmd', ['/c', 'npx', '-y', 'some-mcp']],
  ])('spots an unpinned package run as %s', (command, args) => {
    const text = JSON.stringify({ mcpServers: { a: { command, args } } })
    expect(validate(text, 'claude-desktop').map((p) => p.message)).toContain(
      '"a": npx will run whatever version of "some-mcp" is newest each time. Pin an exact version, like "some-mcp@1.2.3".',
    )
  })
})

describe('secrets in remote servers and args', () => {
  const text = readFixture('claude-code', 'warn-plain-remote-secrets.json')
  const secrets = ['plain123', 'lin_not_real', 'session=not-real', 'sk-not-real', 'also-not-real']

  it('masks headers, url tokens and args, in the editor and in every export', () => {
    for (const secret of secrets) expect(maskSecrets(text)).not.toContain(secret)
    const config = analyze(text).config!
    for (const target of TARGETS) {
      const masked = maskSecrets(toFormat(config, target).text)
      for (const secret of secrets) expect(masked).not.toContain(secret)
    }
    expect(maskSecrets(text)).toContain('team=core') // only the secret parts
  })

  it('warns about each plain secret', () => {
    const messages = validate(text, 'claude-code').map((p) => p.message)
    expect(messages).toEqual(
      expect.arrayContaining([
        '"linear": the Authorization header is pasted as plain text. Use a variable instead, like "Bearer ${LINEAR_TOKEN}", so the secret stays out of this file.',
        '"linear": the Cookie header is pasted as plain text. Use a variable instead, like ${LINEAR_COOKIE}, so the secret stays out of this file.',
        '"tool": --api-key gets a secret as plain text in args, where anyone who can list running processes can read it. If the server reads it from an environment variable, move it to env instead.',
        '"tool": --auth-token gets a secret as plain text in args, where anyone who can list running processes can read it. If the server reads it from an environment variable, move it to env instead.',
      ]),
    )
  })

  it('masks a quoted secret in the escaped-quotes file', () => {
    expect(maskSecrets(readFixture('claude-desktop', 'ugly-escaped-quotes.json'))).not.toContain('sk-not-real')
  })
})
