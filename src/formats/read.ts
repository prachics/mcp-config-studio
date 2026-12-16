import type { McpConfig, McpServer, PromptInput, ToolId, Transport } from '../model'
import { topLevelKey } from './validate'

const MODELLED = new Set(['type', 'command', 'args', 'env', 'cwd', 'url', 'headers'])

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function toTransport(type: unknown, hasUrl: boolean): Transport {
  if (type === 'sse' || type === 'ws' || type === 'stdio') return type
  if (type === 'http' || type === 'streamable-http') return 'http'
  return hasUrl ? 'http' : 'stdio'
}

function toStringMap(value: unknown): Record<string, string> {
  if (!isObject(value)) return {}
  const out: Record<string, string> = {}
  for (const [key, v] of Object.entries(value)) {
    if (typeof v === 'string') out[key] = v
    else if (typeof v === 'number') out[key] = String(v)
    else if (v === null) out[key] = ''
  }
  return out
}

function readServer(name: string, raw: Record<string, unknown>): McpServer {
  const extras: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (!MODELLED.has(key)) extras[key] = value
  }
  return {
    name,
    transport: toTransport(raw.type, typeof raw.url === 'string'),
    command: typeof raw.command === 'string' ? raw.command : undefined,
    args: Array.isArray(raw.args) ? raw.args.filter((a): a is string => typeof a === 'string') : [],
    env: toStringMap(raw.env),
    cwd: typeof raw.cwd === 'string' ? raw.cwd : undefined,
    url: typeof raw.url === 'string' ? raw.url : undefined,
    headers: toStringMap(raw.headers),
    extras,
  }
}

/**
 * Read a parsed config file into the internal model. Anything that isn't a
 * server object is skipped; validate() is what reports it.
 */
export function readConfig(value: unknown, format: ToolId): McpConfig {
  const config: McpConfig = { servers: [], inputs: [] }
  if (!isObject(value)) return config
  const servers = value[topLevelKey(format)]
  if (isObject(servers)) {
    for (const [name, raw] of Object.entries(servers)) {
      if (isObject(raw)) config.servers.push(readServer(name, raw))
    }
  }
  if (format === 'vscode' && Array.isArray(value.inputs)) {
    config.inputs = value.inputs.filter(
      (input): input is PromptInput => isObject(input) && typeof input.id === 'string' && typeof input.type === 'string',
    )
  }
  return config
}
