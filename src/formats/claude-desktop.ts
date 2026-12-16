import { z } from 'zod'
import { stdioFields } from './shared'

/**
 * claude_desktop_config.json. Only local (stdio) servers live in this file;
 * remote servers are added as Connectors inside the app.
 * Docs: https://modelcontextprotocol.io/docs/develop/connect-local-servers
 */
export const claudeDesktopServer = z.looseObject(stdioFields)

export const claudeDesktopConfig = z.looseObject({
  mcpServers: z.record(z.string(), claudeDesktopServer),
})

export type ClaudeDesktopConfig = z.infer<typeof claudeDesktopConfig>
