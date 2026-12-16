import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ToolId } from '../src/model'

const root = join(import.meta.dirname, 'fixtures')

/** Read a fixture file as text, e.g. readFixture('cursor', 'valid.json'). */
export function readFixture(tool: ToolId | 'unknown', file: string): string {
  return readFileSync(join(root, tool, file), 'utf8')
}
