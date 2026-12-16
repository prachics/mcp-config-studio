// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { clearState, loadState, saveState, STORAGE_KEY } from '../src/storage'

afterEach(() => localStorage.clear())

describe('storage', () => {
  it('saves and loads text and the picked tool', () => {
    saveState({ text: '{}', chosen: 'cursor' })
    expect(loadState()).toEqual({ text: '{}', chosen: 'cursor' })
  })

  it('uses the mcp-studio:v1 key', () => {
    saveState({ text: '{}' })
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{"text":"{}"}')
    expect(STORAGE_KEY).toBe('mcp-studio:v1')
  })

  it('removes the key when there is nothing to keep', () => {
    saveState({ text: '{}' })
    saveState({ text: '' })
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('ignores broken or unexpected saved data', () => {
    localStorage.setItem(STORAGE_KEY, 'not json')
    expect(loadState()).toEqual({ text: '' })
    localStorage.setItem(STORAGE_KEY, '{"text": 5, "chosen": "notepad"}')
    expect(loadState()).toEqual({ text: '', chosen: undefined })
  })

  it('clears', () => {
    saveState({ text: '{}' })
    clearState()
    expect(loadState()).toEqual({ text: '' })
  })
})
