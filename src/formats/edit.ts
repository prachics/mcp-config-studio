import { applyEdits, modify, type FormattingOptions } from 'jsonc-parser'
import type { McpServer, ToolId } from '../model'
import { topLevelKey } from './validate'
import { writeServer } from './write'

const formatting: FormattingOptions = { insertSpaces: true, tabSize: 2, eol: '\n' }

/**
 * Replace one server in the config text, leaving the rest of the file
 * (other servers, comments, spacing) exactly as it was.
 */
export function replaceServer(text: string, format: ToolId, name: string, server: McpServer): string {
  const edits = modify(text, [topLevelKey(format), name], writeServer(server, format), {
    formattingOptions: formatting,
  })
  return applyEdits(text, edits)
}
