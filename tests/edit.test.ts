import { describe, expect, it } from 'vitest'
import { addServer, deleteServer, duplicateServer, renameServer, serverNames, uniqueName } from '../src/formats/edit'
import { readConfig } from '../src/formats/read'
import { validate } from '../src/formats/validate'
import { readFixture } from './fixtures'

const desktop = () => readFixture('claude-desktop', 'valid.json')

describe('server actions', () => {
  it('picks a free name', () => {
    expect(uniqueName('a', [])).toBe('a')
    expect(uniqueName('a', ['a', 'a-2'])).toBe('a-3')
  })

  it('adds a server to an empty page by creating the file', () => {
    const { text, name } = addServer('', 'vscode', 'stdio')
    expect(name).toBe('new-server')
    expect(JSON.parse(text)).toEqual({ servers: { 'new-server': { type: 'stdio', command: '' } } })
  })

  it('adds a server with a free name', () => {
    const first = addServer(desktop(), 'claude-desktop', 'stdio')
    const second = addServer(first.text, 'claude-desktop', 'stdio')
    expect(second.name).toBe('new-server-2')
    expect(serverNames(second.text, 'claude-desktop')).toEqual(['filesystem', 'github', 'new-server', 'new-server-2'])
  })

  it('deletes a server', () => {
    const text = deleteServer(desktop(), 'claude-desktop', 'github')
    expect(serverNames(text, 'claude-desktop')).toEqual(['filesystem'])
    expect(validate(text, 'claude-desktop')).toEqual([])
  })

  it('duplicates a server as name-copy', () => {
    const server = readConfig(JSON.parse(desktop()), 'claude-desktop').servers[1]
    const { text, name } = duplicateServer(desktop(), 'claude-desktop', server)
    expect(name).toBe('github-copy')
    const copy = readConfig(JSON.parse(text), 'claude-desktop').servers[2]
    expect(copy).toEqual({ ...server, name: 'github-copy' })
  })

  it('renames a server in place', () => {
    const text = renameServer(desktop(), 'claude-desktop', 'filesystem', 'files')
    expect(text).not.toBeNull()
    expect(serverNames(text!, 'claude-desktop')).toEqual(['files', 'github'])
    expect(text!.replace('"files"', '"filesystem"')).toBe(desktop())
  })

  it.each([['github'], [''], ['   ']])('refuses to rename to %j', (to) => {
    expect(renameServer(desktop(), 'claude-desktop', 'filesystem', to)).toBeNull()
  })
})
