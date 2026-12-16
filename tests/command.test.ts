import { describe, expect, it } from 'vitest'
import { inspectorCommand, startCommand } from '../src/formats/command'
import { emptyServer, type McpServer } from '../src/model'

const stdio = (patch: Partial<McpServer>): McpServer => ({ ...emptyServer('s', 'stdio'), command: 'npx', ...patch })

describe('startCommand', () => {
  const server = stdio({
    command: 'C:\\Program Files\\nodejs\\npx.cmd',
    args: ['-y', '@modelcontextprotocol/server-filesystem@2025.8.21', 'C:\\Users\\Jane Doe\\My Docs'],
    env: { API_KEY: '${env:FS_KEY}', GREETING: "it's \"fine\"" },
  })

  it('macOS / Linux: env first, single quotes, variables in double quotes', () => {
    expect(startCommand(server, 'posix').text).toBe(
      `API_KEY="\${FS_KEY}" GREETING='it'\\''s "fine"' 'C:\\Program Files\\nodejs\\npx.cmd' -y @modelcontextprotocol/server-filesystem@2025.8.21 'C:\\Users\\Jane Doe\\My Docs'`,
    )
  })

  it('PowerShell: $env lines, & for a quoted command', () => {
    expect(startCommand(server, 'powershell').text).toBe(
      [
        '$env:API_KEY = "$($env:FS_KEY)"',
        `$env:GREETING = 'it''s "fine"'`,
        `& 'C:\\Program Files\\nodejs\\npx.cmd' -y '@modelcontextprotocol/server-filesystem@2025.8.21' 'C:\\Users\\Jane Doe\\My Docs'`,
      ].join('\n'),
    )
  })

  it('Command Prompt: set "NAME=value" and Windows-style quotes', () => {
    const { text, notes } = startCommand(server, 'cmd')
    expect(text).toBe(
      `set "API_KEY=%FS_KEY%" && set "GREETING=it's "fine"" && "C:\\Program Files\\nodejs\\npx.cmd" -y @modelcontextprotocol/server-filesystem@2025.8.21 "C:\\Users\\Jane Doe\\My Docs"`,
    )
    expect(notes.join(' ')).toMatch(/use the PowerShell command instead/)
  })

  it('names the variables to set first', () => {
    expect(startCommand(server, 'posix').notes[0]).toBe('Set FS_KEY in your shell first, the same way the tool would see it.')
  })

  it('goes to the working folder first', () => {
    expect(startCommand(stdio({ cwd: '/srv/my app' }), 'posix').text).toBe(`cd '/srv/my app' && npx`)
    expect(startCommand(stdio({ cwd: 'D:\\work' }), 'cmd').text).toBe('cd /d D:\\work && npx')
  })

  it('fills in ${workspaceFolder}, ${userHome} and a default value', () => {
    const s = stdio({ args: ['${workspaceFolder}/docs', '${userHome}', '${PORT:-3000}'] })
    expect(startCommand(s, 'posix').text).toBe(`npx "$PWD"'/docs' "$HOME" "\${PORT:-3000}"`)
    expect(startCommand(s, 'powershell').text).toBe(`npx "$PWD/docs" "$HOME" "$(if ($env:PORT) { $env:PORT } else { '3000' })"`)
    expect(startCommand(s, 'cmd').text).toBe('npx "%CD%/docs" "%USERPROFILE%" "%PORT%"')
  })

  it('hides secrets when asked, in env and after secret flags', () => {
    const s = stdio({ args: ['--api-key', 'sk-not-real', '--token=abc123'], env: { GITHUB_TOKEN: 'ghp_not_real' } })
    const { text } = startCommand(s, 'posix', { mask: true })
    for (const secret of ['sk-not-real', 'abc123', 'ghp_not_real']) expect(text).not.toContain(secret)
    expect(text).toContain('--token=')
    expect(startCommand(s, 'posix').text).toContain('ghp_not_real') // the copied command is real
  })
})

