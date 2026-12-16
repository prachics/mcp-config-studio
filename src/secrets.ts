/** Names that usually hold a secret: API_KEY, GITHUB_TOKEN, Authorization... */
export const SECRET_NAME = /KEY|TOKEN|SECRET|PASSWORD|PASSWD|AUTH/i

export function looksSecret(name: string): boolean {
  return SECRET_NAME.test(name)
}

const KEY_VALUE = /"((?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)"/g
const HAS_VARIABLE = /\$\{[^}]+\}/

/** A secret value's position in the text, not counting its quotes. */
export interface SecretRange {
  from: number
  to: number
}

/**
 * Find the values of secret-looking names ("API_KEY": "...", "Authorization":
 * "...") in config text. Values that are only variables, like ${env:TOKEN},
 * aren't secrets and are left alone.
 */
export function findSecretRanges(text: string): SecretRange[] {
  const ranges: SecretRange[] = []
  for (const match of text.matchAll(KEY_VALUE)) {
    const [whole, key, value] = match
    if (!value || !looksSecret(key) || HAS_VARIABLE.test(value)) continue
    const to = match.index + whole.length - 1
    ranges.push({ from: to - value.length, to })
  }
  return ranges
}

/** Replace every secret value with dots, for display only. */
export function maskSecrets(text: string): string {
  let out = ''
  let last = 0
  for (const { from, to } of findSecretRanges(text)) {
    out += text.slice(last, from) + '•'.repeat(Math.min(to - from, 12))
    last = to
  }
  return out + text.slice(last)
}
