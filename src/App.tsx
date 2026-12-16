import { useMemo, useRef, useState } from 'react'
import { analyze } from './analyze'
import { EXAMPLE_CONFIG } from './examples'
import type { ToolId } from './model'
import { APP_NAME, TAGLINE } from './site'
import { FormatPicker } from './ui/FormatPicker'
import { JsonEditor, type JsonEditorHandle } from './ui/JsonEditor'
import { ProblemsList } from './ui/ProblemsList'

export default function App() {
  const [text, setText] = useState('')
  const [chosen, setChosen] = useState<ToolId | undefined>()
  const editor = useRef<JsonEditorHandle>(null)
  const analysis = useMemo(() => analyze(text, chosen), [text, chosen])
  const errorCount = analysis.problems.filter((p) => p.severity === 'error').length
  const isEmpty = !text.trim()

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{APP_NAME}</h1>
          <p className="text-sm text-slate-400">{TAGLINE}</p>
        </div>
        <div className="flex items-center gap-3">
          <FormatPicker detected={analysis.detected} chosen={chosen} onChoose={setChosen} />
          <button
            type="button"
            onClick={() => setText(EXAMPLE_CONFIG)}
            className="rounded-md bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700"
          >
            Load example
          </button>
        </div>
      </header>

      <main className="grid flex-1 gap-4 p-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="h-[70vh] min-h-80" aria-label="Editor">
          <JsonEditor ref={editor} value={text} onChange={setText} />
        </section>
        <section aria-label="Problems panel" className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-sm font-medium text-slate-300">
            Problems
            {!isEmpty && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${errorCount ? 'bg-red-950 text-red-300' : 'bg-emerald-950 text-emerald-300'}`}
              >
                {errorCount ? `${errorCount} error${errorCount > 1 ? 's' : ''}` : 'OK'}
              </span>
            )}
          </h2>
          <ProblemsList
            problems={analysis.problems}
            isEmpty={isEmpty}
            isUnknown={analysis.format === 'unknown'}
            onSelect={(line) => editor.current?.goToLine(line)}
          />
        </section>
      </main>
    </div>
  )
}
