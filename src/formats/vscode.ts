import { z } from 'zod'
import { remoteFields } from './shared'

/**
 * .vscode/mcp.json. The top-level key is `servers`, not `mcpServers`, and
 * `inputs` defines values VS Code prompts for, used as ${input:id}.
 * Docs: https://code.visualstudio.com/docs/agents/reference/mcp-configuration
 */
export const vscodeStdioServer = z.looseObject({
  type: z.literal('stdio'),
  command: z.string(),
  args: z.array(z.string()).optional(),
  // VS Code also allows numbers and null in env.
  env: z.record(z.string(), z.union([z.string(), z.number(), z.null()])).optional(),
  envFile: z.string().optional(),
  cwd: z.string().optional(),
})

export const vscodeRemoteServer = z.looseObject({
  type: z.enum(['http', 'sse']),
  ...remoteFields,
})

export const vscodeServer = z.discriminatedUnion('type', [vscodeStdioServer, vscodeRemoteServer])

export const vscodeInput = z.looseObject({
  type: z.string(),
  id: z.string(),
  description: z.string().optional(),
  password: z.boolean().optional(),
})

export const vscodeConfig = z.looseObject({
  servers: z.record(z.string(), vscodeServer),
  inputs: z.array(vscodeInput).optional(),
})

export type VscodeConfig = z.infer<typeof vscodeConfig>
