import { describe, expect, it } from 'vitest'
import { validate } from '../src/formats/validate'
import { TOOL_IDS, type ToolId } from '../src/model'
import { readFixture } from './fixtures'

describe('validate: valid fixtures', () => {
  it.each(TOOL_IDS)('%s: valid fixture has no errors', (tool) => {
    expect(validate(readFixture(tool, 'valid.json'), tool)).toEqual([])
  })
})

const cases: [ToolId, string, number, string][] = [
  ['claude-desktop', 'broken-trailing-comma.json', 6, 'Not valid JSON (column 5): there is a trailing comma after the last item. Remove that comma.'],
  ['claude-desktop', 'broken-missing-comma.json', 5, 'Not valid JSON (column 7): a comma is missing between two items.'],
  ['claude-desktop', 'broken-unquoted-key.json', 4, 'Not valid JSON (column 7): property names need double quotes, like "command".'],
  ['claude-desktop', 'broken-comment.json', 2, 'Not valid JSON (column 3): comments are not allowed in this file. Remove the // or /* */ comment.'],
  ['claude-desktop', 'broken-missing-key.json', 1, 'No "mcpServers" key found. Claude Desktop lists its servers under "mcpServers".'],
  ['claude-desktop', 'broken-no-command-or-url.json', 3, '"filesystem" has no command or url. Add a command for a local server or a url for a remote one.'],
  ['claude-desktop', 'broken-args-not-list.json', 5, '"filesystem": args must be a list of text values, like ["-y", "pkg"].'],
  ['claude-desktop', 'broken-env-not-strings.json', 5, '"github": env must be an object of text values, like {"API_KEY": "..."}.'],
  ['claude-desktop', 'broken-remote-server.json', 3, '"sentry" is a remote server, which Claude Desktop doesn\'t read from this file. Add it in Claude Desktop under Settings > Connectors instead.'],
  ['cursor', 'broken-both-command-and-url.json', 3, '"sentry" has both a command and a url. Keep command for a local server or url for a remote one, not both.'],
  ['cursor', 'broken-bad-url.json', 4, '"sentry": url must be a full web address that starts with http:// or https://.'],
  ['cursor', 'broken-duplicate-name.json', 9, 'Two servers are named "supabase" (lines 3 and 9). Cursor keeps only the last one, so rename or remove one of them.'],
  ['cursor', 'broken-headers-not-strings.json', 5, '"sentry": headers must be an object of text values, like {"Authorization": "Bearer ..."}.'],
  ['claude-code', 'broken-url-no-type.json', 3, '"sentry": Claude Code needs a type for remote servers. Add "type": "http".'],
  ['claude-code', 'broken-bad-type.json', 4, '"sentry": type "https" isn\'t supported by Claude Code. Use "stdio", "http", "sse", "ws" or "streamable-http".'],
  ['vscode', 'broken-mcpservers-key.json', 1, 'No "servers" key found. VS Code lists its servers under "servers" (not "mcpServers").'],
  ['vscode', 'broken-no-type.json', 3, '"github": VS Code needs a type for every server. Add "type": "stdio".'],
  ['vscode', 'broken-missing-input.json', 4, '"github" uses ${input:github-token}, but "inputs" has no entry with "id": "github-token".'],
]

const errorsOnly = (text: string, tool: ToolId) => validate(text, tool).filter((p) => p.severity === 'error')

describe('validate: one broken fixture per rule', () => {
  it.each(cases)('%s %s', (tool, file, line, message) => {
    expect(errorsOnly(readFixture(tool, file), tool)).toMatchObject([{ severity: 'error', line, message }])
  })
})

describe('validate: other cases', () => {
  it('allows comments in VS Code files', () => {
    const text = '{\n  // servers\n  "servers": {"a": {"type": "stdio", "command": "x"}}\n}'
    expect(validate(text, 'vscode')).toEqual([])
  })

  it('allows numbers and null in VS Code env', () => {
    const text = JSON.stringify({ servers: { a: { type: 'stdio', command: 'x', env: { PORT: 3000, X: null } } } })
    expect(validate(text, 'vscode')).toEqual([])
  })

  it('refuses files over 1 MB', () => {
    const problems = validate(' '.repeat(1024 * 1024 + 1), 'cursor')
    expect(problems[0].message).toMatch(/over 1 MB/)
  })

  it.each([
    ["{'mcpServers': {}}", 'Not valid JSON (column 2): use double quotes, not single quotes.'],
    ['{"mcpServers": {"a": {"command": "npx}}}', 'Not valid JSON (column 34): a closing double quote is missing.'],
  ])('explains %s', (text, message) => {
    expect(validate(text, 'cursor')).toEqual([{ severity: 'error', line: 1, message }])
  })

  it('reports an empty file', () => {
    expect(validate('', 'cursor')[0].message).toMatch(/^Not valid JSON/)
  })

  it('reports a server that is not an object', () => {
    expect(validate('{"mcpServers": {"a": "npx"}}', 'cursor')).toEqual([
      { severity: 'error', line: 1, message: '"a" must be an object with a command or a url.', server: 'a' },
    ])
  })
})
