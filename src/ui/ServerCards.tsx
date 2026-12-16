import type { Problem } from '../formats/problems'
import type { McpServer } from '../model'

interface Props {
  servers: McpServer[]
  problems: Problem[]
  selected?: string
  onSelect: (name: string) => void
}

const TRANSPORT_LABELS: Record<McpServer['transport'], string> = {
  stdio: 'Local (stdio)',
  http: 'Remote (HTTP)',
  sse: 'Remote (SSE)',
  ws: 'Remote (WebSocket)',
}

type Status = 'error' | 'warning' | 'ok'

function statusOf(name: string, problems: Problem[]): Status {
  const mine = problems.filter((p) => p.server === name)
  if (mine.some((p) => p.severity === 'error')) return 'error'
  if (mine.length) return 'warning'
  return 'ok'
}

const DOT: Record<Status, string> = {
  error: 'bg-red-500',
  warning: 'bg-amber-400',
  ok: 'bg-emerald-400',
}

const STATUS_LABEL: Record<Status, string> = { error: 'Has errors', warning: 'Has warnings', ok: 'No problems' }

/** One card per server, with its transport and a status dot. */
export function ServerCards({ servers, problems, selected, onSelect }: Props) {
  if (!servers.length) {
    return <p className="text-sm text-slate-400">No servers yet.</p>
  }
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-[repeat(2,minmax(0,1fr))]" aria-label="Servers">
      {servers.map((server) => {
        const status = statusOf(server.name, problems)
        const detail = server.transport === 'stdio' ? [server.command, ...server.args].filter(Boolean).join(' ') : server.url
        return (
          <li key={server.name}>
            <button
              type="button"
              onClick={() => onSelect(server.name)}
              aria-pressed={selected === server.name}
              className={`flex w-full flex-col gap-1 rounded-lg border p-3 text-left hover:bg-slate-900 ${
                selected === server.name ? 'border-sky-500 bg-slate-900' : 'border-slate-800'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${DOT[status]}`} role="img" aria-label={STATUS_LABEL[status]} />
                <span className="truncate font-medium">{server.name}</span>
              </span>
              <span className="text-xs text-slate-400">{TRANSPORT_LABELS[server.transport]}</span>
              {detail && <code className="truncate text-xs text-slate-500">{detail}</code>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
