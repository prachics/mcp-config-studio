import { TOOL_LABELS, type ToolId } from '../model'

/** A warning about one server, before it is given a line number. */
export interface ServerWarning {
  /** The field the warning points at, or undefined for the server's name. */
  field?: string
  message: string
}

const KNOWN_FIELDS: Record<ToolId, string[]> = {
  'claude-desktop': ['command', 'args', 'env', 'cwd'],
  'claude-code': ['type', 'command', 'args', 'env', 'cwd', 'url', 'headers'],
  cursor: ['type', 'command', 'args', 'env', 'envFile', 'cwd', 'url', 'headers', 'auth'],
  vscode: ['type', 'command', 'args', 'env', 'envFile', 'cwd', 'url', 'headers', 'dev', 'sandbox'],
}

const SAFE_NAME = /^[A-Za-z0-9_-]+$/
const SECRET_NAME = /KEY|TOKEN|SECRET|PASSWORD|PASSWD|AUTH/i
const HAS_VARIABLE = /\$\{[^}]+\}/

function variableFor(format: ToolId, name: string): string {
  return format === 'claude-code' ? `\${${name}}` : `\${env:${name}}`
}

function isRelativePath(command: string): boolean {
  return command.startsWith('./') || command.startsWith('../') || command.startsWith('.\\') || command.startsWith('..\\')
}

/** The package npx will run: the first argument that isn't a flag. */
function npxPackage(args: unknown[]): string | undefined {
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (typeof arg !== 'string') return undefined
    if (arg === '-p' || arg === '--package') return typeof args[i + 1] === 'string' ? (args[i + 1] as string) : undefined
    if (arg.startsWith('--package=')) return arg.slice('--package='.length)
    if (!arg.startsWith('-')) return arg
  }
  return undefined
}

function isPinned(spec: string): boolean {
  // "@scope/pkg@1.2.3" or "pkg@1.2.3"; the version must be exact, not a tag.
  const at = spec.lastIndexOf('@')
  if (at <= 0) return false
  const version = spec.slice(at + 1)
  return /^\d+\.\d+\.\d+([-+][\w.-]+)?$/.test(version)
}

function stringEntries(value: unknown): [string, string][] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return []
  return Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
}

/** Warnings for one server. They never block export. */
export function serverWarnings(name: string, server: Record<string, unknown>, format: ToolId): ServerWarning[] {
  const warnings: ServerWarning[] = []
  const label = `"${name}"`

  if (!SAFE_NAME.test(name)) {
    const suggestion = name.trim().replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'my-server'
    warnings.push({
      message: `${label}: server names work best with only letters, numbers, - and _. Some tools reject others; try "${suggestion}".`,
    })
  }

  if (typeof server.command === 'string' && isRelativePath(server.command)) {
    warnings.push({
      field: 'command',
      message: `${label}: command "${server.command}" is a relative path, so it depends on the folder the tool starts in. Use a full path.`,
    })
  }

  if (server.command === 'npx' && Array.isArray(server.args)) {
    const spec = npxPackage(server.args)
    if (spec && !isPinned(spec)) {
      const bare = spec.replace(/(.)@[^/]*$/, '$1')
      warnings.push({
        field: 'args',
        message: `${label}: npx will run whatever version of "${bare}" is newest each time. Pin an exact version, like "${bare}@1.2.3".`,
      })
    }
  }

  // Claude Desktop has no variable syntax, so a plain value is the only option there.
  if (format !== 'claude-desktop') {
    for (const [key, value] of stringEntries(server.env)) {
      if (value && SECRET_NAME.test(key) && !HAS_VARIABLE.test(value)) {
        warnings.push({
          field: 'env',
          message: `${label}: ${key} is pasted as plain text. Use a variable instead, like ${variableFor(format, key)}, so the secret stays out of this file.`,
        })
      }
    }
    for (const [key, value] of stringEntries(server.headers)) {
      if (value && SECRET_NAME.test(key) && !HAS_VARIABLE.test(value)) {
        warnings.push({
          field: 'headers',
          message: `${label}: the ${key} header is pasted as plain text. Use a variable instead, like ${variableFor(format, 'API_TOKEN')}, so the secret stays out of this file.`,
        })
      }
    }
  }

  for (const field of Object.keys(server)) {
    if (!KNOWN_FIELDS[format].includes(field)) {
      warnings.push({
        field,
        message: `${label}: "${field}" isn't a field ${TOOL_LABELS[format]} knows, so it may be ignored. It is kept as-is.`,
      })
    }
  }

  if (format === 'claude-code' && server.type === 'sse') {
    warnings.push({
      field: 'type',
      message: `${label}: the sse transport is deprecated in Claude Code. Use "type": "http" if the server supports it.`,
    })
  }

  if (format === 'cursor' && 'command' in server && !('type' in server)) {
    warnings.push({ message: `${label}: Cursor now expects "type": "stdio" for local servers. Add it.` })
  }

  return warnings
}

