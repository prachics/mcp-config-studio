import { describe, expect, it } from 'vitest'
import { validate } from '../src/formats/validate'
import type { ToolId } from '../src/model'
import { readFixture } from './fixtures'

const cases: [ToolId, string, number, string][] = [
  ['cursor', 'warn-server-name.json', 3, '"my server!": server names work best with only letters, numbers, - and _. Some tools reject others; try "my-server".'],
  ['cursor', 'warn-relative-command.json', 5, '"local": command "./bin/server" is a relative path, so it depends on the folder the tool starts in. Use a full path.'],
  ['cursor', 'warn-npx-unpinned.json', 6, '"github": npx will run whatever version of "@modelcontextprotocol/server-github" is newest each time. Pin an exact version, like "@modelcontextprotocol/server-github@1.2.3".'],
  ['cursor', 'warn-npx-latest.json', 6, '"github": npx will run whatever version of "@modelcontextprotocol/server-github" is newest each time. Pin an exact version, like "@modelcontextprotocol/server-github@1.2.3".'],
  ['cursor', 'warn-plain-secret-env.json', 6, '"github": GITHUB_TOKEN is pasted as plain text. Use a variable instead, like ${env:GITHUB_TOKEN}, so the secret stays out of this file.'],
  ['claude-code', 'warn-plain-secret-header.json', 6, '"sentry": the Authorization header is pasted as plain text. Use a variable instead, like "Bearer ${SENTRY_TOKEN}", so the secret stays out of this file.'],
  ['claude-code', 'warn-unknown-field.json', 5, '"local": "timeoutSeconds" isn\'t a field Claude Code knows, so it may be ignored. It is kept as-is.'],
  ['claude-code', 'warn-sse.json', 4, '"legacy": the sse transport is deprecated in Claude Code. Use "type": "http" if the server supports it.'],
  ['cursor', 'warn-stdio-no-type.json', 3, '"local": Cursor now expects "type": "stdio" for local servers. Add it.'],
]

describe('validate: one fixture per warning', () => {
  it.each(cases)('%s %s', (tool, file, line, message) => {
    expect(validate(readFixture(tool, file), tool)).toMatchObject([{ severity: 'warning', line, message }])
  })

  it('does not warn about plain secrets in Claude Desktop, which has no variables', () => {
    expect(validate(readFixture('claude-desktop', 'valid.json'), 'claude-desktop')).toEqual([])
  })

  it('accepts a pinned scoped package', () => {
    const text = JSON.stringify({ mcpServers: { a: { type: 'stdio', command: 'npx', args: ['-y', '@scope/pkg@1.2.3'] } } })
    expect(validate(text, 'cursor')).toEqual([])
  })

  it('lists errors before warnings', () => {
    const text = '{\n"mcpServers": {\n"bad name": {\n"type": "stdio", "command": "./x", "args": "nope"\n}\n}\n}'
    const severities = validate(text, 'cursor').map((p) => p.severity)
    expect(severities).toEqual(['error', 'warning', 'warning'])
  })
})
