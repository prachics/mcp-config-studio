import { parseTree, type Node } from 'jsonc-parser'

/** Names that usually hold a secret: API_KEY, GITHUB_TOKEN, Authorization, Cookie... */
export const SECRET_NAME = /KEY|TOKEN|SECRET|PASSWORD|PASSWD|AUTH|COOKIE|CREDENTIAL/i

export function looksSecret(name: string): boolean {
  return SECRET_NAME.test(name)
}

/** A command-line flag whose value is a secret: --api-key, -token, --client-secret. */
const SECRET_FLAG = /^--?[\w.-]*(key|token|secret|password|passwd|auth|credential)[\w.-]*$/i

export function isSecretFlag(arg: string): boolean {
  return SECRET_FLAG.test(arg)
}

const KEY_VALUE = /"((?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)"/g
const HAS_VARIABLE = /\$\{[^}]+\}/
/** A query parameter in a url, like ?api_key=abc or &token=abc. */
const QUERY_PARAM = /[?&]([^=&#\s"]+)=([^&#\s"]*)/g

/** Replace secret query parameter values in a url with dots, for display only. */
export function maskUrlSecrets(url: string): string {
  return url.replace(QUERY_PARAM, (whole, name: string, value: string) =>
    value && looksSecret(name) && !HAS_VARIABLE.test(value) ? whole.slice(0, whole.length - value.length) + '•'.repeat(Math.min(value.length, 12)) : whole,
  )
}

/** A secret value's position in the text, not counting its quotes. */
export interface SecretRange {
  from: number
  to: number
}

/** Ranges for "name": "value" pairs, found with a regex so broken JSON still gets masked. */
function keyValueRanges(text: string): SecretRange[] {
  const ranges: SecretRange[] = []
  for (const match of text.matchAll(KEY_VALUE)) {
    const [whole, key, value] = match
    if (!value || !looksSecret(key) || HAS_VARIABLE.test(value)) continue
    const to = match.index + whole.length - 1
    ranges.push({ from: to - value.length, to })
  }
  return ranges
}

/** The raw text of a string node, without its quotes, and where it starts. */
function rawString(text: string, node: Node): { raw: string; start: number } {
  return { raw: text.slice(node.offset + 1, node.offset + node.length - 1), start: node.offset + 1 }
}

/** Ranges inside string values: secret flags in args, and secret query parameters in urls. */
function valueRanges(text: string): SecretRange[] {
  const root = parseTree(text, [], { allowTrailingComma: true, disallowComments: false })
  if (!root) return []
  const ranges: SecretRange[] = []
  const visit = (node: Node) => {
    if (node.type === 'array') {
      const items = node.children ?? []
      items.forEach((item, i) => {
        if (item.type !== 'string' || typeof item.value !== 'string') return
        const { raw, start } = rawString(text, item)
        const previous = items[i - 1]
        // "--api-key", "sk-..."
        if (previous?.type === 'string' && isSecretFlag(String(previous.value)) && raw && !HAS_VARIABLE.test(raw)) {
          ranges.push({ from: start, to: start + raw.length })
        }
        // "--api-key=sk-..."
        const eq = raw.indexOf('=')
        if (eq > 0 && isSecretFlag(raw.slice(0, eq)) && eq < raw.length - 1 && !HAS_VARIABLE.test(raw.slice(eq + 1))) {
          ranges.push({ from: start + eq + 1, to: start + raw.length })
        }
      })
    }
    if (node.type === 'string' && typeof node.value === 'string' && /^(https?|wss?):\/\//i.test(node.value)) {
      const { raw, start } = rawString(text, node)
      for (const match of raw.matchAll(QUERY_PARAM)) {
        const [whole, name, value] = match
        if (!value || !looksSecret(name) || HAS_VARIABLE.test(value)) continue
        const to = start + match.index + whole.length
        ranges.push({ from: to - value.length, to })
      }
    }
    node.children?.forEach(visit)
  }
  visit(root)
  return ranges
}

/**
 * Find secret values in config text: the values of secret-looking names
 * ("API_KEY": "...", "Authorization": "..."), values after secret flags in
 * args ("--api-key", "..." or "--token=..."), and secret query parameters
 * in urls (?api_key=...). Values that are only variables, like
 * ${env:TOKEN}, aren't secrets and are left alone. Ranges are sorted and
 * never overlap.
 */
export function findSecretRanges(text: string): SecretRange[] {
  const all = [...keyValueRanges(text), ...valueRanges(text)].sort((a, b) => a.from - b.from || b.to - a.to)
  const merged: SecretRange[] = []
  for (const range of all) {
    const last = merged.at(-1)
    if (last && range.from < last.to) last.to = Math.max(last.to, range.to)
    else merged.push({ ...range })
  }
  return merged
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
