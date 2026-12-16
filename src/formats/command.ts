import type { McpServer } from '../model'
import { isSecretFlag, looksSecret, maskUrlSecrets } from '../secrets'

/**
 * Build shell commands that start a server, or test it with the MCP
 * Inspector, so a user can prove a config works. Nothing here runs
 * anything: it only writes text for the user to copy.
 */

export type Shell = 'posix' | 'powershell' | 'cmd'

export const SHELL_LABELS: Record<Shell, string> = {
  posix: 'macOS / Linux',
  powershell: 'PowerShell',
  cmd: 'Command Prompt',
}

export interface ShellCommand {
  /** The command, ready to paste into the shell. */
  text: string
  /** Things to know before running it, in plain English. */
  notes: string[]
}

/** A piece of a value: plain text, or something the shell fills in. */
type Part =
  | { kind: 'text'; text: string }
  | { kind: 'var'; name: string; fallback?: string }
  | { kind: 'cwd' }
  | { kind: 'home' }
  | { kind: 'sep' }

const VARIABLE = /\$\{([^}]+)\}/g
const PLAIN_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/

/** VS Code input ids like "github-token" become env names like GITHUB_TOKEN. */
const envNameFor = (id: string) => id.toUpperCase().replace(/[^A-Z0-9_]/g, '_')

interface Context {
  notes: Set<string>
  variables: Set<string>
  mask: boolean
}

/** Split a config value into text and the variables in it. */
function parts(value: string, ctx: Context, secret = false): Part[] {
  const out: Part[] = []
  const text = (t: string) => {
    if (t) out.push({ kind: 'text', text: secret && ctx.mask ? '•'.repeat(Math.min(t.length, 12)) : t })
  }
  let last = 0
  for (const match of value.matchAll(VARIABLE)) {
    text(value.slice(last, match.index))
    last = match.index + match[0].length
    const body = match[1]
    if (body.startsWith('env:') && PLAIN_NAME.test(body.slice(4))) {
      out.push({ kind: 'var', name: body.slice(4) })
    } else if (body.startsWith('input:')) {
      const name = envNameFor(body.slice('input:'.length))
      ctx.notes.add(`VS Code would prompt for ${match[0]}. Here it reads the environment variable ${name} instead.`)
      out.push({ kind: 'var', name })
    } else if (body === 'workspaceFolder') {
      out.push({ kind: 'cwd' })
      ctx.notes.add('${workspaceFolder} becomes the folder you run this in, so run it from your project folder.')
    } else if (body === 'userHome') {
      out.push({ kind: 'home' })
    } else if (body === 'pathSeparator' || body === '/') {
      out.push({ kind: 'sep' })
    } else if (/^[A-Za-z_][A-Za-z0-9_]*(:-.*)?$/.test(body)) {
      const [name, ...rest] = body.split(':-')
      out.push({ kind: 'var', name, fallback: rest.length ? rest.join(':-') : undefined })
    } else {
      ctx.notes.add(`${match[0]} is filled in by the editor, not the shell. Replace it with a real value.`)
      text(match[0])
    }
  }
  text(value.slice(last))
  for (const part of out) if (part.kind === 'var') ctx.variables.add(part.name)
  return out
}

const textOnly = (ps: Part[]): string | undefined =>
  ps.every((p) => p.kind === 'text') ? ps.map((p) => (p.kind === 'text' ? p.text : '')).join('') : undefined

// --- macOS and Linux (bash, zsh) ---

const POSIX_BARE = /^[A-Za-z0-9_@%+=:,./-]+$/
const posixSingle = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`
const posixDouble = (s: string) => s.replace(/[\\"$`]/g, '\\$&')

function quotePosix(ps: Part[]): string {
  const plain = textOnly(ps)
  if (plain !== undefined) return plain && POSIX_BARE.test(plain) ? plain : posixSingle(plain)
  return ps
    .map((p) => {
      switch (p.kind) {
        case 'text':
          return posixSingle(p.text)
        case 'var':
          return p.fallback === undefined ? `"\${${p.name}}"` : `"\${${p.name}:-${posixDouble(p.fallback)}}"`
        case 'cwd':
          return '"$PWD"'
        case 'home':
          return '"$HOME"'
        case 'sep':
          return '/'
      }
    })
    .join('')
}

// --- PowerShell ---

