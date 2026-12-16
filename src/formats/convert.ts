import { TOOL_LABELS, type McpConfig, type McpServer, type ToolId } from '../model'
import { topLevelKey } from './validate'
import { writeServer } from './write'

export interface Conversion {
  /** The finished file, ready to copy or download. */
  text: string
  /** Everything that didn't carry over exactly, in plain English. */
  warnings: string[]
}

/** Fields only some tools understand. Others drop them, with a warning. */
const TOOL_ONLY_FIELDS: Record<ToolId, string[]> = {
  'claude-desktop': [],
  'claude-code': [],
  cursor: ['envFile', 'auth'],
  vscode: ['envFile', 'dev', 'sandbox'],
}
const ALL_TOOL_ONLY_FIELDS = new Set(Object.values(TOOL_ONLY_FIELDS).flat())

const VARIABLE = /\$\{([^}]+)\}/g

/** Editor variables Cursor and VS Code fill in, such as ${workspaceFolder}. */
const EDITOR_VARIABLES = new Set(['workspaceFolder', 'workspaceFolderBasename', 'userHome', 'pathSeparator', '/'])

/** VS Code input ids like "github-token" become env names like GITHUB_TOKEN. */
const envNameFor = (id: string) => id.toUpperCase().replace(/[^A-Z0-9_]/g, '_')

/** Rewrite every ${...} in one string for the target tool, collecting notes. */
function convertVariables(value: string, target: ToolId, notes: Set<string>): string {
  return value.replace(VARIABLE, (whole, body: string) => {
    if (target === 'claude-desktop') {
      notes.add(`Claude Desktop doesn't fill in variables like ${whole}. Replace them with real values before you save the file.`)
      return whole
    }
    if (body.startsWith('input:')) {
      if (target === 'vscode') return whole
      const name = envNameFor(body.slice('input:'.length))
      notes.add(`VS Code prompts like ${whole} have no match in ${TOOL_LABELS[target]}, so they became the environment variable ${name}. Set ${name} before starting the tool.`)
      return target === 'claude-code' ? `\${${name}}` : `\${env:${name}}`
    }
    if (body.startsWith('env:')) {
      const name = body.slice('env:'.length)
      return target === 'claude-code' ? `\${${name}}` : whole
    }
    if (!EDITOR_VARIABLES.has(body) && /^[A-Za-z_][A-Za-z0-9_]*(:-.*)?$/.test(body)) {
      // Claude Code style ${NAME} or ${NAME:-default}.
      const [name, fallback] = body.split(':-')
      if (target === 'claude-code') return whole
      if (fallback !== undefined) {
        notes.add(`${TOOL_LABELS[target]} has no default values for variables, so the default in ${whole} was dropped.`)
      }
      return `\${env:${name}}`
    }
    // ${workspaceFolder}, ${userHome} and similar editor variables.
    if (target === 'claude-code' || !EDITOR_VARIABLES.has(body)) {
      notes.add(`${TOOL_LABELS[target]} doesn't know ${whole}. It was kept as-is; replace it with a real value.`)
    }
    return whole
  })
}

function mapStrings(record: Record<string, string>, fn: (value: string) => string): Record<string, string> {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [key, fn(value)]))
}

function convertServer(server: McpServer, target: ToolId, warnings: string[]): McpServer | null {
  const label = `"${server.name}"`
  if (target === 'claude-desktop' && server.transport !== 'stdio') {
    warnings.push(`${label} is a remote server, which Claude Desktop doesn't read from this file, so it was left out. Add it in Claude Desktop under Settings > Connectors.`)
    return null
  }
  if (server.transport === 'ws' && (target === 'cursor' || target === 'vscode')) {
    warnings.push(`${label} uses WebSocket, which ${TOOL_LABELS[target]} doesn't support. Check whether the server also offers HTTP.`)
  }
  if (server.transport === 'sse' && target === 'claude-code') {
    warnings.push(`${label} uses sse, which is deprecated in Claude Code. Switch to http if the server supports it.`)
  }

  const extras: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(server.extras)) {
    // The target's own rules decide "type", not the source file's.
    if (key === 'type') continue
    if (ALL_TOOL_ONLY_FIELDS.has(key) && !TOOL_ONLY_FIELDS[target].includes(key)) {
      warnings.push(`${label}: "${key}" isn't supported by ${TOOL_LABELS[target]}, so it was dropped.`)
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

/** Write a whole config for any of the four tools. */
export function toFormat(config: McpConfig, target: ToolId): Conversion {
  const warnings: string[] = []
  const servers: Record<string, unknown> = {}
  for (const server of config.servers) {
    const converted = convertServer(server, target, warnings)
    if (converted) servers[server.name] = writeServer(converted, target)
  }

  const file: Record<string, unknown> = {}
  if (target === 'vscode' && config.inputs.length) file.inputs = config.inputs
  file[topLevelKey(target)] = servers
  if (target !== 'vscode' && config.inputs.length) {
    warnings.push(`The "inputs" prompts are a VS Code feature, so they were left out.`)
  }
  return { text: `${JSON.stringify(file, null, 2)}\n`, warnings }
}
