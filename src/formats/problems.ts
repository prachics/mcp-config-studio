export type Severity = 'error' | 'warning'

export interface Problem {
  severity: Severity
  message: string
  /** 1-based line number in the pasted text. */
  line: number
  /** The server the problem belongs to, if any. */
  server?: string
}
