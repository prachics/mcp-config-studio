import { parseTree, type Node, type ParseError } from 'jsonc-parser'
import type { Problem } from './problems'

/** Turn a character offset into a 1-based line and column. */
export function positionAt(text: string, offset: number): { line: number; column: number } {
  let line = 1
  let lineStart = 0
  for (let i = 0; i < offset && i < text.length; i++) {
    if (text[i] === '\n') {
      line++
      lineStart = i + 1
    }
  }
  return { line, column: offset - lineStart + 1 }
}

// jsonc-parser's ParseErrorCode values (it ships them as a const enum).
const INVALID_SYMBOL = 1
const PROPERTY_NAME_EXPECTED = 3
const VALUE_EXPECTED = 4
const COLON_EXPECTED = 5
const COMMA_EXPECTED = 6
const CLOSE_BRACE_EXPECTED = 7
const CLOSE_BRACKET_EXPECTED = 8
const INVALID_COMMENT_TOKEN = 10
const UNEXPECTED_END_OF_STRING = 12
const INVALID_ESCAPE_CHARACTER = 15

const CURLY_QUOTES = /[\u201C\u201D\u2018\u2019]/

function previousNonSpace(text: string, offset: number): string {
  for (let i = offset - 1; i >= 0; i--) {
    if (!/\s/.test(text[i])) return text[i]
  }
  return ''
}

/** Explain a parse error in plain English, naming the likely fix. */
function explain(text: string, error: ParseError): string {
  const next = text[error.offset] ?? ''
  if (CURLY_QUOTES.test(next)) {
    return 'these are curly quotes (“ ”), which a word processor or chat app adds. Replace them with straight double quotes (").'
  }
  if (error.error === INVALID_ESCAPE_CHARACTER || (next === '\\' && error.error !== UNEXPECTED_END_OF_STRING)) {
    return 'a single backslash starts an escape in JSON. In Windows paths write each one twice, like "C:\\\\Users\\\\me".'
  }
  if (
    (error.error === PROPERTY_NAME_EXPECTED || error.error === VALUE_EXPECTED) &&
    previousNonSpace(text, error.offset) === ','
  ) {
    return 'there is a trailing comma after the last item. Remove that comma.'
  }
  if (error.error === INVALID_SYMBOL && /^[A-Za-z_][\w-]*\s*:/.test(text.slice(error.offset))) {
    return 'property names need double quotes, like "command".'
  }
  switch (error.error) {
    case INVALID_SYMBOL:
      return next === "'"
        ? 'use double quotes, not single quotes.'
        : 'this character is not allowed here. Text values need double quotes.'
    case PROPERTY_NAME_EXPECTED:
      return next === "'" || /[A-Za-z_]/.test(next)
        ? 'property names need double quotes, like "command".'
        : 'a property name in double quotes was expected here.'
    case VALUE_EXPECTED:
      return next === "'"
        ? "text values need double quotes, not single quotes."
        : 'a value was expected here, such as "text", a number, a list or an object.'
    case COLON_EXPECTED:
      return 'a colon (:) is missing between a name and its value.'
    case COMMA_EXPECTED:
      return 'a comma is missing between two items.'
    case CLOSE_BRACE_EXPECTED:
      return 'a closing brace } is missing.'
    case CLOSE_BRACKET_EXPECTED:
      return 'a closing bracket ] is missing.'
    case INVALID_COMMENT_TOKEN:
      return 'comments are not allowed in this file. Remove the // or /* */ comment.'
    case UNEXPECTED_END_OF_STRING:
      return 'a closing double quote is missing.'
    default:
      return 'something is out of place here, often a quote, comma or bracket.'
  }
}

export type ParseResult =
  | { ok: true; root: Node }
  | { ok: false; problem: Problem }

/**
 * Parse JSON while keeping positions, so every problem can point at a line.
 * Only VS Code's mcp.json allows comments.
 */
export function parseJson(text: string, options: { allowComments: boolean }): ParseResult {
  const errors: ParseError[] = []
  const root = parseTree(text, errors, {
    disallowComments: !options.allowComments,
    allowTrailingComma: false,
    allowEmptyContent: false,
  })
  const first = errors[0]
  if (first || !root) {
    const offset = first?.offset ?? 0
    const { line, column } = positionAt(text, offset)
    const reason = first ? explain(text, first) : 'the file is empty.'
    return {
      ok: false,
      problem: { severity: 'error', line, message: `Not valid JSON (column ${column}): ${reason}` },
    }
  }
  return { ok: true, root }
}
