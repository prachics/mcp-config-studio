import type { z } from 'zod'
import type { ToolId } from '../model'
import { claudeCodeConfig } from './claude-code'
import { claudeDesktopConfig } from './claude-desktop'
import { cursorConfig } from './cursor'
import { vscodeConfig } from './vscode'

/** The Zod schema for each tool's whole config file. */
export const schemas: Record<ToolId, z.ZodType> = {
  'claude-desktop': claudeDesktopConfig,
  'claude-code': claudeCodeConfig,
  cursor: cursorConfig,
  vscode: vscodeConfig,
}
