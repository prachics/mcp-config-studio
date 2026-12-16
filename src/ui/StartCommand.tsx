import { useState } from 'react'
import { inspectorCommand, SHELL_LABELS, startCommand, type Shell, type ShellCommand } from '../formats/command'
import type { McpServer } from '../model'

interface Props {
  server: McpServer
  hideSecrets: boolean
}

const SHELLS: Shell[] = ['posix', 'powershell', 'cmd']

/** Windows visitors most likely want PowerShell; everyone else bash or zsh. */
function defaultShell(): Shell {
  return typeof navigator !== 'undefined' && /Windows/i.test(navigator.userAgent) ? 'powershell' : 'posix'
}

/**
 * Commands to copy and run yourself to prove a server works: the exact
 * command that starts it, and an MCP Inspector command that lists its tools.
 * Nothing is run from the browser.
 */
export function StartCommand({ server, hideSecrets }: Props) {
  const [shell, setShell] = useState<Shell>(defaultShell)
  const isLocal = server.transport === 'stdio'
  const shells = isLocal ? SHELLS : SHELLS.filter((s) => s !== 'cmd')
  const current = shells.includes(shell) ? shell : 'posix'

  return (
    <section aria-label="Check that it works" className="flex flex-col gap-3 border-t border-slate-800 pt-4">
      <div>
        <h3 className="text-sm font-medium text-slate-200">Check that it works</h3>
        <p className="text-xs text-slate-400">
          Copy a command and run it in your terminal. Nothing runs from this page.
        </p>
      </div>
      <div role="tablist" aria-label="Shell" className="flex flex-wrap gap-1">
        {shells.map((s) => (
          <button
            key={s}
            role="tab"
            type="button"
            aria-selected={s === current}
            onClick={() => setShell(s)}
            className={`rounded-md px-2 py-1 text-xs ${s === current ? 'bg-slate-700 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
          >
            {SHELL_LABELS[s]}
          </button>
        ))}
      </div>
      {isLocal && (
        <CommandBlock
          title="Start it"
          hint="If it starts, it waits quietly for input with no error. Press Ctrl+C to stop it."
          copyLabel="Copy start command"
          shown={startCommand(server, current, { mask: hideSecrets })}
          copied={startCommand(server, current)}
        />
      )}
      <CommandBlock
        title="Test it with the MCP Inspector"
        hint={isLocal ? 'Starts the server, connects to it and lists its tools.' : 'Connects to the server and lists its tools.'}
        copyLabel={isLocal ? 'Copy test command' : 'Copy check command'}
        shown={inspectorCommand(server, current, { mask: hideSecrets })}
        copied={inspectorCommand(server, current)}
      />
    </section>
  )
}

interface BlockProps {
  title: string
  hint: string
  copyLabel: string
  /** What the page shows, with secrets hidden if asked. */
  shown: ShellCommand
  /** What Copy puts on the clipboard: always the real command. */
  copied: ShellCommand
}

function CommandBlock({ title, hint, copyLabel, shown, copied }: BlockProps) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(copied.text)
      setDone(true)
      setTimeout(() => setDone(false), 2000)
    } catch {
      setDone(false)
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-300">{title}</p>
        <button type="button" onClick={copy} className="rounded-md bg-sky-700 px-2 py-1 text-xs font-medium text-white hover:bg-sky-800">
          {done ? 'Copied' : copyLabel}
        </button>
      </div>
      <pre
        aria-label={title}
        className="overflow-x-auto rounded-md border border-slate-800 bg-[#0b1120] p-2 font-mono text-xs whitespace-pre-wrap text-slate-200 [overflow-wrap:anywhere]"
      >
        {shown.text}
      </pre>
      <p className="text-xs text-slate-500">{hint}</p>
      {shown.notes.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 pl-4 text-xs text-amber-300/90">
          {shown.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
