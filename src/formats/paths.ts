import type { ExportId } from './convert'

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
export const EXPORT_TARGETS: Record<ExportId, ExportTarget> = {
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
  // VS Code's older, editor-managed format. Its docs say the Local harness
  // that reads it is deprecated and will be removed in February 2027.
  vscode: {
    fileName: 'mcp.json',
    locations: [{ label: 'This workspace', path: '<workspace>/.vscode/mcp.json' }],
    note: 'This older format is read by VS Code\'s Local harness, which VS Code will remove in February 2027. For all workspaces, run "MCP: Open User Configuration" from the Command Palette and paste it there.',
  },
  // VS Code's newer Copilot format, from code.visualstudio.com/docs/copilot/reference/mcp-configuration.
  'vscode-copilot': {
    fileName: 'mcp-config.json',
    locations: [
      { label: 'All workspaces (macOS, Linux)', path: '~/.copilot/mcp-config.json' },
      { label: 'All workspaces (Windows)', path: '%USERPROFILE%\\.copilot\\mcp-config.json' },
      { label: 'This workspace (experimental)', path: '<workspace>/.mcp.json' },
    ],
    note: 'This is the format VS Code recommends for new setups. The workspace .mcp.json needs the chat.mcp.workspaceRootConfig.enabled setting turned on, and you rename the download to .mcp.json.',
  },
}