const PS_BARE = /^[A-Za-z0-9_.\\/:=+][A-Za-z0-9_.\\/:=+@-]*$|^--?[A-Za-z][A-Za-z0-9-]*$/
const psSingle = (s: string) => `'${s.replace(/'/g, "''")}'`
const psDouble = (s: string) => s.replace(/[`"$]/g, '`$&')

function quotePowerShell(ps: Part[]): string {
  const plain = textOnly(ps)
  if (plain !== undefined) return plain && PS_BARE.test(plain) ? plain : psSingle(plain)
  const inner = ps
    .map((p) => {
      switch (p.kind) {
        case 'text':
          return psDouble(p.text)
        case 'var':
          return p.fallback === undefined
            ? `$($env:${p.name})`
            : `$(if ($env:${p.name}) { $env:${p.name} } else { ${psSingle(p.fallback)} })`
        case 'cwd':
          return '$PWD'
        case 'home':
          return '$HOME'
        case 'sep':
          return '\\'
      }
    })
    .join('')
  return `"${inner}"`
}

// --- Command Prompt (cmd.exe) ---

const CMD_SPECIAL =
  'Some values have quotes or characters like % & | that Command Prompt treats specially. If it fails, use the PowerShell command instead.'
const CMD_BARE = /^[A-Za-z0-9_@+=:,.\\/-]+$/

/** Quote one argument the way Windows programs split their command line. */
function msvcQuote(s: string): string {
  let out = '"'
  let slashes = 0
  for (const ch of s) {
    if (ch === '\\') {
      slashes++
      continue
    }
    if (ch === '"') out += '\\'.repeat(slashes * 2 + 1) + '"'
    else out += '\\'.repeat(slashes) + ch
    slashes = 0
  }
  return `${out}${'\\'.repeat(slashes * 2)}"`
}

function cmdText(ps: Part[], ctx: Context): string {
  return ps
    .map((p) => {
      switch (p.kind) {
        case 'text':
          return p.text
        case 'var':
          if (p.fallback !== undefined) {
            ctx.notes.add(`Command Prompt has no default values, so the default in \${${p.name}:-${p.fallback}} is left out.`)
          }
          return `%${p.name}%`
        case 'cwd':
          return '%CD%'
        case 'home':
          return '%USERPROFILE%'
        case 'sep':
          return '\\'
      }
    })
    .join('')
}

function quoteCmd(ps: Part[], ctx: Context): string {
  const raw = cmdText(ps, ctx)
  if (ps.some((p) => p.kind === 'text' && /["%!^&|<>]/.test(p.text))) ctx.notes.add(CMD_SPECIAL)
  return raw && CMD_BARE.test(raw) ? raw : msvcQuote(raw)
}

// --- Putting it together ---

function quote(ps: Part[], shell: Shell, ctx: Context): string {
  if (shell === 'posix') return quotePosix(ps)
  if (shell === 'powershell') return quotePowerShell(ps)
  return quoteCmd(ps, ctx)
}

/** Which args hold a secret: the one after "--api-key", or a "--token=..." arg. */
function secretArgs(args: string[]): boolean[] {
  return args.map((arg, i) => {
    const eq = arg.indexOf('=')
    return (i > 0 && isSecretFlag(args[i - 1])) || (eq > 0 && isSecretFlag(arg.slice(0, eq)))
  })
}

function argParts(args: string[], ctx: Context): Part[][] {
  const secret = secretArgs(args)
  return args.map((arg, i) => {
    const eq = arg.indexOf('=')
    if (secret[i] && eq > 0 && !(i > 0 && isSecretFlag(args[i - 1]))) {
      return [...parts(arg.slice(0, eq + 1), ctx), ...parts(arg.slice(eq + 1), ctx, true)]
    }
    return parts(arg, ctx, secret[i])
  })
}

function envLine(name: string, value: Part[], shell: Shell, ctx: Context): string {
  if (shell === 'posix') return `${name}=${quotePosix(value)}`
  if (shell === 'powershell') return `$env:${name} = ${quotePowerShell(value.length ? value : [{ kind: 'text', text: '' }])}`
  if (value.some((p) => p.kind === 'text' && /["%!^&|<>]/.test(p.text))) ctx.notes.add(CMD_SPECIAL)
  return `set "${name}=${cmdText(value, ctx)}"`
}

function finish(lines: string[], ctx: Context): ShellCommand {
  const notes = [...ctx.notes]
  if (ctx.variables.size) {
    notes.unshift(`Set ${[...ctx.variables].join(', ')} in your shell first, the same way the tool would see ${ctx.variables.size === 1 ? 'it' : 'them'}.`)
  }
  return { text: lines.join(''), notes }
}

const newContext = (mask: boolean): Context => ({ notes: new Set(), variables: new Set(), mask })

/** A command that only runs on Windows: C:\\..., cmd, or a .cmd or .exe file. */
const WINDOWS_COMMAND = /^[A-Za-z]:\\|^cmd$|\.(cmd|exe|bat)$/i

function windowsNote(server: McpServer, shell: Shell, ctx: Context) {
  if (shell === 'posix' && WINDOWS_COMMAND.test(server.command ?? '')) {
    ctx.notes.add('This command is for Windows. Use the PowerShell or Command Prompt tab there.')
  }
}

/**
 * The command that starts a local (stdio) server, with its env and
 * working folder. A server that starts fine waits quietly for input.
 */
export function startCommand(server: McpServer, shell: Shell, options: { mask?: boolean } = {}): ShellCommand {
  const ctx = newContext(options.mask ?? false)
  windowsNote(server, shell, ctx)
  const command = parts(server.command ?? '', ctx)
  const args = argParts(server.args, ctx).map((a) => quote(a, shell, ctx))
  const env = Object.entries(server.env).map(([name, value]) => envLine(name, parts(value, ctx, looksSecret(name)), shell, ctx))
  const cwd = server.cwd ? parts(server.cwd, ctx) : undefined

  let program = quote(command, shell, ctx)
  // PowerShell needs the call operator to run a command written in quotes.
  if (shell === 'powershell' && /^['"]/.test(program)) program = `& ${program}`
  const run = [program, ...args].join(' ')

  const lines: string[] = []
  if (shell === 'posix') {
    if (cwd) lines.push(`cd ${quotePosix(cwd)} && `)
    lines.push([...env, run].join(' '))
  } else if (shell === 'powershell') {
    if (cwd) lines.push(`Set-Location ${quotePowerShell(cwd)}\n`)
    for (const line of env) lines.push(`${line}\n`)
    lines.push(run)
    if (server.args.some((a) => a.includes('"'))) {
      ctx.notes.add('Quotes inside args need PowerShell 7.3 or newer. Windows PowerShell 5.1 drops them.')
    }
  } else {
    if (cwd) lines.push(`cd /d ${quoteCmd(cwd, ctx)} && `)
    for (const line of env) lines.push(`${line} && `)
    lines.push(run)
  }
  if (shell !== 'posix' && Object.keys(server.env).length) {
    ctx.notes.add('The environment variables stay set in this window until you close it.')
  }
  return finish(lines, ctx)
}

const INSPECTOR = 'npx -y @modelcontextprotocol/inspector --cli'

/**
 * A command that connects to the server with the MCP Inspector's CLI and
 * lists its tools, which proves the server starts and speaks MCP.
 */
export function inspectorCommand(server: McpServer, shell: Shell, options: { mask?: boolean } = {}): ShellCommand {
  const ctx = newContext(options.mask ?? false)
  const q = (ps: Part[]) => quote(ps, shell, ctx)
  const flags: string[] = []

  let target: string[]
  if (server.transport === 'stdio') {
    windowsNote(server, shell, ctx)
    target = [q(parts(server.command ?? '', ctx)), ...argParts(server.args, ctx).map(q)]
    for (const [name, value] of Object.entries(server.env)) {
      flags.push('-e', q([{ kind: 'text', text: `${name}=` }, ...parts(value, ctx, looksSecret(name))]))
    }
    if (server.cwd) flags.push('--cwd', q(parts(server.cwd, ctx)))
  } else {
    const url = server.url ?? ''
    target = [q(parts(options.mask ? maskUrlSecrets(url) : url, ctx))]
    if (server.transport === 'ws') {
      ctx.notes.add("The MCP Inspector doesn't connect over WebSocket. Check whether the server also offers HTTP.")
    }
    flags.push('--transport', server.transport === 'sse' ? 'sse' : 'http')
    for (const [name, value] of Object.entries(server.headers)) {
      flags.push('--header', q([{ kind: 'text', text: `${name}: ` }, ...parts(value, ctx, looksSecret(name))]))
    }
  }
  flags.push('--method', 'tools/list')

  // Everything before "--" is the server to start; the Inspector's own options come after.
  const separator = server.transport === 'stdio' ? [shell === 'powershell' ? "'--'" : '--'] : []
  const text = [INSPECTOR, ...target, ...separator, ...flags].join(' ')
  if (shell === 'powershell' && server.args.some((a) => a.includes('"'))) {
    ctx.notes.add('Quotes inside args need PowerShell 7.3 or newer. Windows PowerShell 5.1 drops them.')
  }
  ctx.notes.add('It needs Node.js. It prints the server\'s tools if the server works, or the error if it doesn\'t.')
  return finish([text], ctx)
}
