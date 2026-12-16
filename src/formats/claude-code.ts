import { z } from 'zod'
import { remoteFields, stdioFields } from './shared'

/**
 * .mcp.json at the project root. No `type` means stdio; remote servers need
 * an explicit type. Variables use ${VAR} or ${VAR:-default}.
 * Docs: https://code.claude.com/docs/en/mcp
 */
export const claudeCodeStdioServer = z.looseObject({
  type: z.literal('stdio').optional(),
  ...stdioFields,
})

export const claudeCodeRemoteServer = z.looseObject({
  type: z.enum(['http', 'sse', 'ws', 'streamable-http']),
  ...remoteFields,
})

export const claudeCodeServer = z.union([claudeCodeStdioServer, claudeCodeRemoteServer])

export const claudeCodeConfig = z.looseObject({
  mcpServers: z.record(z.string(), claudeCodeServer),
})

export type ClaudeCodeConfig = z.infer<typeof claudeCodeConfig>
