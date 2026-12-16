import { TOOL_LABELS, type ToolId } from '../model'
import { isSecretFlag, looksSecret } from '../secrets'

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
const HAS_VARIABLE = /\$\{[^}]+\}/

function variableFor(format: ToolId, name: string): string {
  return format === 'claude-code' ? `\${${name}}` : `\${env:${name}}`
}

/** A name like "LINEAR_TOKEN" from a server name and a suffix. */
function envName(server: string, suffix: string): string {
  const base = server.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  return base ? `${base}_${suffix}` : suffix
}

/** "npx", "npx.cmd" or "C:\\Program Files\\nodejs\\npx.cmd" all run npx. */
function isNpx(command: string): boolean {
  const base = command.split(/[\\/]/).pop()?.toLowerCase() ?? ''
  return base === 'npx' || base === 'npx.cmd' || base === 'npx.exe'
}

/** The args npx gets, also when started through Windows' cmd /c npx ... */
function npxArgs(command: unknown, args: unknown): unknown[] | undefined {
  if (typeof command !== 'string' || !Array.isArray(args)) return undefined
  if (isNpx(command)) return args
  const base = command.split(/[\\/]/).pop()?.toLowerCase()
  if ((base === 'cmd' || base === 'cmd.exe') && /^\/c$/i.test(String(args[0])) && typeof args[1] === 'string' && isNpx(args[1])) {
    return args.slice(2)
  }
  return undefined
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

  const forNpx = npxArgs(server.command, server.args)
  if (forNpx) {
    const spec = npxPackage(forNpx)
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
      if (value && looksSecret(key) && !HAS_VARIABLE.test(value)) {
        warnings.push({
          field: 'env',
          message: `${label}: ${key} is pasted as plain text. Use a variable instead, like ${variableFor(format, key)}, so the secret stays out of this file.`,
        })
      }
    }
    for (const [key, value] of stringEntries(server.headers)) {
      if (value && looksSecret(key) && !HAS_VARIABLE.test(value)) {
        warnings.push({
          field: 'headers',
          message: `${label}: the ${key} header is pasted as plain text. Use a variable instead, like ${
            /^authorization$/i.test(key) && /^bearer\s/i.test(value)
              ? `"Bearer ${variableFor(format, envName(name, 'TOKEN'))}"`
              : variableFor(format, envName(name, key.toUpperCase().replace(/[^A-Z0-9]+/g, '_')))
          }, so the secret stays out of this file.`,
        })
      }
    }
  }

  // A secret in args shows up in the list of running processes.
  if (Array.isArray(server.args)) {
    const args = server.args
    args.forEach((arg, i) => {
      if (typeof arg !== 'string') return
      const eq = arg.indexOf('=')
      const flag = eq > 0 ? arg.slice(0, eq) : arg
      const value = eq > 0 ? arg.slice(eq + 1) : args[i + 1]
      if (!isSecretFlag(flag) || typeof value !== 'string' || !value || HAS_VARIABLE.test(value)) return
      warnings.push({
        field: 'args',
        message: `${label}: ${flag} gets a secret as plain text in args, where anyone who can list running processes can read it. If the server reads it from an environment variable, move it to env instead.`,
      })
    })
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

