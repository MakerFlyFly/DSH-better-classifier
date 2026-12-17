// @vitest-environment jsdom
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useSyncExternalStore } from 'react'
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import { ClassifierTreeView } from '../src/client/Tree.tsx'
import { createClassifierViewStore } from '../src/client/state.ts'
import { emptyState } from '../src/domain/model.ts'
import { zh } from '../src/client/locales.ts'
import type { DataState, InteractionState } from '../src/client/controller.ts'
import type { TreeProps } from '../src/client/contract.ts'
import type { AdapterState } from '../src/client/compat/install.ts'
import type { SessionNode } from '../src/client/compat/tree.ts'
import { SESSION_PAGE_SIZE } from '../src/client/session-page.ts'

afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); vi.unstubAllGlobals() })

function bind<T>(source: { getSnapshot(): T; subscribe(listener: () => void): () => void }) {
  return <S,>(selector: (value: T) => S): S => selector(useSyncExternalStore(source.subscribe, source.getSnapshot, source.getSnapshot))
}

const row = (id: string): SessionNode => ({ id, title: id, blank: false, running: false, runningSubagentCount: 0, completed: false, pinned: false, archived: false, updatedAt: 0 })

function renderTree(ids: string[], currentId?: string) {
  const state = emptyState()
  const data = createSnapshotStore<DataState>({ phase: 'ready', state })
  const interaction = createSnapshotStore<InteractionState>({ drag: [], editor: null, busy: false, notice: null, noticeSeq: 0 })
  const adapter = createSnapshotStore<AdapterState>({ phase: 'ready' })
  const view = createClassifierViewStore().create()
  const props = {
    useClassifier: bind(data), useInteraction: bind(interaction), useAdapter: bind(adapter), useStore: bind(view), actions: view.actions,
    useTagLayout: () => ({ count: 0, minimum: 0 }), measureTags: vi.fn(),
    t: (key: keyof typeof zh, values?: Record<string, string | number>) => Object.entries(values ?? {}).reduce((text, [name, value]) => text.replaceAll('{' + name + '}', String(value)), zh[key] as string),
    edit: vi.fn(), closeEditor: vi.fn(), notice: vi.fn(), refresh: vi.fn(), mutate: vi.fn(), drag: vi.fn(), searchContent: vi.fn(),
    bindBackground: vi.fn(), folderCreated: vi.fn(),
    useContextMenu: () => ({ getTriggerProps: () => ({ tabIndex: 0 }) }),
    useWorkspaces: (select: (value: object) => unknown) => select({ items: [] }),
    usePanelInfo: () => true, query: '', setQuery: vi.fn(), orderBy: 'updated', setOrderBy: vi.fn(),
    archivedFilter: 'default', ready: true, currentId, home: undefined, resultLimit: 20,
    openSession: vi.fn(), startSession: vi.fn(), workspaces: [],
    renderFactorySlot: (_name: string, owner: { node?: SessionNode }) => owner.node
      ? <div role="treeitem" data-row-key={'session:' + owner.node.id}>{owner.node.title}</div>
      : null,
    sessionRows: ids.map(row),
  } as unknown as TreeProps
  return { view: render(<ClassifierTreeView {...props} />), data }
}

describe('classifier tree session paging', () => {
  it('renders only the first page of ungrouped sessions with a show-more control', () => {
    const ids = Array.from({ length: SESSION_PAGE_SIZE + 2 }, (_, index) => String(index).padStart(2, '0'))
    renderTree(ids)
    const tree = screen.getByRole('tree')
    expect(within(tree).getAllByRole('treeitem')).toHaveLength(SESSION_PAGE_SIZE)
    expect(within(tree).getByRole('button', { name: /显示更多/ })).toBeTruthy()
  })

  it('reveals the next page on click and keeps the count accurate', () => {
    const ids = Array.from({ length: SESSION_PAGE_SIZE * 2 + 2 }, (_, index) => String(index).padStart(2, '0'))
    renderTree(ids)
    const tree = screen.getByRole('tree')
    fireEvent.click(within(tree).getByRole('button', { name: /显示更多/ }))
    expect(within(tree).getAllByRole('treeitem')).toHaveLength(SESSION_PAGE_SIZE * 2)
    expect(within(tree).getByRole('button', { name: /显示更多/ })).toBeTruthy()
    fireEvent.click(within(tree).getByRole('button', { name: /显示更多/ }))
    expect(within(tree).getAllByRole('treeitem')).toHaveLength(ids.length)
    expect(within(tree).queryByRole('button', { name: /显示更多/ })).toBeNull()
  })

  it('always keeps the current session visible even past the first page', () => {
    const ids = Array.from({ length: SESSION_PAGE_SIZE * 2 }, (_, index) => 'session-' + String(index).padStart(2, '0'))
    renderTree(ids, ids[11])
    const tree = screen.getByRole('tree')
    // Zero-padded ids sort in creation order, so the current row is genuinely past page one.
    expect(within(tree).getAllByRole('treeitem')).toHaveLength(SESSION_PAGE_SIZE + 1)
    expect(within(tree).getByText(ids[11]!)).toBeTruthy()
  })
})
