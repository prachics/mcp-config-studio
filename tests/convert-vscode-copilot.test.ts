import { describe, expect, it } from 'vitest'
import { toFormat } from '../src/formats/convert'
import { EXPORT_TARGETS } from '../src/formats/paths'
import { readConfig } from '../src/formats/read'
import { TOOL_IDS, type ToolId } from '../src/model'
import { readFixture } from './fixtures'

// Audit bug 4: VS Code's docs now recommend a "mcpServers" file read by the
// Copilot harness (~/.copilot/mcp-config.json or a workspace .mcp.json),
// with ${NAME} variables. The .vscode/mcp.json "servers" format is read by
// the Local harness, which is deprecated and goes away in February 2027.
const load = (tool: ToolId) => readConfig(JSON.parse(readFixture(tool, 'valid.json')), tool)

describe('toFormat to VS Code Copilot format', () => {
  it.each(TOOL_IDS)('%s -> uses mcpServers and gives every server a type', (tool) => {
    const out = JSON.parse(toFormat(load(tool), 'vscode-copilot').text)
    expect(Object.keys(out)).toEqual(['mcpServers'])
    for (const server of Object.values(out.mcpServers) as Record<string, unknown>[]) {
      expect(['stdio', 'http', 'sse']).toContain(server.type)
    }
  })

  it('turns ${env:VAR} into ${VAR}', () => {
    const out = JSON.parse(toFormat(load('cursor'), 'vscode-copilot').text)
    expect(out.mcpServers.sentry.headers.Authorization).toBe('Bearer ${SENTRY_TOKEN}')
  })

  it('keeps ${VAR:-default}, which the new format supports', () => {
    const config = readConfig({ mcpServers: { a: { command: 'x', env: { P: '${PORT:-3000}' } } } }, 'claude-code')
    const { text, warnings } = toFormat(config, 'vscode-copilot')
    expect(JSON.parse(text).mcpServers.a.env.P).toBe('${PORT:-3000}')
    expect(warnings).toEqual([])
  })

  it('turns ${input:id} into an env variable and drops inputs and envFile, with warnings', () => {
    const config = load('vscode')
    config.servers[0].extras.envFile = '.env'
    const { text, warnings } = toFormat(config, 'vscode-copilot')
    const out = JSON.parse(text)
    expect(out.inputs).toBeUndefined()
    expect(out.mcpServers.github.env.GITHUB_PERSONAL_ACCESS_TOKEN).toBe('${GITHUB_TOKEN}')
    expect(warnings).toEqual([
      '"github": "envFile" isn\'t supported by VS Code\'s Copilot format, so it was dropped.',
      '"github": VS Code\'s Copilot format can\'t prompt for ${input:github-token}, so it became the environment variable GITHUB_TOKEN. Set GITHUB_TOKEN before starting VS Code.',
      'VS Code\'s Copilot format has no "inputs" prompts, so they were left out. Set the environment variables named above instead.',
    ])
  })

  it('says where to save it', () => {
    expect(EXPORT_TARGETS['vscode-copilot'].fileName).toBe('mcp-config.json')
    expect(EXPORT_TARGETS['vscode-copilot'].locations.map((l) => l.path)).toContain('~/.copilot/mcp-config.json')
  })
})
