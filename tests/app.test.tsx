// @vitest-environment jsdom
import { EditorView } from '@codemirror/view'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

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

describe('App edit form', () => {
  const editorText = () => document.querySelector('.cm-content')?.textContent ?? ''

  it('updates the JSON when a field changes', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
    fireEvent.click(screen.getByRole('button', { name: /github/ }))
    fireEvent.change(screen.getByLabelText('Command'), { target: { value: 'bunx' } })
    expect(editorText()).toContain('"command": "bunx"')
    expect(editorText()).toContain('"command": "npx"') // the other server is untouched
  })

  it('updates the form when the JSON changes', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
    fireEvent.click(screen.getByRole('button', { name: /github/ }))
    expect(screen.getByLabelText('Env value 1')).toHaveProperty('value', 'ghp_example_not_real')

    const view = EditorView.findFromDOM(document.querySelector('.cm-editor') as HTMLElement)!
    const doc = view.state.doc.toString()
    const from = doc.indexOf('ghp_example_not_real')
    act(() => view.dispatch({ changes: { from, to: from + 'ghp_example_not_real'.length, insert: 'changed' } }))
    expect(screen.getByLabelText('Env value 1')).toHaveProperty('value', 'changed')
  })

  it('adds an env row', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
    fireEvent.click(screen.getByRole('button', { name: /github/ }))
    fireEvent.click(screen.getByRole('button', { name: '+ Add env entry' }))
    expect(editorText()).toContain('"NEW_VAR": ""')
  })
})

describe('App server actions', () => {
  const editorText = () => document.querySelector('.cm-content')?.textContent ?? ''
  const loadExample = () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
  }

  it('adds a server on an empty page and opens its form', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Add server' }))
    expect(editorText()).toContain('"new-server"')
    expect(screen.getByRole('form', { name: 'Edit new-server' })).toBeTruthy()
  })

  it('renames, duplicates and deletes', () => {
    loadExample()
    fireEvent.click(screen.getByRole('button', { name: /filesystem/ }))
    const name = screen.getByLabelText('Name')
    fireEvent.change(name, { target: { value: 'files' } })
    fireEvent.blur(name)
    expect(editorText()).toContain('"files"')

    fireEvent.click(screen.getByRole('button', { name: 'Duplicate' }))
    expect(editorText()).toContain('"files-copy"')

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(editorText()).not.toContain('"files-copy"')
  })

  it('refuses a rename to a name that exists', () => {
    loadExample()
    fireEvent.click(screen.getByRole('button', { name: /filesystem/ }))
    const name = screen.getByLabelText('Name')
    fireEvent.change(name, { target: { value: 'github' } })
    fireEvent.keyDown(name, { key: 'Enter' })
    expect(screen.getByText('A server called "github" already exists.')).toBeTruthy()
  })

  it('masks a TOKEN value until Show is pressed', () => {
    loadExample()
    fireEvent.click(screen.getByRole('button', { name: /github/ }))
    const value = screen.getByLabelText('Env value 1')
    expect(value).toHaveProperty('type', 'password')
    fireEvent.click(screen.getByRole('button', { name: 'Show Env value 1' }))
    expect(value).toHaveProperty('type', 'text')
  })
})

describe('App saving', () => {
  const editorText = () => document.querySelector('.cm-content')?.textContent ?? ''

  it('keeps your work after a reload', () => {
    const first = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
    first.unmount()
    render(<App />)
    expect(editorText()).toContain('"filesystem"')
  })

  it('clears everything after two clicks', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
    fireEvent.click(screen.getByRole('button', { name: 'Clear everything' }))
    expect(editorText()).toContain('"filesystem"')
    fireEvent.click(screen.getByRole('button', { name: 'Click again to clear' }))
    expect(editorText()).toBe('')
    expect(localStorage.getItem('mcp-studio:v1')).toBeNull()
  })
})

describe('App export', () => {
  const loadExample = () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
  }

  it('exports for VS Code in the new format by default, and the older one on request (audit bug 4)', () => {
    loadExample()
    fireEvent.click(screen.getByRole('tab', { name: 'VS Code' }))
    const output = JSON.parse(screen.getByLabelText('VS Code config').textContent ?? '')
    expect(Object.keys(output)).toEqual(['mcpServers'])
    expect(output.mcpServers.github.type).toBe('stdio')
    expect(screen.getByText('~/.copilot/mcp-config.json')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Download mcp-config.json' })).toBeTruthy()

    fireEvent.click(screen.getByRole('radio', { name: /Older/ }))
    expect(Object.keys(JSON.parse(screen.getByLabelText('VS Code config').textContent ?? ''))).toEqual(['servers'])
    expect(screen.getByText(/remove in February 2027/)).toBeTruthy()
  })

  it('exports for VS Code with servers, the path and Copy', async () => {
    const writes: string[] = []
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (t: string) => void writes.push(t) },
      configurable: true,
    })
    loadExample()
    fireEvent.click(screen.getByRole('tab', { name: 'VS Code' }))
    fireEvent.click(screen.getByRole('radio', { name: /Older/ }))
    const output = screen.getByLabelText('VS Code config').textContent ?? ''
    expect(JSON.parse(output).servers.github.type).toBe('stdio')
    expect(screen.getByText('<workspace>/.vscode/mcp.json')).toBeTruthy()
    expect(output).not.toContain('ghp_example_not_real') // masked on screen
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy' })))
    expect(writes).toHaveLength(1)
    expect(writes[0]).toContain('"GITHUB_PERSONAL_ACCESS_TOKEN": "ghp_example_not_real"') // the real file is copied
    expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy()
  })

  it('blocks export while there are errors', () => {
    loadExample()
    fireEvent.click(screen.getByRole('button', { name: /filesystem/ }))
    fireEvent.change(screen.getByLabelText('Transport'), { target: { value: 'http' } })
    expect(screen.getByText(/before exporting/)).toBeTruthy()
  })
})

