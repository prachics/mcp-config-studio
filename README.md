# MCP Config Studio

**Fix and convert MCP configs for every AI tool. Nothing leaves your browser.**

[![CI](https://github.com/prachics/mcp-config-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/prachics/mcp-config-studio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**[Try it live →](https://mcp-config-studio.vercel.app)**

<!-- TODO: swap in the 30-second demo GIF (docs/images/demo.gif) once it's recorded -->
![MCP Config Studio showing a trailing-comma error on line 11 of a Claude Desktop config](docs/images/screenshot.png)

MCP Config Studio is a free web app that checks, edits and converts
[Model Context Protocol](https://modelcontextprotocol.io) server configs for
Claude Desktop, Claude Code, Cursor and VS Code. Paste a config, see every
problem in plain English with its line number, edit servers as cards, and
export the exact JSON for any other tool.

> **Status:** v1 feature-complete. See [the plan](docs/PLAN.md) and the [changelog](CHANGELOG.md).

## Features (v1)

- **Find the broken line.** Detects which tool a config is for and explains each
  error in plain English, like `Line 7: args must be a list, like ["-y", "pkg"]`.
- **Edit without touching JSON.** Servers as cards with forms for command, args,
  env, url and headers. Secret-looking values are masked.
- **Export to any tool.** One click from Claude Desktop to Cursor or VS Code
  format, with the file path to save it at and warnings for anything that
  doesn't carry over.
- **Warnings that save you later.** Unpinned `npx` packages, secrets pasted as
  plain text, relative paths, unknown fields and deprecated transports.
- **Secrets hidden on screen.** Token and key values show as dots in the editor
  and export preview until you choose to show them. Handy for screen sharing.
- **Prove it starts.** Each server has a "Copy start command" for macOS/Linux,
  PowerShell and Command Prompt, with its env and quoting done for you, plus an
  [MCP Inspector](https://modelcontextprotocol.io/docs/tools/inspector/cli)
  command that lists its tools. Nothing runs from the page.

## Supported tools

| Tool | Config file | Top-level key |
|---|---|---|
| Claude Desktop | `claude_desktop_config.json` | `mcpServers` |
| Claude Code | `.mcp.json` | `mcpServers` |
| Cursor | `.cursor/mcp.json` | `mcpServers` |
| VS Code | `~/.copilot/mcp-config.json` or `.mcp.json` (new); `.vscode/mcp.json` (older, until Feb 2027) | `mcpServers` (new); `servers` (older) |

## Privacy

Everything runs in your browser. There is no backend, no account and no
analytics on config contents. Your work is saved only in your browser's
localStorage (key `mcp-studio:v1`), and **Clear everything** removes it. Don't take our word for it:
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

## How it works

```
src/
  model.ts          the one internal shape every config is read into
  formats/
    detect.ts       guesses which tool a file is for
    validate.ts     errors with line numbers (plus warnings.ts)
    read.ts         tool file -> model
    write.ts        model -> one tool's server JSON
    convert.ts      model -> any tool's whole file, with warnings
    edit.ts         add, rename, duplicate, delete in place
    paths.ts        where each tool reads its file on each OS
  ui/               React components
tests/fixtures/     a valid and broken sample file per tool and rule
```

Format logic is plain TypeScript with no React, so it is easy to test and reuse.

## Stack

Vite, React 19, TypeScript, Tailwind CSS 4, CodeMirror 6, jsonc-parser, Zod,
Vitest and Oxlint. Deployed as a static site on Vercel.

## Deploy your own

It's a static site: `npm run build` writes `dist/`. On Vercel, import the repo
and keep the detected Vite settings (build `npm run build`, output `dist`).

## Contributing

Bug reports, new tool formats and fixes are welcome. Read
[CONTRIBUTING.md](CONTRIBUTING.md) first; it explains the branch, commit and
pull request conventions.

## License

[MIT](LICENSE) © 2026 Prachi Saibewar
