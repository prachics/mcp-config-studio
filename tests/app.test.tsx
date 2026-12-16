// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App'

afterEach(cleanup)

describe('App', () => {
  it('starts empty and asks for a config', () => {
    render(<App />)
    expect(screen.getByText('Paste a config on the left, or load the example.')).toBeTruthy()
  })

  it('loads the example, detects Claude Desktop and finds no problems', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
    expect(screen.getByRole('combobox')).toHaveProperty('value', 'auto')
    expect(screen.getByText('Claude Desktop (auto)')).toBeTruthy()
    expect(screen.getByText('No problems found.')).toBeTruthy()
  })

  it('shows an error when the user checks the example as VS Code', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'vscode' } })
    expect(screen.getByText(/No "servers" key found/)).toBeTruthy()
    expect(screen.getByText('1 error')).toBeTruthy()
  })
})

describe('App warnings', () => {
  it('counts errors and warnings separately', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'cursor' } })
    // The example's servers have no "type", and one has a plain token.
    expect(screen.getByText('3 warnings')).toBeTruthy()
    expect(screen.queryByText(/error/)).toBeNull()
  })
})

describe('App server cards', () => {
  it('shows one card per server in the example', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
    const cards = screen.getByRole('list', { name: 'Servers' }).querySelectorAll('li')
    expect(cards).toHaveLength(2)
    expect(screen.getByText('filesystem')).toBeTruthy()
    expect(screen.getByText('github')).toBeTruthy()
    expect(screen.getAllByRole('img', { name: 'No problems' })).toHaveLength(2)
  })
})
