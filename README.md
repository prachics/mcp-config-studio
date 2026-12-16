# MCP Config Studio

**Fix and convert MCP configs for every AI tool. Nothing leaves your browser.**

[![CI](https://github.com/prachics/mcp-config-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/prachics/mcp-config-studio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<!-- Replace with a real screenshot or GIF once the editor exists (docs/images/screenshot.png) -->
![MCP Config Studio screenshot](docs/images/screenshot-placeholder.svg)

MCP Config Studio is a free web app that checks, edits and converts
[Model Context Protocol](https://modelcontextprotocol.io) server configs for
Claude Desktop, Claude Code, Cursor and VS Code. Paste a config, see every
problem in plain English with its line number, edit servers as cards, and
export the exact JSON for any other tool.

> **Status:** early development. Follow [the plan](docs/PLAN.md) to see what's done.

## Features (v1)

- **Find the broken line.** Detects which tool a config is for and explains each
  error in plain English, like `Line 7: args must be a list, like ["-y", "pkg"]`.
- **Edit without touching JSON.** Servers as cards with forms for command, args,
  env, url and headers. Secret-looking values are masked.
- **Export to any tool.** One click from Claude Desktop to Cursor or VS Code
  format, with the file path to save it at and warnings for anything that
  doesn't carry over.

## Supported tools

| Tool | Config file | Top-level key |
|---|---|---|
| Claude Desktop | `claude_desktop_config.json` | `mcpServers` |
| Claude Code | `.mcp.json` | `mcpServers` |
| Cursor | `.cursor/mcp.json` | `mcpServers` |
| VS Code | `.vscode/mcp.json` | `servers` |

## Privacy

Everything runs in your browser. There is no backend, no account and no
analytics on config contents. Your work is saved only in your browser's
localStorage, and you can clear it at any time. Don't take our word for it:
the whole app is in [`src/`](src).

## Run it locally

You need Node.js 22 or newer.

```bash
git clone https://github.com/prachics/mcp-config-studio.git
cd mcp-config-studio
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm test` | Run the tests |
| `npm run lint` | Lint with Oxlint |
| `npm run typecheck` | Type-check with TypeScript |
| `npm run build` | Build the static site into `dist/` |

## Stack

Vite, React, TypeScript, Tailwind CSS, Zod, CodeMirror 6 and Vitest.
Deployed as a static site.

## Contributing

Bug reports, new tool formats and fixes are welcome. Read
[CONTRIBUTING.md](CONTRIBUTING.md) first; it explains the branch, commit and
pull request conventions.

## License

[MIT](LICENSE) © 2026 Prachi Saibewar
