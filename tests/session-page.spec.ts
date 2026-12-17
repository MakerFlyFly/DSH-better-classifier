// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import type { ClassifierTree, TreeNode } from '../src/domain/tree.ts'
import type { EntityRef } from '../src/types.ts'
import type { SessionNode } from '../src/client/compat/tree.ts'
import {
  pageContainer, pageVisibility, SESSION_PAGE_AUTO_MAX, SESSION_PAGE_SIZE,
} from '../src/client/session-page.ts'

function treeOf(refs: readonly EntityRef[]): ClassifierTree {
  const nodes = new Map<string, TreeNode>()
  for (const ref of refs) {
    const key = ref.kind + ':' + ref.id
    nodes.set(key, { ref, parent: { kind: 'root' }, label: ref.id, depth: 0, children: [], searchable: true })
  }
  return { nodes, roots: [], order: [], catalog: { projects: [], sessionIds: [] }, lookup: { projects: new Map(), sessions: new Map(), byId: new Map(), names: new Map(), folders: new Map() } } as unknown as ClassifierTree
}

function session(id: string, overrides: Partial<SessionNode> = {}): SessionNode {
  return { id, title: id, blank: false, running: false, runningSubagentCount: 0, completed: false, pinned: false, archived: false, updatedAt: 0, ...overrides }
}

function sessionsOf(rows: readonly SessionNode[]): Map<string, SessionNode> {
  return new Map(rows.map(row => [row.id, row]))
}

const none = pageVisibility(new Map(), undefined, undefined)

describe('session row paging', () => {
  it('shows only the first page of non-blank sessions and reports the remainder', () => {
    const ids = Array.from({ length: SESSION_PAGE_SIZE + 3 }, (_, index) => `s${index}`)
    const page = pageContainer(
      ids.map(id => 'session:' + id), treeOf(ids.map(id => ({ kind: 'session', id }))),
      sessionsOf(ids.map(id => session(id))), SESSION_PAGE_SIZE, none,
    )
    expect(page.keys).toEqual(ids.slice(0, SESSION_PAGE_SIZE).map(id => 'session:' + id))
    expect(page.hidden).toBe(3)
  })

  it('raises the bound with the watermark and reveals everything when fully raised', () => {
    const ids = Array.from({ length: 12 }, (_, index) => `s${index}`)
    const tree = treeOf(ids.map(id => ({ kind: 'session', id })))
    const rows = sessionsOf(ids.map(id => session(id)))
    expect(pageContainer(ids.map(id => 'session:' + id), tree, rows, 8, none).keys).toHaveLength(8)
    expect(pageContainer(ids.map(id => 'session:' + id), tree, rows, 12, none)).toEqual({ keys: ids.map(id => 'session:' + id), hidden: 0 })
  })

  it('keeps folders and projects in place and never counts them against the page', () => {
    const refs: EntityRef[] = [
      { kind: 'folder', id: 'f' },
      ...Array.from({ length: SESSION_PAGE_SIZE + 2 }, (_, index) => ({ kind: 'session' as const, id: `s${index}` })),
    ]
    const ids = refs.filter(ref => ref.kind === 'session').map(ref => ref.id)
    const page = pageContainer(refs.map(ref => ref.kind + ':' + ref.id), treeOf(refs), sessionsOf(ids.map(id => session(id))), SESSION_PAGE_SIZE, none)
    expect(page.keys[0]).toBe('folder:f')
    expect(page.keys.filter(key => key.startsWith('session:'))).toHaveLength(SESSION_PAGE_SIZE)
    expect(page.hidden).toBe(2)
  })

  it('never pages out blank sessions and does not count them', () => {
    const refs: EntityRef[] = [{ kind: 'session', id: 'blank' }, ...Array.from({ length: SESSION_PAGE_SIZE + 3 }, (_, index) => ({ kind: 'session' as const, id: `s${index}` }))]
    const rows = sessionsOf([session('blank', { blank: true }), ...Array.from({ length: SESSION_PAGE_SIZE + 3 }, (_, index) => session(`s${index}`))])
    const page = pageContainer(refs.map(ref => ref.kind + ':' + ref.id), treeOf(refs), rows, SESSION_PAGE_SIZE, none)
    expect(page.keys[0]).toBe('session:blank')
    expect(page.keys.filter(key => key.startsWith('session:') && key !== 'session:blank')).toHaveLength(SESSION_PAGE_SIZE)
    expect(page.hidden).toBe(3)
  })

  it('keeps the current and revealed sessions visible regardless of their position', () => {
    const ids = Array.from({ length: SESSION_PAGE_SIZE * 2 }, (_, index) => `s${index}`)
    const rows = sessionsOf(ids.map(id => session(id)))
    const tree = treeOf(ids.map(id => ({ kind: 'session', id })))
    const keys = ids.map(id => 'session:' + id)
    const current = ids[ids.length - 2]!, revealed = ids[ids.length - 1]!
    const visibility = pageVisibility(rows, current, revealed)
    const page = pageContainer(keys, tree, rows, SESSION_PAGE_SIZE, visibility)
    expect(page.keys).toContain('session:' + current)
    expect(page.keys).toContain('session:' + revealed)
    expect(page.hidden).toBe(SESSION_PAGE_SIZE - 2)
  })

  it('lifts attention rows inside the prefix but lets old unread rows page out', () => {
    const ids = Array.from({ length: SESSION_PAGE_AUTO_MAX + 5 }, (_, index) => `s${index}`)
    const rows = sessionsOf(ids.map(id => session(id)))
    const tree = treeOf(ids.map(id => ({ kind: 'session', id })))
    const keys = ids.map(id => 'session:' + id)
    const visibility = pageVisibility(rows, undefined, undefined)
    visibility.attention.add('s7')
    visibility.attention.add('s' + (SESSION_PAGE_AUTO_MAX + 2))
    const page = pageContainer(keys, tree, rows, SESSION_PAGE_SIZE, visibility)
    expect(page.keys).toContain('session:s7')
    expect(page.keys).not.toContain('session:s' + (SESSION_PAGE_AUTO_MAX + 2))
  })

  it('classifies running, subagent, pending and unread-completed rows as attention', () => {
    const rows = sessionsOf([
      session('running', { running: true }),
      session('subagent', { runningSubagentCount: 1 }),
      session('pending', { pendingInteraction: { kind: 'question', questions: [] } as never }),
      session('completed', { completed: true }),
      session('plain'),
    ])
    expect(pageVisibility(rows, 'current', 'reveal')).toEqual({
      attention: new Set(['running', 'subagent', 'pending', 'completed']),
      revealed: new Set(['current', 'reveal']),
    })
  })
})
