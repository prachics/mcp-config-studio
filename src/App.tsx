import { useEffect, useMemo, useRef, useState } from 'react'
import { analyze } from './analyze'
import { addServer, deleteServer, duplicateServer, renameServer, replaceServer } from './formats/edit'
import { EXAMPLE_CONFIG } from './examples'
import type { McpServer, ToolId } from './model'
import { clearState, loadState, saveState } from './storage'
import { ClearButton } from './ui/ClearButton'
import { ExportPanel } from './ui/ExportPanel'
import { FormatPicker } from './ui/FormatPicker'
import { JsonEditor, type JsonEditorHandle } from './ui/JsonEditor'
import { Footer, Hero, MoreInfo, Nav } from './ui/Landing'
import { ProblemsList } from './ui/ProblemsList'
import { ServerCards } from './ui/ServerCards'
import { ServerForm } from './ui/ServerForm'

export default function App() {
  const [saved] = useState(loadState)
  const [text, setText] = useState(saved.text)
  const [chosen, setChosen] = useState<ToolId | undefined>(saved.chosen)
  const [selected, setSelected] = useState<string | undefined>()
  const [showSecrets, setShowSecrets] = useState(false)
  const editor = useRef<JsonEditorHandle>(null)
  useEffect(() => saveState({ text, chosen }), [text, chosen])

  const analysis = useMemo(() => analyze(text, chosen), [text, chosen])
  const errorCount = analysis.problems.filter((p) => p.severity === 'error').length
  const warningCount = analysis.problems.length - errorCount
  const isEmpty = !text.trim()
  const hasSyntaxError = analysis.problems.some((p) => p.message.startsWith('Not valid JSON'))
  const selectedServer = analysis.config?.servers.find((s) => s.name === selected)

  // Where new servers go when the tool is unknown, such as an empty page.
  const editFormat: ToolId = analysis.format === 'unknown' ? (chosen ?? 'claude-desktop') : analysis.format
  const canEdit = !hasSyntaxError && (isEmpty || analysis.format !== 'unknown')

  const updateServer = (server: McpServer) => {
    if (!selected) return
    setText(replaceServer(text, editFormat, selected, server))
  }
  const add = () => {
    const result = addServer(text, editFormat, 'stdio')
    setText(result.text)
    setSelected(result.name)
  }
  const rename = (name: string) => {
    if (!selected) return false
    const next = renameServer(text, editFormat, selected, name)
    if (next === null) return false
    setText(next)
    setSelected(name.trim())
    return true
  }
  const duplicate = () => {
    if (!selectedServer) return
    const result = duplicateServer(text, editFormat, selectedServer)
    setText(result.text)
    setSelected(result.name)
  }
  const clearEverything = () => {
    clearState()
    setText('')
    setChosen(undefined)
    setSelected(undefined)
  }
  const remove = () => {
    if (!selected) return
    setText(deleteServer(text, editFormat, selected))
    setSelected(undefined)
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Nav />
      <Hero
        onPaste={() => editor.current?.focus()}
        onExample={() => {
          setText(EXAMPLE_CONFIG)
          editor.current?.focus()
        }}
      />
      <header
        id="editor"
        className="flex scroll-mt-4 flex-wrap items-center justify-between gap-3 border-y border-slate-800 px-6 py-3"
      >
        <FormatPicker detected={analysis.detected} chosen={chosen} onChoose={setChosen} />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={add}
            disabled={!canEdit}
            className="rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium hover:bg-sky-800 disabled:opacity-40"
          >
            Add server
          </button>
          <button
            type="button"
            onClick={() => editor.current?.undo()}
            disabled={isEmpty}
            className="rounded-md bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700 disabled:opacity-40"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={() => setText(EXAMPLE_CONFIG)}
            className="rounded-md bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700"
          >
            Load example
          </button>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={showSecrets} onChange={(e) => setShowSecrets(e.target.checked)} />
            Show secrets
          </label>
          <ClearButton onClear={clearEverything} disabled={isEmpty && !chosen} />
        </div>
      </header>

      <main className="grid flex-1 grid-cols-[minmax(0,1fr)] gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="h-[70vh] min-h-80" aria-label="Editor">
          <JsonEditor ref={editor} value={text} onChange={setText} hideSecrets={!showSecrets} />
        </section>
        <section aria-label="Problems and servers" className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-sm font-medium text-slate-300">
              Problems
              {!isEmpty && <ProblemCount errors={errorCount} warnings={warningCount} />}
            </h2>
            <ProblemsList
              problems={analysis.problems}
              isEmpty={isEmpty}
              isUnknown={analysis.format === 'unknown'}
              onSelect={(line) => editor.current?.goToLine(line)}
            />
          </div>
          {analysis.config && (
            <div className="flex flex-col gap-3">
              <h2 className="text-sm font-medium text-slate-300">
                Servers <span className="text-slate-500">({analysis.config.servers.length})</span>
              </h2>
              <ServerCards
                servers={analysis.config.servers}
                problems={analysis.problems}
                selected={selected}
                onSelect={setSelected}
              />
              {selectedServer &&
                (hasSyntaxError ? (
                  <p className="text-sm text-slate-400">Fix the JSON error above to edit this server.</p>
                ) : (
                  <ServerForm
                    server={selectedServer}
                    onChange={updateServer}
                    onRename={rename}
                    onDuplicate={duplicate}
                    onDelete={remove}
                    hideSecrets={!showSecrets}
                  />
                ))}
            </div>
          )}
          {analysis.config && analysis.format !== 'unknown' && analysis.config.servers.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="text-sm font-medium text-slate-300">Export</h2>
              <ExportPanel
                key={analysis.format}
                config={analysis.config}
                source={analysis.format}
                errorCount={errorCount}
                hideSecrets={!showSecrets}
              />
            </div>
          )}
        </section>
      </main>
      <MoreInfo onPaste={() => editor.current?.focus()} />
      <Footer />
    </div>
  )
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function ProblemCount({ errors, warnings }: { errors: number; warnings: number }) {
  if (!errors && !warnings) {
    return <span className="rounded-full bg-emerald-950 px-2 py-0.5 text-xs text-emerald-300">OK</span>
  }
  return (
    <>
      {errors > 0 && (
        <span className="rounded-full bg-red-950 px-2 py-0.5 text-xs text-red-300">{plural(errors, 'error')}</span>
      )}
      {warnings > 0 && (
        <span className="rounded-full bg-amber-950 px-2 py-0.5 text-xs text-amber-300">{plural(warnings, 'warning')}</span>
      )}
    </>
  )
}
