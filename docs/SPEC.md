# MCP Config Studio spec

## Problem
Developers who use several AI tools break their MCP config files, because each tool
uses a different JSON shape, path and variable syntax, and one bad comma silently
stops every server.

## User
A developer using 2+ of Claude Desktop, Claude Code, Cursor, VS Code. Opens the app
when a server won't start or when setting up a new tool.

## v1 must-haves (max 3)
1. Paste and check: paste or drop a config file; the app detects which tool it is
   for and lists every problem in plain English with the line number.
   Done when: each rule below shows its own message on a broken sample file.
2. Visual editor: see servers as cards; add, edit, duplicate, delete, rename;
   form fields for command, args (one per row), env (key/value rows), url, headers.
   Done when: editing a card updates the JSON preview live, and the JSON stays valid.
3. Export to any tool: pick a target tool, get its exact JSON plus the file path to
   save it at; copy button and download button. Conversion warnings shown inline.
   Done when: a Claude Desktop sample converts to all 3 other formats and each
   output passes that tool's validation rules.

## Not in v1
- Reading or writing files on disk automatically (user copies or downloads)
- Accounts, cloud sync, sharing links
- A server directory or marketplace
- Testing that a server actually starts
- Windsurf, Cline, Zed, Codex, ~/.claude.json
- Desktop app or browser extension

## Config formats (checked against official docs, 16 Dec 2026)
| Tool | File and location | Top-level key | Remote servers | Variable syntax |
|---|---|---|---|---|
| Claude Desktop | `claude_desktop_config.json` in `~/Library/Application Support/Claude/` (macOS), `%APPDATA%\Claude\` (Windows), `~/.config/Claude/` (Linux) | `mcpServers` | Not in this file (added as Connectors in the app) | None |
| Claude Code | `.mcp.json` at project root (shared); user and local scope live in `~/.claude.json` | `mcpServers` | `type: "http"` (or `sse`, deprecated; `ws`); no `type` means stdio | `${VAR}`, `${VAR:-default}` |
| Cursor | `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global) | `mcpServers` | `url` + `headers` (no `type` needed); optional `auth` with `CLIENT_ID`, `CLIENT_SECRET`, `scopes` | `${env:NAME}`, `${userHome}`, `${workspaceFolder}`, `${workspaceFolderBasename}`, `${pathSeparator}`, `${/}` |
| VS Code (older, Local harness, removed Feb 2027) | `.vscode/mcp.json` (workspace) or user-profile `mcp.json` | `servers` (plus optional `inputs`) | `type: "http"` or `"sse"` + `url` | `${input:id}` prompts, `${env:NAME}` |
| VS Code (new, Copilot harness; export only) | `~/.copilot/mcp-config.json`, or workspace-root `.mcp.json` (experimental setting) | `mcpServers`, every server has a `type` | `type: "http"` or `"sse"` + `url` | `${NAME}`, `${NAME:-default}`; no `inputs`, `envFile`, `dev`, `sandboxEnabled` |

Cursor re-checked on 16 Dec 2026: cursor.com/docs/mcp now redirects to
docs.grok.com/build/agents-window/mcp, which still documents `.cursor/mcp.json`.
Stdio servers there need `type: "stdio"`; `envFile` works for stdio only.

## User flows
1. Fix a broken config: user lands on /, pastes JSON into the left pane. The app
   says "Detected: Cursor (.cursor/mcp.json)" and shows 2 errors with line numbers.
   They click an error, the editor jumps to the line; they fix it; the badge turns green.
2. Add a server: user clicks "Add server", picks stdio or remote, fills the form.
   Secret-looking values (KEY, TOKEN, SECRET in the name) are masked with a show toggle.
3. Move to another tool: user picks "Export for VS Code". The app shows the JSON with
   servers instead of mcpServers, the path .vscode/mcp.json, and any warnings.
   They click Copy or Download.
4. Start from nothing: user clicks "Load example" and gets a 2-server sample.

## Data
- Internal model, one per server: name, transport (stdio | http | sse), command,
  args[], env{}, cwd, url, headers{}, extras{} (unknown fields kept as-is).
- Stored only in the browser's localStorage (key: mcp-studio:v1), with a
  "Clear everything" button. Nothing is sent anywhere.

## Validation rules
Errors (block export):
- File is not valid JSON (show line and column, and the likely cause such as a
  trailing comma or missing quote)
- Missing top-level key for the tool (mcpServers, or servers for VS Code)
- A server has neither command nor url
- A server has both command and url
- args is not an array of strings; env or headers is not an object of strings
  (VS Code also allows numbers and null in env)
- url is not a valid http(s) URL
- Claude Code: url with no type; type not in http, sse, ws, streamable-http
- VS Code and Cursor: stdio server with no type (warning only for Cursor, since
  older Cursor versions accepted it)
- VS Code: ${input:id} used but no matching inputs entry
- Claude Desktop: remote url server (not supported in this file)

Warnings (allow export):
- Server name has characters other than letters, numbers, - and _
- Duplicate server names after conversion
- command is a relative path; npx package without an exact version pin
- A secret is pasted as plain text in env or headers; suggest an env variable
- Unknown fields (kept, but may be ignored by the target tool)
- sse transport (deprecated in Claude Code)

## Conversion rules
- mcpServers <-> servers; add type: "stdio" when exporting to VS Code or Cursor
- ${VAR} (Claude Code) <-> ${env:VAR} (Cursor, VS Code)
- VS Code ${input:id}: no equivalent elsewhere; replace with ${env:ID} and warn
- Cursor-only (auth, envFile) and VS Code-only (envFile, dev, sandbox) fields:
  dropped with a warning when the target doesn't support them

## Privacy
- 100% client-side; no backend, no API routes, no fetch calls with config data
- No analytics that capture config contents; page-view analytics only, if any
- Secrets masked on screen by default
- README and landing page say this plainly, and point to the source code

## Stack
Vite, React, TypeScript, Tailwind, Zod, CodeMirror 6 for the JSON pane, Vitest,
Oxlint. Static site on Vercel.

## Edge cases
- Empty state: big paste box, "Load example" and "Add server" buttons
- Unknown format: "Couldn't tell which tool this is for" plus a tool picker
- Huge file (over 1 MB): refuse with a message
- Mobile: read and copy work; editing is desktop-first

## Definition of done
- All 3 must-haves work on the deployed URL
- npm test passes, including a fixture test per tool and per rule
- README has the clip, a live link and the privacy note
