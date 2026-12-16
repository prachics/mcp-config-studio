/**
 * The internal model: one shape that every tool's config is read into and
 * written out from. Format-specific code lives in src/formats.
 */

export const TOOL_IDS = ['claude-desktop', 'claude-code', 'cursor', 'vscode'] as const
export type ToolId = (typeof TOOL_IDS)[number]

export const TOOL_LABELS: Record<ToolId, string> = {
  'claude-desktop': 'Claude Desktop',
  'claude-code': 'Claude Code',
  cursor: 'Cursor',
  vscode: 'VS Code',
}

/** How the app talks to a server: a local process (stdio) or a remote URL. */
export type Transport = 'stdio' | 'http' | 'sse' | 'ws'

export interface McpServer {
  name: string
  transport: Transport
  command?: string
  args: string[]
  env: Record<string, string>
  cwd?: string
  url?: string
  headers: Record<string, string>
  /** Fields this app doesn't model, kept as-is so nothing is lost. */
  extras: Record<string, unknown>
}

/** A VS Code `inputs` entry: a value VS Code asks the user for at start-up. */
export interface PromptInput {
  id: string
  type: string
  description?: string
  password?: boolean
}

export interface McpConfig {
  servers: McpServer[]
  inputs: PromptInput[]
}

export function emptyServer(name: string, transport: Transport = 'stdio'): McpServer {
  return { name, transport, args: [], env: {}, headers: {}, extras: {} }
}
