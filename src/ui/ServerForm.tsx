import type { McpServer, Transport } from '../model'
import { KeyValueRows } from './KeyValueRows'
import { ListRows } from './ListRows'

interface Props {
  server: McpServer
  onChange: (server: McpServer) => void
}

/** Form for one server. Every change goes straight back into the JSON. */
export function ServerForm({ server, onChange }: Props) {
  const set = <K extends keyof McpServer>(key: K, value: McpServer[K]) => onChange({ ...server, [key]: value })
  const isLocal = server.transport === 'stdio'

  return (
    <form className="flex flex-col gap-4 rounded-lg border border-slate-800 p-4" onSubmit={(e) => e.preventDefault()} aria-label={`Edit ${server.name}`}>
      <h3 className="font-medium">{server.name}</h3>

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
    </form>
  )
}
