import { undo } from '@codemirror/commands'
import { json } from '@codemirror/lang-json'
import { Compartment, EditorSelection } from '@codemirror/state'
import { oneDark } from '@codemirror/theme-one-dark'
import { EditorView, basicSetup } from 'codemirror'
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react'
import { changedRange } from './changedRange'
import { secretMask } from './secretMask'

export interface JsonEditorHandle {
  /** Move the cursor to a 1-based line, select it and scroll it into view. */
  goToLine: (line: number) => void
  /** Scroll the editor into view and put the cursor in it. */
  focus: () => void
  /** Undo the last change, whether it came from typing or from the form. */
  undo: () => void
}

interface Props {
  value: string
  onChange: (value: string) => void
  /** Show secret values as dots. */
  hideSecrets: boolean
  ref?: Ref<JsonEditorHandle>
}

const theme = EditorView.theme({
  '&': { height: '100%', fontSize: '13px' },
  '&.cm-editor': { backgroundColor: '#0b1120' },
  '.cm-gutters': { backgroundColor: '#0b1120' },
  '.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
})

export function JsonEditor({ value, onChange, hideSecrets, ref }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const initialValue = useRef(value)
  const initialHide = useRef(hideSecrets)
  const mask = useRef(new Compartment())
  const onChangeRef = useRef(onChange)
  useLayoutEffect(() => {
    onChangeRef.current = onChange
  })

  useEffect(() => {
    if (!host.current) return
    const editor = new EditorView({
      doc: initialValue.current,
      parent: host.current,
      extensions: [
        basicSetup,
        json(),
        oneDark,
        mask.current.of(initialHide.current ? secretMask : []),
        theme,
        EditorView.contentAttributes.of({ 'aria-label': 'Config JSON' }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChangeRef.current(update.state.doc.toString())
        }),
      ],
    })
    view.current = editor
    return () => {
      editor.destroy()
      view.current = null
    }
    // The editor is created once; later value changes are synced below.
  }, [])

  // Sync outside changes (such as "Load example" or the form) into the
  // editor. Only the changed middle part is replaced, so the cursor stays
  // put and Ctrl+Z undoes a form edit like any other edit.
  useEffect(() => {
    const editor = view.current
    if (!editor) return
    const current = editor.state.doc.toString()
    if (current !== value) {
      editor.dispatch({ changes: changedRange(current, value), userEvent: 'input.form' })
    }
  }, [value])

  useEffect(() => {
    view.current?.dispatch({ effects: mask.current.reconfigure(hideSecrets ? secretMask : []) })
  }, [hideSecrets])

  useImperativeHandle(ref, () => ({
    focus() {
      host.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
      view.current?.focus()
    },
    undo() {
      if (view.current) undo(view.current)
    },
    goToLine(line: number) {
      const editor = view.current
      if (!editor) return
      const target = editor.state.doc.line(Math.min(Math.max(line, 1), editor.state.doc.lines))
      editor.dispatch({
        selection: EditorSelection.range(target.from, target.to),
        effects: EditorView.scrollIntoView(target.from, { y: 'center' }),
      })
      editor.focus()
    },
  }))

  return <div ref={host} className="h-full overflow-hidden rounded-lg border border-slate-800" />
}
