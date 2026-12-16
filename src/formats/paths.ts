import type { ToolId } from '../model'

export interface SaveLocation {
  /** Who the location is for, such as "macOS" or "This project". */
  label: string
  path: string
}

export interface ExportTarget {
  /** The file name to download as. */
  fileName: string
  locations: SaveLocation[]
  /** Extra advice, such as how to open a user-level file. */
  note?: string
}

/** Where each tool reads its MCP config, from each tool's official docs. */
export const EXPORT_TARGETS: Record<ToolId, ExportTarget> = {
  'claude-desktop': {
    fileName: 'claude_desktop_config.json',
    locations: [
      { label: 'macOS', path: '~/Library/Application Support/Claude/claude_desktop_config.json' },
      { label: 'Windows', path: '%APPDATA%\\Claude\\claude_desktop_config.json' },
      { label: 'Linux', path: '~/.config/Claude/claude_desktop_config.json' },
    ],
    note: 'Restart Claude Desktop after saving.',
  },
  'claude-code': {
    // Browsers won't download a file whose name starts with a dot.
    fileName: 'mcp.json',
    locations: [{ label: 'This project (shared with your team)', path: '<project root>/.mcp.json' }],
    note: 'Rename the download to .mcp.json. For servers only you use, run `claude mcp add` instead, which saves them in ~/.claude.json.',
  },
  cursor: {
    fileName: 'mcp.json',
    locations: [
      { label: 'This project', path: '<project root>/.cursor/mcp.json' },
      { label: 'All projects (macOS, Linux)', path: '~/.cursor/mcp.json' },
      { label: 'All projects (Windows)', path: '%USERPROFILE%\\.cursor\\mcp.json' },
    ],
  },
  vscode: {
    fileName: 'mcp.json',
    locations: [{ label: 'This workspace', path: '<workspace>/.vscode/mcp.json' }],
    note: 'For all workspaces, run "MCP: Open User Configuration" from the Command Palette and paste it there.',
  },
}
