import { TOOL_IDS, type ToolId } from './model'

/** The only place the app keeps anything: this browser's localStorage. */
export const STORAGE_KEY = 'mcp-studio:v1'

export interface SavedState {
  text: string
  chosen?: ToolId
}

export function loadState(storage: Storage | undefined = globalThis.localStorage): SavedState {
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (!raw) return { text: '' }
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return { text: '' }
    const { text, chosen } = value as Record<string, unknown>
    return {
      text: typeof text === 'string' ? text : '',
      chosen: TOOL_IDS.includes(chosen as ToolId) ? (chosen as ToolId) : undefined,
    }
  } catch {
    return { text: '' }
  }
}

export function saveState(state: SavedState, storage: Storage | undefined = globalThis.localStorage): void {
  try {
    if (!state.text && !state.chosen) storage?.removeItem(STORAGE_KEY)
    else storage?.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage can be full or blocked (private mode); the app still works without it.
  }
}

export function clearState(storage: Storage | undefined = globalThis.localStorage): void {
  try {
    storage?.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to do.
  }
}
