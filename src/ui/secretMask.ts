import { RangeSetBuilder } from '@codemirror/state'
import { Decoration, EditorView, ViewPlugin, WidgetType, type DecorationSet, type ViewUpdate } from '@codemirror/view'
import { findSecretRanges } from '../secrets'

class DotsWidget extends WidgetType {
  readonly length: number
  constructor(length: number) {
    super()
    this.length = length
  }
  eq(other: DotsWidget) {
    return other.length === this.length
  }
  toDOM() {
    const span = document.createElement('span')
    span.textContent = '•'.repeat(Math.min(this.length, 12))
    span.title = 'Hidden secret. Turn on "Show secrets" to see it.'
    span.className = 'cm-secret'
    return span
  }
}

function build(view: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>()
  for (const { from, to } of findSecretRanges(view.state.doc.toString())) {
    builder.add(from, to, Decoration.replace({ widget: new DotsWidget(to - from) }))
  }
  return builder.finish()
}

/** Shows secret values in the editor as dots. The text itself is unchanged. */
export const secretMask = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet
    constructor(view: EditorView) {
      this.decorations = build(view)
    }
    update(update: ViewUpdate) {
      if (update.docChanged) this.decorations = build(update.view)
    }
  },
  {
    decorations: (plugin) => plugin.decorations,
    provide: (plugin) => EditorView.atomicRanges.of((view) => view.plugin(plugin)?.decorations ?? Decoration.none),
  },
)
