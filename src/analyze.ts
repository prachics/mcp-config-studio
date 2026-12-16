import { parse } from 'jsonc-parser'
import { detectFormat, type DetectedFormat } from './formats/detect'
import type { Problem } from './formats/problems'
import { validate } from './formats/validate'
import { readConfig } from './formats/read'
import type { McpConfig, ToolId } from './model'

export interface Analysis {
  /** What the app guessed from the text. */
  detected: DetectedFormat
  /** The format used for checking: the user's pick, or the guess. */
  format: DetectedFormat
  problems: Problem[]
  /** The servers read from the text, or null when the tool is unknown. */
  config: McpConfig | null
}

/**
 * Detect the tool and check the text in one go. `chosen` is the tool the
 * user picked by hand, which wins over the guess.
 */
export function analyze(text: string, chosen?: ToolId): Analysis {
  // A forgiving parse, so a typo doesn't stop us guessing the tool.
  const value: unknown = text.trim() ? parse(text, [], { allowTrailingComma: true }) : undefined
  const detected = value === undefined ? 'unknown' : detectFormat(value)
  const format = chosen ?? detected
  if (!text.trim()) return { detected, format, problems: [], config: null }
  if (format === 'unknown') {
    // Still report broken JSON, using the strictest rules.
    const problems = validate(text, 'claude-desktop').filter((p) => p.message.startsWith('Not valid JSON'))
    return { detected, format, problems, config: null }
  }
  return { detected, format, problems: validate(text, format), config: readConfig(value, format) }
}
