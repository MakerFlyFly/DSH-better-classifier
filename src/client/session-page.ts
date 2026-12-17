/** Render-time paging of session rows in the classifier tree. */
import type { ClassifierTree } from '../domain/tree.ts'
import type { SessionNode } from './compat/tree.ts'

/** Non-blank session rows shown in a container before "show more". */
export const SESSION_PAGE_SIZE = 10
/** Attention-bearing rows only raise the watermark inside this prefix; older ones stay paged. */
export const SESSION_PAGE_AUTO_MAX = 50

export interface PageVisibility {
  /** Always shown regardless of position: the current and the revealed session. */
  revealed: ReadonlySet<string>
  /** Shown while within the attention prefix: running, awaiting, or unread-completed rows. */
  attention: ReadonlySet<string>
}

export interface ContainerPage {
  /** Ordered children to render, with paged-out session rows removed. */
  keys: string[]
  /** Number of session rows withheld from this container. */
  hidden: number
}

/**
 * Collect the two visibility sets from session rows and navigation state.
 * Current/revealed sessions are unconditional so opening a conversation never hides its own
 * row; attention markers are bounded so a backlog of old unread rows cannot defeat paging.
 */
export function pageVisibility(
  sessions: ReadonlyMap<string, SessionNode>,
  currentId: string | undefined,
  revealSessionId: string | undefined,
): PageVisibility {
  const attention = new Set<string>()
  for (const row of sessions.values()) {
    if (row.running || row.runningSubagentCount > 0 || row.pendingInteraction !== undefined || row.completed) attention.add(row.id)
  }
  const revealed = new Set<string>()
  if (currentId !== undefined) revealed.add(currentId)
  if (revealSessionId !== undefined) revealed.add(revealSessionId)
  return { revealed, attention }
}

/**
 * Page a container's ordered children without touching the data behind them.
 *
 * Folder, project and other non-session children always render, so the classification
 * skeleton stays intact. Blank sessions never count toward the watermark and stay visible.
 * Every session remains in the tree and in search candidates; only the rows drawn in this
 * container are bounded.
 */
export function pageContainer(
  children: readonly string[],
  tree: ClassifierTree,
  sessions: ReadonlyMap<string, SessionNode>,
  watermark: number,
  visibility: PageVisibility,
): ContainerPage {
  const keys: string[] = []
  let count = 0
  let hidden = 0
  for (const key of children) {
    const node = tree.nodes.get(key)
    if (node === undefined || node.ref.kind !== 'session') { keys.push(key); continue }
    const row = sessions.get(node.ref.id)
    if (row?.blank === true) { keys.push(key); continue }
    count++
    if (count <= watermark || visibility.revealed.has(node.ref.id)
      || (count <= SESSION_PAGE_AUTO_MAX && visibility.attention.has(node.ref.id))) keys.push(key)
    else hidden++
  }
  return { keys, hidden }
}
