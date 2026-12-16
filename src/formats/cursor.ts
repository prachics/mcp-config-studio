import { z } from 'zod'
import { remoteFields, stdioFields } from './shared'

/**
 * .cursor/mcp.json (project) or ~/.cursor/mcp.json (global).
 * Stdio servers take type "stdio" and an optional envFile; remote servers
 * take url, headers and an optional OAuth `auth` block. Variables use
 * ${env:NAME}, ${userHome}, ${workspaceFolder} and friends.
 * Docs: https://cursor.com/docs/mcp (re-checked 16 Dec 2026)
 */
export const cursorStdioServer = z.looseObject({
  type: z.literal('stdio').optional(),
  ...stdioFields,
  envFile: z.string().optional(),
})

export const cursorRemoteServer = z.looseObject({
  type: z.enum(['http', 'sse', 'streamable-http']).optional(),
  ...remoteFields,
  auth: z
    .looseObject({
      CLIENT_ID: z.string(),
      CLIENT_SECRET: z.string().optional(),
      scopes: z.array(z.string()).optional(),
    })
    .optional(),
})

export const cursorServer = z.union([cursorStdioServer, cursorRemoteServer])

export const cursorConfig = z.looseObject({
  mcpServers: z.record(z.string(), cursorServer),
})

export type CursorConfig = z.infer<typeof cursorConfig>
