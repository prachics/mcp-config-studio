import { findNodeAtLocation, getNodeValue, type Node } from 'jsonc-parser'
import { TOOL_LABELS, type ToolId } from '../model'
import { parseJson, positionAt } from './parse'
import type { Problem } from './problems'
import { serverWarnings } from './warnings'

export const MAX_FILE_BYTES = 1024 * 1024

const CLAUDE_CODE_TYPES = ['stdio', 'http', 'sse', 'ws', 'streamable-http']
const VSCODE_TYPES = ['stdio', 'http', 'sse']
const INPUT_VARIABLE = /\$\{input:([^}]+)\}/g

export function topLevelKey(format: ToolId): 'servers' | 'mcpServers' {
  return format === 'vscode' ? 'servers' : 'mcpServers'
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Check a config file's text against one tool's rules.
 * Returns every problem found, each with a plain-English message and a line.
 */
export function validate(text: string, format: ToolId): Problem[] {
  if (new TextEncoder().encode(text).length > MAX_FILE_BYTES) {
    return [{ severity: 'error', line: 1, message: 'This file is over 1 MB, which is too big for an MCP config. Check that you pasted the right file.' }]
  }

  const parsed = parseJson(text, { allowComments: format === 'vscode' })
  if (!parsed.ok) return [parsed.problem]

  const problems: Problem[] = []
  const lineOf = (node: Node) => positionAt(text, node.offset).line
  const error = (node: Node, message: string) => problems.push({ severity: 'error', line: lineOf(node), message })

  const root = parsed.root
  const key = topLevelKey(format)
  const tool = TOOL_LABELS[format]
  const serversNode = findNodeAtLocation(root, [key])

  if (root.type !== 'object') {
    error(root, `The file must be a JSON object, like {"${key}": {}}.`)
    return problems
  }
  if (!serversNode) {
    const hint = format === 'vscode' && findNodeAtLocation(root, ['mcpServers']) ? ' (not "mcpServers")' : ''
    error(root, `No "${key}" key found. ${tool} lists its servers under "${key}"${hint}.`)
    return problems
  }
  if (serversNode.type !== 'object') {
    error(serversNode, `"${key}" must be an object with one entry per server, like {"my-server": {...}}.`)
    return problems
  }

  if (!serversNode.children?.length) {
    problems.push({ severity: 'warning', line: lineOf(serversNode), message: `"${key}" is empty, so there are no servers to check yet. Add one with the Add server button.` })
  }

  // ~/.claude.json keeps most servers per project folder, not at the top.
  if (format === 'claude-code') {
    const projects = findNodeAtLocation(root, ['projects'])
    const value: unknown = projects ? getNodeValue(projects) : undefined
    const nested = isPlainObject(value)
      ? Object.values(value).filter((p) => isPlainObject(p) && isPlainObject(p.mcpServers) && Object.keys(p.mcpServers).length)
          .length
      : 0
    if (projects && nested) {
      problems.push({
        severity: 'warning',
        line: lineOf(projects),
        message: `This looks like ~/.claude.json: ${nested} project folder${nested === 1 ? ' has' : 's have'} servers under "projects", which this app doesn't check. Copy a project's "mcpServers" into its own file to check it.`,
      })
    }
  }

  const inputIds = new Set<string>()
  if (format === 'vscode') {
    const inputsNode = findNodeAtLocation(root, ['inputs'])
    const inputs: unknown = inputsNode ? getNodeValue(inputsNode) : []
    if (Array.isArray(inputs)) {
      for (const input of inputs) {
        if (isPlainObject(input) && typeof input.id === 'string') inputIds.add(input.id)
      }
    }
  }

  // JSON tools keep only the last of two keys with the same name, so the
  // first server would vanish without a word.
  const firstLine = new Map<string, number>()
  for (const property of serversNode.children ?? []) {
    const nameNode = property.children?.[0]
    if (!nameNode) continue
    const name = String(nameNode.value)
    const earlier = firstLine.get(name)
    if (earlier === undefined) firstLine.set(name, lineOf(nameNode))
    else {
      problems.push({
        severity: 'error',
        line: lineOf(nameNode),
        server: name,
        message: `Two servers are named "${name}" (lines ${earlier} and ${lineOf(nameNode)}). ${tool} keeps only the last one, so rename or remove one of them.`,
      })
    }
  }

  for (const property of serversNode.children ?? []) {
    const [nameNode, serverNode] = property.children ?? []
    if (!nameNode || !serverNode) continue
    const name = String(nameNode.value)
    const label = `"${name}"`
    const error = (node: Node, message: string) =>
      problems.push({ severity: 'error', line: lineOf(node), message, server: name })

    if (serverNode.type !== 'object') {
      error(nameNode, `${label} must be an object with a command or a url.`)
      continue
    }

    const field = (fieldName: string) => findNodeAtLocation(serverNode, [fieldName])
    const server = getNodeValue(serverNode) as Record<string, unknown>
    const hasCommand = 'command' in server
    const hasUrl = 'url' in server
    const typeNode = field('type')
    const type = typeof server.type === 'string' ? server.type : undefined

    if (!hasCommand && !hasUrl) {
      error(nameNode, `${label} has no command or url. Add a command for a local server or a url for a remote one.`)
    }
    if (hasCommand && hasUrl) {
      error(nameNode, `${label} has both a command and a url. Keep command for a local server or url for a remote one, not both.`)
    }

    const args = field('args')
    if (args && !(Array.isArray(server.args) && server.args.every((a) => typeof a === 'string'))) {
      error(args, `${label}: args must be a list of text values, like ["-y", "pkg"].`)
    }

    const env = field('env')
    if (env) {
      const allowed = (v: unknown) =>
        typeof v === 'string' || (format === 'vscode' && (typeof v === 'number' || v === null))
      if (!(isPlainObject(server.env) && Object.values(server.env).every(allowed))) {
        error(env, `${label}: env must be an object of text values, like {"API_KEY": "..."}.`)
      }
    }

    const headers = field('headers')
    if (headers && !(isPlainObject(server.headers) && Object.values(server.headers).every((v) => typeof v === 'string'))) {
      error(headers, `${label}: headers must be an object of text values, like {"Authorization": "Bearer ..."}.`)
    }

    const url = field('url')
    if (url && !(typeof server.url === 'string' && isHttpUrl(server.url))) {
      error(url, `${label}: url must be a full web address that starts with http:// or https://.`)
    }

    if (format === 'claude-desktop' && hasUrl) {
      error(nameNode, `${label} is a remote server, which Claude Desktop doesn't read from this file. Add it in Claude Desktop under Settings > Connectors instead.`)
    }

    if (format === 'claude-code') {
      if (hasUrl && !typeNode) {
        error(nameNode, `${label}: Claude Code needs a type for remote servers. Add "type": "http".`)
      }
      if (typeNode && !(type && CLAUDE_CODE_TYPES.includes(type))) {
        error(typeNode, `${label}: type ${JSON.stringify(server.type)} isn't supported by Claude Code. Use "stdio", "http", "sse", "ws" or "streamable-http".`)
      }
    }

    if (format === 'vscode') {
      if (!typeNode) {
        const suggestion = hasUrl ? 'http' : 'stdio'
        error(nameNode, `${label}: VS Code needs a type for every server. Add "type": "${suggestion}".`)
      } else if (!(type && VSCODE_TYPES.includes(type))) {
        error(typeNode, `${label}: type ${JSON.stringify(server.type)} isn't supported by VS Code. Use "stdio", "http" or "sse".`)
      }
      const usedIds = new Set(Array.from(JSON.stringify(server).matchAll(INPUT_VARIABLE), (m) => m[1]))
      for (const id of usedIds) {
        if (!inputIds.has(id)) {
          error(nameNode, `${label} uses \${input:${id}}, but "inputs" has no entry with "id": "${id}".`)
        }
      }
    }

    for (const warning of serverWarnings(name, server, format)) {
      const at = (warning.field && field(warning.field)?.parent?.children?.[0]) || nameNode
      problems.push({ severity: 'warning', line: lineOf(at), message: warning.message, server: name })
    }
  }

  // Errors first, then warnings, each in line order.
  return problems.sort((a, b) => (a.severity === b.severity ? a.line - b.line : a.severity === 'error' ? -1 : 1))
}
