import { useMemo, useState } from 'react'
import { EXPORT_LABELS, toFormat, type ExportId } from '../formats/convert'
import { EXPORT_TARGETS } from '../formats/paths'
import { TOOL_IDS, TOOL_LABELS, type McpConfig, type ToolId } from '../model'
import { maskSecrets } from '../secrets'

interface Props {
  config: McpConfig
  /** The tool the config came from, picked as the first target. */
  source: ToolId
  errorCount: number
  hideSecrets: boolean
}

function download(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

/** Pick a tool and get its exact file, where to save it, and what changed. */
export function ExportPanel({ config, source, errorCount, hideSecrets }: Props) {
  const [target, setTarget] = useState<ToolId>(source)
  const [vscodeFormat, setVscodeFormat] = useState<'copilot' | 'editor'>('copilot')
  const [copied, setCopied] = useState(false)
  const exportId: ExportId = target === 'vscode' && vscodeFormat === 'copilot' ? 'vscode-copilot' : target
  const result = useMemo(() => toFormat(config, exportId), [config, exportId])
  const info = EXPORT_TARGETS[exportId]
  const blocked = errorCount > 0

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label="Export for" className="flex flex-wrap gap-1">
        {TOOL_IDS.map((tool) => (
          <button
            key={tool}
            role="tab"
            type="button"
            aria-selected={tool === target}
            onClick={() => setTarget(tool)}
            className={`rounded-md px-3 py-1.5 text-sm ${
              tool === target ? 'bg-sky-700 text-white' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {TOOL_LABELS[tool]}
          </button>
        ))}
      </div>

      {target === 'vscode' && (
        <div role="radiogroup" aria-label="VS Code format" className="flex flex-wrap gap-1 text-xs">
          {(
            [
              ['copilot', 'New format (mcpServers)'],
              ['editor', 'Older .vscode/mcp.json (servers)'],
            ] as const
          ).map(([value, text]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={vscodeFormat === value}
              onClick={() => setVscodeFormat(value)}
              className={`rounded-md border px-2 py-1 ${
                vscodeFormat === value ? 'border-sky-600 text-sky-200' : 'border-slate-800 text-slate-400 hover:bg-slate-900'
              }`}
            >
              {text}
            </button>
          ))}
        </div>
      )}

      {blocked ? (
        <p className="text-sm text-red-300">
          Fix the {errorCount === 1 ? 'error' : `${errorCount} errors`} above before exporting.
        </p>
      ) : (
        <>
          {result.warnings.length > 0 && (
            <ul className="flex flex-col gap-1" aria-label="Conversion warnings">
              {result.warnings.map((warning) => (
                <li key={warning} className="rounded-md border border-amber-900 px-3 py-2 text-sm text-amber-300">
                  {warning}
                </li>
              ))}
            </ul>
          )}

          <pre
            aria-label={`${EXPORT_LABELS[exportId]} config`}
            className="max-h-72 overflow-auto rounded-lg border border-slate-800 bg-[#0b1120] p-3 font-mono text-xs text-slate-200"
          >
            {hideSecrets ? maskSecrets(result.text) : result.text}
          </pre>

          <div className="flex gap-2">
            <button type="button" onClick={copy} className="rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium hover:bg-sky-800">
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => download(result.text, info.fileName)}
              className="rounded-md bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700"
            >
              Download {info.fileName}
            </button>
          </div>

          <div className="flex flex-col gap-1 text-sm">
            <p className="text-slate-400">Save it at:</p>
            <ul className="flex flex-col gap-1">
              {info.locations.map((location) => (
                <li key={location.path}>
                  <span className="text-slate-400">{location.label}: </span>
                  <code className="break-all text-slate-200">{location.path}</code>
                </li>
              ))}
            </ul>
            {info.note && <p className="text-slate-500">{info.note}</p>}
          </div>
        </>
      )}
    </div>
  )
}
