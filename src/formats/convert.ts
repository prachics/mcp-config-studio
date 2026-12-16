import { TOOL_LABELS, type McpConfig, type McpServer, type ToolId } from '../model'
import { topLevelKey } from './validate'
import { writeServer } from './write'

/**
 * Where an export can go: one of the four tools, or VS Code's newer
 * Copilot format (top-level "mcpServers", ${NAME} variables), which VS Code
 * recommends now that its .vscode/mcp.json "servers" format is on the way out.
 */
export type ExportId = ToolId | 'vscode-copilot'

export const EXPORT_LABELS: Record<ExportId, string> = { ...TOOL_LABELS, 'vscode-copilot': 'VS Code' }

export interface Conversion {
  /** The finished file, ready to copy or download. */
  text: string
  /** Everything that didn't carry over exactly, in plain English. */
  warnings: string[]
}

/** Fields only some tools understand. Others drop them, with a warning. */
const TOOL_ONLY_FIELDS: Record<ExportId, string[]> = {
  'claude-desktop': [],
  'claude-code': [],
  cursor: ['envFile', 'auth'],
  vscode: ['envFile', 'dev', 'sandbox', 'sandboxEnabled'],
  // VS Code's docs: don't copy inputs, envFile, dev or sandboxEnabled into this file.
  'vscode-copilot': ['tools', 'oauthClientId'],
}
const ALL_TOOL_ONLY_FIELDS = new Set(Object.values(TOOL_ONLY_FIELDS).flat())

const VARIABLE = /\$\{([^}]+)\}/g

/** Editor variables Cursor and VS Code fill in, such as ${workspaceFolder}. */
const EDITOR_VARIABLES = new Set(['workspaceFolder', 'workspaceFolderBasename', 'userHome', 'pathSeparator', '/'])

/** VS Code input ids like "github-token" become env names like GITHUB_TOKEN. */
const envNameFor = (id: string) => id.toUpperCase().replace(/[^A-Z0-9_]/g, '_')

/** Rewrite every ${...} in one string for the target tool, collecting notes. */
function convertVariables(value: string, target: ExportId, notes: Set<string>): string {
  // Claude Code and VS Code's Copilot format both write ${NAME}.
  const plain = target === 'claude-code' || target === 'vscode-copilot'
  const label = EXPORT_LABELS[target]
  return value.replace(VARIABLE, (whole, body: string) => {
    if (target === 'claude-desktop') {
      notes.add(`Claude Desktop doesn't fill in variables like ${whole}. Replace them with real values before you save the file.`)
      return whole
    }
    if (body.startsWith('input:')) {
      if (target === 'vscode') return whole
      const name = envNameFor(body.slice('input:'.length))
      notes.add(
        target === 'vscode-copilot'
          ? `VS Code's Copilot format can't prompt for ${whole}, so it became the environment variable ${name}. Set ${name} before starting VS Code.`
          : `VS Code prompts like ${whole} have no match in ${label}, so they became the environment variable ${name}. Set ${name} before starting the tool.`,
      )
      return plain ? `\${${name}}` : `\${env:${name}}`
    }
    if (body.startsWith('env:')) {
      const name = body.slice('env:'.length)
      return plain ? `\${${name}}` : whole
    }
    if (!EDITOR_VARIABLES.has(body) && /^[A-Za-z_][A-Za-z0-9_]*(:-.*)?$/.test(body)) {
      // Claude Code style ${NAME} or ${NAME:-default}.
      const [name, fallback] = body.split(':-')
      if (plain) return whole
      if (fallback !== undefined) {
        notes.add(`${label} has no default values for variables, so the default in ${whole} was dropped.`)
      }
      return `\${env:${name}}`
    }
    // ${workspaceFolder}, ${userHome} and similar editor variables.
    if (plain || !EDITOR_VARIABLES.has(body)) {
      notes.add(`${label} doesn't know ${whole}. It was kept as-is; replace it with a real value.`)
    }
    return whole
  })
}

function mapStrings(record: Record<string, string>, fn: (value: string) => string): Record<string, string> {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [key, fn(value)]))
}

function convertServer(server: McpServer, target: ExportId, warnings: string[]): McpServer | null {
  const toolLabel = EXPORT_LABELS[target]
  const label = `"${server.name}"`
  if (target === 'claude-desktop' && server.transport !== 'stdio') {
    warnings.push(`${label} is a remote server, which Claude Desktop doesn't read from this file, so it was left out. Add it in Claude Desktop under Settings > Connectors.`)
    return null
  }
  if (server.transport === 'ws' && (target === 'cursor' || target === 'vscode' || target === 'vscode-copilot')) {
    warnings.push(`${label} uses WebSocket, which ${toolLabel} doesn't support. Check whether the server also offers HTTP.`)
  }
  if (server.transport === 'sse' && target === 'claude-code') {
    warnings.push(`${label} uses sse, which is deprecated in Claude Code. Switch to http if the server supports it.`)
  }

  const extras: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(server.extras)) {
    // The target's own rules decide "type", not the source file's. Only
    // Claude Code's "streamable-http" spelling is kept, where it's valid.
    if (key === 'type' && !(target === 'claude-code' && value === 'streamable-http')) continue
    if (ALL_TOOL_ONLY_FIELDS.has(key) && !TOOL_ONLY_FIELDS[target].includes(key)) {
      warnings.push(`${label}: "${key}" isn't supported by ${toolLabel}${target === 'vscode-copilot' ? "'s Copilot format" : ''}, so it was dropped.`)
    } else {
      extras[key] = value
    }
  }

  const notes = new Set<string>()
  const vars = (value: string) => convertVariables(value, target, notes)
  const converted: McpServer = {
    ...server,
    command: server.command === undefined ? undefined : vars(server.command),
    args: server.args.map(vars),
    env: mapStrings(server.env, vars),
    cwd: server.cwd === undefined ? undefined : vars(server.cwd),
    url: server.url === undefined ? undefined : vars(server.url),
    headers: mapStrings(server.headers, vars),
    extras,
  }
  for (const note of notes) warnings.push(`${label}: ${note}`)
  return converted
}

/** Write a whole config for any of the four tools, or VS Code's Copilot format. */
export function toFormat(config: McpConfig, target: ExportId): Conversion {
  const warnings: string[] = []
  const servers: Record<string, unknown> = {}
  for (const server of config.servers) {
    const converted = convertServer(server, target, warnings)
    // The Copilot format spells out "type" for every server, like VS Code's older format.
    if (converted) servers[server.name] = writeServer(converted, target === 'vscode-copilot' ? 'vscode' : target)
  }

  const file: Record<string, unknown> = {}
  if (target === 'vscode' && config.inputs.length) file.inputs = config.inputs
  file[target === 'vscode-copilot' ? 'mcpServers' : topLevelKey(target)] = servers
  if (target === 'vscode-copilot' && config.inputs.length) {
    warnings.push(`VS Code's Copilot format has no "inputs" prompts, so they were left out. Set the environment variables named above instead.`)
  } else if (target !== 'vscode' && config.inputs.length) {
    warnings.push(`The "inputs" prompts are a VS Code feature, so they were left out.`)
  }
  return { text: `${JSON.stringify(file, null, 2)}\n`, warnings }
}
