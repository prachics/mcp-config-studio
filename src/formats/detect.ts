import type { ToolId } from '../model'

export type DetectedFormat = ToolId | 'unknown'

type Json = Record<string, unknown>

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Cursor and VS Code style variables: ${env:NAME}, ${workspaceFolder}, ${userHome}. */
const CURSOR_VARIABLE = /\$\{(env:|workspaceFolder|userHome|pathSeparator|\/)/
/** Claude Code style variables: ${NAME} or ${NAME:-default}. */
const CLAUDE_CODE_VARIABLE = /\$\{[A-Za-z_][A-Za-z0-9_]*(:-[^}]*)?\}/

/**
 * Guess which tool a parsed config file is for.
 *
 * VS Code is the only tool with a `servers` key. The three `mcpServers` tools
 * are told apart by fields and variables only one of them uses. A config with
 * nothing tool-specific (only plain stdio servers) is called Claude Desktop,
 * because that file is the original format the others copied.
 */
export function detectFormat(json: unknown): DetectedFormat {
  if (!isObject(json)) return 'unknown'

  const hasServers = isObject(json.servers)
  const hasMcpServers = isObject(json.mcpServers)
  if (hasServers && hasMcpServers) return 'unknown'
  if (hasServers) return 'vscode'
  if (!hasMcpServers) return 'unknown'

  const servers = Object.values(json.mcpServers as Json).filter(isObject)
  const text = JSON.stringify(json.mcpServers)

  const looksLikeCursor =
    CURSOR_VARIABLE.test(text) ||
    servers.some(
      (s) => s.type === 'stdio' || 'envFile' in s || 'auth' in s || ('url' in s && !('type' in s)),
    )
  if (looksLikeCursor) return 'cursor'

  const looksLikeClaudeCode =
    CLAUDE_CODE_VARIABLE.test(text) || servers.some((s) => 'type' in s || 'url' in s)
  if (looksLikeClaudeCode) return 'claude-code'

  return 'claude-desktop'
}
