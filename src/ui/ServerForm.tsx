import { useState } from 'react'
import type { McpServer, Transport } from '../model'
import { KeyValueRows } from './KeyValueRows'
import { ListRows } from './ListRows'
import { StartCommand } from './StartCommand'

interface Props {
  server: McpServer
  onChange: (server: McpServer) => void
  /** Returns false when the name is empty or already used. */
  onRename: (name: string) => boolean
  onDuplicate: () => void
  onDelete: () => void
  /** Show secret values as dots in the commands. */
  hideSecrets: boolean
}

/** Form for one server. Every change goes straight back into the JSON. */
export function ServerForm({ server, onChange, onRename, onDuplicate, onDelete, hideSecrets }: Props) {
  const set = <K extends keyof McpServer>(key: K, value: McpServer[K]) => onChange({ ...server, [key]: value })
  const isLocal = server.transport === 'stdio'

  return (
    <form className="flex flex-col gap-4 rounded-lg border border-slate-800 p-4" onSubmit={(e) => e.preventDefault()} aria-label={`Edit ${server.name}`}>
      <div className="flex items-start gap-2">
        <NameField key={server.name} name={server.name} onRename={onRename} />
        <button type="button" className="rounded-md px-2 py-1.5 text-xs text-slate-300 hover:bg-slate-800" onClick={onDuplicate}>
          Duplicate
        </button>
        <button type="button" className="rounded-md px-2 py-1.5 text-xs text-red-300 hover:bg-red-950" onClick={onDelete}>
          Delete
        </button>
      </div>

      <label className="flex flex-col gap-1 text-xs font-medium text-slate-400">
        Transport
        <select className="field" value={server.transport} onChange={(e) => set('transport', e.target.value as Transport)}>
          <option value="stdio">Local command (stdio)</option>
          <option value="http">Remote (HTTP)</option>
          <option value="sse">Remote (SSE, older)</option>
          <option value="ws">Remote (WebSocket)</option>
        </select>
      </label>

      {isLocal ? (
        <>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-400">
            Command
            <input className="field font-mono" placeholder="npx" value={server.command ?? ''} onChange={(e) => set('command', e.target.value)} />
          </label>
          <ListRows label="Args" values={server.args} placeholder="-y" onChange={(args) => set('args', args)} />
          <KeyValueRows
            label="Env"
            values={server.env}
            onChange={(env) => set('env', env)}
            keyPlaceholder="API_KEY"
            valuePlaceholder="value"
            newKey="NEW_VAR"
          />
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-400">
            Working folder (optional)
            <input className="field font-mono" placeholder="/path/to/project" value={server.cwd ?? ''} onChange={(e) => set('cwd', e.target.value || undefined)} />
          </label>
        </>
      ) : (
        <>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-400">
            URL
            <input className="field font-mono" placeholder="https://example.com/mcp" value={server.url ?? ''} onChange={(e) => set('url', e.target.value)} />
          </label>
          <KeyValueRows
            label="Headers"
            values={server.headers}
            onChange={(headers) => set('headers', headers)}
            keyPlaceholder="Authorization"
            valuePlaceholder="Bearer ..."
            newKey="X-Header"
          />
        </>
      )}

      <StartCommand server={server} hideSecrets={hideSecrets} />
    </form>
  )
}

/** The server's name. Renames apply on Enter or when the box loses focus. */
function NameField({ name, onRename }: { name: string; onRename: (name: string) => boolean }) {
  const [draft, setDraft] = useState(name)
  const [error, setError] = useState('')
  const commit = () => {
    if (draft === name) return
    if (onRename(draft)) setError('')
    else setError(draft.trim() ? `A server called "${draft.trim()}" already exists.` : 'The name can\'t be empty.')
  }
  return (
    <label className="flex flex-1 flex-col gap-1 text-xs font-medium text-slate-400">
      Name
      <input
        className="field font-mono"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
          if (e.key === 'Escape') {
            setDraft(name)
            setError('')
          }
        }}
        aria-invalid={Boolean(error)}
      />
      {error && <span className="text-red-300">{error}</span>}
    </label>
  )
}
