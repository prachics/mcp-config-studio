import type { McpServer, ToolId } from '../model'

/**
 * Turn one server from the internal model into the JSON object a tool
 * expects. Empty lists and maps are left out to keep the file short.
 */
export function writeServer(server: McpServer, format: ToolId): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (server.transport === 'stdio') {
    if (format === 'cursor' || format === 'vscode') out.type = 'stdio'
    out.command = server.command ?? ''
    if (server.args.length) out.args = [...server.args]
    if (Object.keys(server.env).length) out.env = { ...server.env }
    if (server.cwd) out.cwd = server.cwd
  } else {
    // Cursor works out the transport from the url, so it needs no type.
    if (format !== 'cursor' && format !== 'claude-desktop') out.type = server.transport
    out.url = server.url ?? ''
    if (Object.keys(server.headers).length) out.headers = { ...server.headers }
  }
  for (const [key, value] of Object.entries(server.extras)) {
    // Keep the file's own spelling, such as "streamable-http" for http.
    if (key === 'type' && 'type' in out && typeMatches(value, server)) out.type = value
    if (key in out) continue
    // Keep a "type" from the file only if it still matches the transport.
    if (key === 'type' && !typeMatches(value, server)) continue
    out[key] = value
  }
  // Put "type" first, where people expect it.
  if ('type' in out) {
    const { type, ...rest } = out
    return { type, ...rest }
  }
  return out
}

function typeMatches(type: unknown, server: McpServer): boolean {
  if (server.transport === 'http') return type === 'http' || type === 'streamable-http'
  return type === server.transport
}