describe('App secret masking', () => {
  it('hides secrets in the editor until Show secrets is ticked', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
    const editorText = () => document.querySelector('.cm-content')?.textContent ?? ''
    expect(editorText()).not.toContain('ghp_example_not_real')
    fireEvent.click(screen.getByLabelText('Show secrets'))
    expect(editorText()).toContain('ghp_example_not_real')
  })
})

describe('App landing', () => {
  it('has the promise and loads an example from the hero', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Fix and convert MCP configs for every AI tool.' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Load an example' }))
    expect(screen.getByText('No problems found.')).toBeTruthy()
  })
})

describe('App demo clip', () => {
  it('shows the muted, looping demo clip with a poster and both formats', () => {
    render(<App />)
    const video = screen.getByLabelText(/^Demo: fixing a missing comma/) as HTMLVideoElement
    expect(video.muted).toBe(true)
    expect(video.loop).toBe(true)
    expect(video.getAttribute('poster')).toBe('/demo/poster.webp')
    const sources = [...video.querySelectorAll('source')].map((s) => s.getAttribute('src'))
    expect(sources).toEqual(['/demo/demo.webm', '/demo/demo.mp4'])
  })
})

describe('App feature sections', () => {
  it('shows a described screenshot for each feature and a closing call to action', () => {
    render(<App />)
    for (const name of ['Find the broken line', 'Edit without touching JSON', 'Convert to any tool']) {
      expect(screen.getByRole('heading', { level: 3, name })).toBeTruthy()
    }
    const shots = screen.getAllByRole('img').filter((img) => img.getAttribute('src')?.startsWith('/demo/shot-'))
    expect(shots).toHaveLength(3)
    for (const shot of shots) expect(shot.getAttribute('alt')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Star on GitHub' })).toBeTruthy()
  })
})

describe('App string args (audit bug 1)', () => {
  const STRING_ARGS = `{
  "mcpServers": {
    "dbhub": {
      "type": "stdio",
      "command": "npx",
      "args": "-y @bytebase/dbhub"
    }
  }
}
`
  const view = () => EditorView.findFromDOM(document.querySelector('.cm-editor') as HTMLElement)!

  it('shows string args in the form and keeps them, and the type, when an arg is added', () => {
    localStorage.setItem('mcp-studio:v1', JSON.stringify({ text: STRING_ARGS }))
    render(<App />)
    fireEvent.click(within(screen.getByRole('list', { name: 'Servers' })).getByRole('button', { name: /dbhub/ }))
    expect(screen.getByLabelText('Args 1')).toHaveProperty('value', '-y')
    expect(screen.getByLabelText('Args 2')).toHaveProperty('value', '@bytebase/dbhub')

    fireEvent.click(screen.getByRole('button', { name: '+ Add arg' }))
    const server = JSON.parse(view().state.doc.toString()).mcpServers.dbhub
    expect(server).toEqual({ type: 'stdio', command: 'npx', args: ['-y', '@bytebase/dbhub', ''] })
  })

  it('lets Ctrl+Z in the editor undo a form edit', async () => {
    const { undo } = await import('@codemirror/commands')
    localStorage.setItem('mcp-studio:v1', JSON.stringify({ text: STRING_ARGS }))
    render(<App />)
    fireEvent.click(within(screen.getByRole('list', { name: 'Servers' })).getByRole('button', { name: /dbhub/ }))
    fireEvent.click(screen.getByRole('button', { name: '+ Add arg' }))
    expect(view().state.doc.toString()).not.toBe(STRING_ARGS)
    act(() => {
      undo(view())
    })
    expect(view().state.doc.toString()).toBe(STRING_ARGS)
  })

  it('has an Undo button that undoes a form edit', () => {
    localStorage.setItem('mcp-studio:v1', JSON.stringify({ text: STRING_ARGS }))
    render(<App />)
    fireEvent.click(within(screen.getByRole('list', { name: 'Servers' })).getByRole('button', { name: /dbhub/ }))
    fireEvent.click(screen.getByRole('button', { name: '+ Add arg' }))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(view().state.doc.toString()).toBe(STRING_ARGS)
  })
})

describe('App duplicate server names (audit bug 2)', () => {
  it('shows an error instead of silently dropping a server', async () => {
    const { readFixture } = await import('./fixtures')
    localStorage.setItem('mcp-studio:v1', JSON.stringify({ text: readFixture('cursor', 'broken-duplicate-name.json') }))
    render(<App />)
    expect(screen.getByText(/Two servers are named "supabase"/)).toBeTruthy()
    expect(screen.getByText('1 error')).toBeTruthy()
  })
})

describe('App on phones (audit bug 3)', () => {
  // jsdom has no layout, so this checks the rule that fixes it: a grid
  // column of plain "1fr" grows to fit long code, which made the page 803px
  // wide on a 390px phone. minmax(0, 1fr) lets it shrink instead.
  it('uses shrinkable grid columns for the editor area and the server cards', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load example' }))
    expect(screen.getByRole('main').className).toContain('grid-cols-[minmax(0,1fr)]')
    expect(screen.getByRole('list', { name: 'Servers' }).className).toContain('grid-cols-[minmax(0,1fr)]')
  })
})
