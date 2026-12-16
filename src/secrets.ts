/** Names that usually hold a secret: API_KEY, GITHUB_TOKEN, Authorization... */
export const SECRET_NAME = /KEY|TOKEN|SECRET|PASSWORD|PASSWD|AUTH/i

export function looksSecret(name: string): boolean {
  return SECRET_NAME.test(name)
}
