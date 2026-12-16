# Changelog

All notable changes are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org).

## [Unreleased]

### Fixed

- Args written as one string ("-y pkg") show in the form, and + Add arg no longer wipes them
- Two servers with the same name are reported instead of one silently disappearing
- The page no longer grows wider than a phone screen once a config loads
- `{}` or servers without the `mcpServers` wrapper get an error instead of a green OK, and `~/.claude.json` says its project servers aren't checked
- Long values no longer spill out of the Problems list, and scrollbars are dark
- Secrets are now also masked in args (`--api-key sk-...`, `--token=...`), url query strings (`?api_key=...`) and Cookie headers, with a warning for each
- A single backslash in a Windows path, and curly quotes, each get their own plain-English fix
- npx run as a full Windows path (`C:\...\npx.cmd`) or through `cmd /c npx` is checked for pinned versions too
- Claude Code's `"type": "streamable-http"` keeps its spelling instead of becoming `"http"`

### Changed

- VS Code export now writes VS Code's new Copilot format (`mcpServers`, saved at `~/.copilot/mcp-config.json`) by default; the older `.vscode/mcp.json` format is one click away until VS Code removes it in February 2027

### Added

- "Copy start command" for each server: the exact command for macOS/Linux, PowerShell or Command Prompt, with env vars, working folder and quoting, plus an MCP Inspector command that lists the server's tools (remote servers get the Inspector check with their headers)
- An Undo button for the editor, which also undoes changes made in the form
- An app icon, a sticky nav with section links, a skip link, video controls and a trust line under the main button

## [1.0.0] - 2026-12-16

The first release: check, edit and convert MCP configs in the browser.

### Added

- Paste a config for Claude Desktop, Claude Code, Cursor or VS Code; the tool is detected automatically, or pick one
- Errors in plain English with line numbers, including the likely cause of broken JSON
- Warnings for unpinned npx packages, plain-text secrets, relative commands, unknown fields, the deprecated sse transport and Cursor stdio servers with no type
- Server cards with a status dot, and a form for each server that stays in sync with the JSON
- Add, rename, duplicate and delete servers
- Export to any of the four tools, with conversion warnings, save paths per OS, Copy and Download
- Secrets hidden on screen by default
- Work saved in this browser only, with Clear everything
- Landing page with the live editor under the hero

[1.0.0]: https://github.com/prachics/mcp-config-studio/releases/tag/v1.0.0
