import { z } from 'zod'

export const stringMap = z.record(z.string(), z.string())

/** Fields shared by every tool's stdio (local process) server. */
export const stdioFields = {
  command: z.string(),
  args: z.array(z.string()).optional(),
  env: stringMap.optional(),
  cwd: z.string().optional(),
}

/** Fields shared by every tool's remote (URL) server. */
export const remoteFields = {
  url: z.url({ protocol: /^https?$/ }),
  headers: stringMap.optional(),
}
