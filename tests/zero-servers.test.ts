import { describe, expect, it } from 'vitest'
import { analyze } from '../src/analyze'
import { validate } from '../src/formats/validate'
import { readFixture } from './fixtures'

// Audit bug 5: {} and a server map with no "mcpServers" wrapper both got a
// green OK with zero servers, and so did ~/.claude.json checked as Claude Code.
describe('no servers found', () => {
  it('{} is an error, not OK', () => {
    expect(analyze('{}').problems).toEqual([
      {
        severity: 'error',
        line: 1,
        message: 'No servers found. An MCP config lists its servers under "mcpServers" ("servers" for VS Code), like {"mcpServers": {"my-server": {...}}}.',
      },
    ])
  })

  it('servers without the wrapper get a hint to add it', () => {
    expect(analyze(readFixture('unknown', 'broken-no-wrapper.json')).problems).toEqual([
      {
        severity: 'error',
        line: 1,
        message: 'These look like servers ("github") without the wrapper. Put them inside {"mcpServers": { ... }}, or {"servers": { ... }} for VS Code.',
      },
    ])
  })

  it('an empty "mcpServers" is a warning', () => {
    expect(validate('{"mcpServers": {}}', 'cursor')).toEqual([
      { severity: 'warning', line: 1, message: '"mcpServers" is empty, so there are no servers to check yet. Add one with the Add server button.' },
    ])
  })

  it('~/.claude.json with servers under projects says so', () => {
    const problems = validate(readFixture('claude-code', 'warn-claude-json-projects.json'), 'claude-code')
    expect(problems).toContainEqual({
      severity: 'warning',
      line: 4,
      message: 'This looks like ~/.claude.json: 1 project folder has servers under "projects", which this app doesn\'t check. Copy a project\'s "mcpServers" into its own file to check it.',
    })
  })
})