describe('inspectorCommand', () => {
  it('stdio: the server before "--", the Inspector options after', () => {
    const s = stdio({ args: ['-y', 'some-mcp@1.0.0'], env: { API_KEY: '${API_KEY}' }, cwd: '/srv/app' })
    expect(inspectorCommand(s, 'posix').text).toBe(
      `npx -y @modelcontextprotocol/inspector --cli npx -y some-mcp@1.0.0 -- -e 'API_KEY='"\${API_KEY}" --cwd /srv/app --method tools/list`,
    )
    expect(inspectorCommand(s, 'powershell').text).toBe(
      `npx -y @modelcontextprotocol/inspector --cli npx -y some-mcp@1.0.0 '--' -e "API_KEY=$($env:API_KEY)" --cwd /srv/app --method tools/list`,
    )
  })

  it('remote: url, transport and headers, with secrets hidden on screen', () => {
    const s: McpServer = {
      ...emptyServer('linear', 'http'),
      url: 'https://mcp.example.com/mcp?token=plain123&team=core',
      headers: { Authorization: 'Bearer lin_not_real', 'X-Org': 'acme' },
    }
    expect(inspectorCommand(s, 'posix').text).toBe(
      `npx -y @modelcontextprotocol/inspector --cli 'https://mcp.example.com/mcp?token=plain123&team=core' --transport http --header 'Authorization: Bearer lin_not_real' --header 'X-Org: acme' --method tools/list`,
    )
    const masked = inspectorCommand(s, 'posix', { mask: true }).text
    expect(masked).not.toContain('plain123')
    expect(masked).not.toContain('lin_not_real')
    expect(masked).toContain('team=core')
  })

  it('sse servers use the sse transport, and WebSocket gets a note', () => {
    expect(inspectorCommand({ ...emptyServer('a', 'sse'), url: 'https://x.dev/sse' }, 'posix').text).toContain('--transport sse')
    expect(inspectorCommand({ ...emptyServer('a', 'ws'), url: 'wss://x.dev' }, 'posix').notes[0]).toMatch(/WebSocket/)
  })
})

/** How a Windows program splits its command line (the MSVC rules), for checking our quoting. */
function splitWindows(line: string): string[] {
  const args: string[] = []
  let current = ''
  let inQuotes = false
  let started = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '\\') {
      let n = 0
      while (line[i] === '\\') {
        n++
        i++
      }
      if (line[i] === '"') {
        current += '\\'.repeat(Math.floor(n / 2))
        if (n % 2) current += '"'
        else {
          inQuotes = !inQuotes
        }
      } else {
        current += '\\'.repeat(n)
        i--
      }
      started = true
    } else if (ch === '"') {
      inQuotes = !inQuotes
      started = true
    } else if (ch === ' ' && !inQuotes) {
      if (started) args.push(current)
      current = ''
      started = false
    } else {
      current += ch
      started = true
    }
  }
  if (started) args.push(current)
  return args
}

describe('Command Prompt quoting follows the Windows rules', () => {
  const args = ['-y', 'C:\\Users\\Jane Doe\\', 'print("hi \\"there\\"")', 'a\\\\"b', 'plain', '']
  it('splits back into the same args', () => {
    const { text } = startCommand(stdio({ command: 'C:\\Program Files\\x.exe', args }), 'cmd')
    expect(splitWindows(text)).toEqual(['C:\\Program Files\\x.exe', ...args])
  })
})

describe('Windows-only commands', () => {
  it.each(['C:\\Tools\\server.exe', 'cmd', 'npx.cmd'])('%s in the macOS / Linux tab points to the Windows tabs', (command) => {
    expect(startCommand(stdio({ command }), 'posix').notes).toContain('This command is for Windows. Use the PowerShell or Command Prompt tab there.')
    expect(startCommand(stdio({ command }), 'powershell').notes).not.toContain('This command is for Windows. Use the PowerShell or Command Prompt tab there.')
  })
})
