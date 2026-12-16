import { applyEdits, findNodeAtLocation, modify, parseTree, type FormattingOptions } from 'jsonc-parser'
import { emptyServer, type McpServer, type ToolId, type Transport } from '../model'
import { topLevelKey } from './validate'
import { writeServer } from './write'

const formatting: FormattingOptions = { insertSpaces: true, tabSize: 2, eol: '\n' }

function set(text: string, path: string[], value: unknown): string {
  return applyEdits(text, modify(text, path, value, { formattingOptions: formatting }))
}

/** The server names in the text, in file order. */
export function serverNames(text: string, format: ToolId): string[] {
  const root = parseTree(text)
  const servers = root && findNodeAtLocation(root, [topLevelKey(format)])
  return (servers?.children ?? []).map((property) => String(property.children?.[0]?.value))
}

/** "name", or "name-2", "name-3"... whichever is free. */
export function uniqueName(base: string, taken: string[]): string {
  if (!taken.includes(base)) return base
  let n = 2
  while (taken.includes(`${base}-${n}`)) n++
  return `${base}-${n}`
}

/**
 * Replace one server in the config text, leaving the rest of the file
 * (other servers, comments, spacing) exactly as it was.
 */
export function replaceServer(text: string, format: ToolId, name: string, server: McpServer): string {
  return set(text, [topLevelKey(format), name], writeServer(server, format))
}

/** Add a new empty server, creating the file if the text is empty. Returns the new text and name. */
export function addServer(text: string, format: ToolId, transport: Transport): { text: string; name: string } {
  const base = text.trim() ? text : `{\n  "${topLevelKey(format)}": {}\n}\n`
  const name = uniqueName(transport === 'stdio' ? 'new-server' : 'new-remote-server', serverNames(base, format))
  const server = emptyServer(name, transport)
  if (transport === 'stdio') server.command = ''
  else server.url = 'https://'
  return { text: replaceServer(base, format, name, server), name }
}

export function deleteServer(text: string, format: ToolId, name: string): string {
  return set(text, [topLevelKey(format), name], undefined)
}

export function duplicateServer(text: string, format: ToolId, server: McpServer): { text: string; name: string } {
  const name = uniqueName(`${server.name}-copy`, serverNames(text, format))
  return { text: replaceServer(text, format, name, { ...server, name }), name }
}

/**
 * Rename a server by changing only its key, so its position, contents and
 * comments stay put. Returns null if the new name is empty or taken.
 */
export function renameServer(text: string, format: ToolId, from: string, to: string): string | null {
  const name = to.trim()
  if (!name || (name !== from && serverNames(text, format).includes(name))) return null
  const root = parseTree(text)
  const property = root && findNodeAtLocation(root, [topLevelKey(format), from])?.parent
  const key = property?.children?.[0]
  if (!key) return null
  return text.slice(0, key.offset) + JSON.stringify(name) + text.slice(key.offset + key.length)
}
