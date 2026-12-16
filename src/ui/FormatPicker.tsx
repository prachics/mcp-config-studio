import type { DetectedFormat } from '../formats/detect'
import { TOOL_IDS, TOOL_LABELS, type ToolId } from '../model'

const FILE_HINTS: Record<ToolId, string> = {
  'claude-desktop': 'claude_desktop_config.json',
  'claude-code': '.mcp.json',
  cursor: '.cursor/mcp.json',
  vscode: '.vscode/mcp.json',
}

interface Props {
  detected: DetectedFormat
  chosen: ToolId | undefined
  onChoose: (tool: ToolId | undefined) => void
}

/** Shows the detected tool and lets the user pick another one. */
export function FormatPicker({ detected, chosen, onChoose }: Props) {
  const current = chosen ?? detected
  return (
    <label className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-slate-300">
      <span>{chosen ? 'Checking as' : 'Detected'}</span>
      <select
        className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
        value={chosen ?? 'auto'}
        onChange={(e) => onChoose(e.target.value === 'auto' ? undefined : (e.target.value as ToolId))}
      >
        <option value="auto">
          {detected === 'unknown' ? 'Not sure, pick a tool' : `${TOOL_LABELS[detected]} (auto)`}
        </option>
        {TOOL_IDS.map((tool) => (
          <option key={tool} value={tool}>
            {TOOL_LABELS[tool]}
          </option>
        ))}
      </select>
      {current !== 'unknown' && <code className="break-all text-xs text-slate-500">{FILE_HINTS[current]}</code>}
    </label>
  )
}
