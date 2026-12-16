import { describe, expect, it } from 'vitest'
import { changedRange } from '../src/ui/changedRange'

describe('changedRange', () => {
  it('replaces only the part that differs', () => {
    expect(changedRange('"args": "-y pkg"', '"args": ["-y", "pkg"]')).toEqual({ from: 8, to: 16, insert: '["-y", "pkg"]' })
  })

  it('handles an insert, a delete and no change', () => {
    expect(changedRange('ac', 'abc')).toEqual({ from: 1, to: 1, insert: 'b' })
    expect(changedRange('abc', 'ac')).toEqual({ from: 1, to: 2, insert: '' })
    expect(changedRange('same', 'same')).toEqual({ from: 4, to: 4, insert: '' })
  })

  it('does not overlap when the text repeats', () => {
    expect(changedRange('aa', 'aaa')).toEqual({ from: 2, to: 2, insert: 'a' })
  })
})
