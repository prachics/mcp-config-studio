# Changelog

All notable changes are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org).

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
