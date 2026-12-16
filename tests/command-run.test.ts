import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { startCommand, type Shell } from '../src/formats/command'
import { emptyServer, type McpServer } from '../src/model'

// Run the generated command for real and check that the "server" receives
// every arg and env value exactly as the config wrote them. The server is a
// tiny Node script that prints what it got. bash runs everywhere; PowerShell
// runs where pwsh is installed (GitHub's Ubuntu runners have it).
const dir = mkdtempSync(join(tmpdir(), 'mcp-cmd-'))
const echo = join(dir, 'echo server.js')
writeFileSync(
  echo,
  `console.log(JSON.stringify({ args: process.argv.slice(2), env: { A: process.env.A, B: process.env.B, TOKEN: process.env.TOKEN }, cwd: process.cwd() }))`,
)

const UGLY_ARGS = [
  '-y',
  '@scope/pkg@1.0.0',
  'C:\\Users\\Jane Doe\\My Documents',
  'print("hello \\"world\\"")',
  "it's",
  '$HOME and `backticks` and $(not run)',
  '--label="a b"',
  'semi;colon & amp | pipe > out',
  '',
  'trailing\\',
]

const server: McpServer = {
  ...emptyServer('echo', 'stdio'),
  command: process.execPath,
  args: [echo, ...UGLY_ARGS],
  env: { A: 'say "hi" $USER', B: "it's ${TOKEN}", TOKEN: '${env:TOKEN}' },
  cwd: dir,
}

function hasPwsh(): boolean {
  return spawnSync('pwsh', ['-NoProfile', '-Command', 'exit 0']).status === 0
}

const run: Record<Exclude<Shell, 'cmd'>, (text: string) => string> = {
  posix: (text) => execFileSync('bash', ['-c', text], { env: { ...process.env, TOKEN: 'from-shell' } }).toString(),
  powershell: (text) =>
    execFileSync('pwsh', ['-NoProfile', '-NonInteractive', '-Command', text], { env: { ...process.env, TOKEN: 'from-shell' } }).toString(),
}

describe.each(['posix', 'powershell'] as const)('start command run in %s', (shell) => {
  it.runIf(shell === 'posix' || hasPwsh())('passes every arg and env value through unchanged', () => {
    const out = JSON.parse(run[shell](startCommand(server, shell).text))
    expect(out.args).toEqual(UGLY_ARGS)
    expect(out.env).toEqual({ A: 'say "hi" $USER', B: "it's from-shell", TOKEN: 'from-shell' })
    expect(out.cwd).toBe(dir)
  })
})
