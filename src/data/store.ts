import { REFS } from '../apps/refs'
import { appById, installationId } from '../apps/registry'
import { BLUEPRINTS } from './blueprints'
import { COLLECTIONS, DEFAULTS, emptySnapshot, normalize } from './schema'
import type { Operation, StorageAdapter } from './storage'
import type { CollectionName, Collections, Snapshot } from './types'

export interface State { data: Snapshot; ready: boolean; error: string }

const ACTIVITY_LIMIT = 200
const LABELS: Partial<Record<CollectionName, string>> = {
  ventures: 'venture', tasks: 'task', projects: 'project', milestones: 'milestone', folders: 'folder', docs: 'document',
  ideas: 'idea', competitors: 'competitor', goals: 'goal', kpis: 'KPI', decisions: 'decision', product: 'product item',
  finance: 'finance entry', clients: 'client', campaigns: 'campaign', assets: 'asset', licenses: 'license', permissions: 'permission',
  clearances: 'clearance checklist', clearanceItems: 'checklist item', services: 'service', estimates: 'estimate', estimateLines: 'estimate line',
  engagements: 'engagement', changeOrders: 'change order', timeEntries: 'time entry', costs: 'cost', payments: 'payment',
}

export const titleOf = (record: object): string => {
  const r = record as Record<string, unknown>
  return String(r.title || r.name || r.description || 'Untitled')
}

export const newId = () => crypto.randomUUID()

/**
 * The repository the UI talks to. It keeps an in-memory copy for instant reads and writes through
 * the storage adapter; state only changes after the write succeeds.
 */
export function createStore(adapter: StorageAdapter, onCommit: () => void = () => {}) {
  let state: State = { data: emptySnapshot(), ready: false, error: '' }
  const listeners = new Set<() => void>()
  let queue: Promise<unknown> = Promise.resolve()

  const set = (next: Partial<State>) => {
    state = { ...state, ...next }
    listeners.forEach((listener) => listener())
  }

  /** Writes run one at a time so each is built from the state the previous one produced. */
  function write<T>(build: (data: Snapshot) => { ops: Operation[]; result: T }): Promise<T> {
    const run = queue.then(async () => {
      const { ops, result } = build(state.data)
      try {
        await adapter.commit(ops)
      } catch (error) {
        set({ error: `Your change was not saved. ${error instanceof Error ? error.message : ''}`.trim() })
        throw error
      }
      const data = { ...state.data } as Record<CollectionName, { id: string }[]>
      for (const op of ops) {
        const list = data[op.collection]
        if (op.type === 'delete') data[op.collection] = list.filter((r) => r.id !== op.id)
        else
          data[op.collection] = list.some((r) => r.id === op.record.id)
            ? list.map((r) => (r.id === op.record.id ? op.record : r))
            : [...list, op.record]
      }
      set({ data: data as unknown as Snapshot, error: '' })
      onCommit()
      return result
    })
    queue = run.catch(() => {})
    return run
  }

  function build<K extends CollectionName>(name: K, values: Partial<Collections[K]>): Collections[K] {
    const now = new Date().toISOString()
    return normalize(name, { ...DEFAULTS[name], id: newId(), createdAt: now, ...values, updatedAt: now })
  }

  function log(data: Snapshot, ventureId: string, action: string, summary: string): Operation[] {
    const entry = build('activity', { ventureId, action, summary })
    const old = [...data.activity].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(ACTIVITY_LIMIT - 1)
    return [
      { type: 'put', collection: 'activity', record: entry },
      ...old.map((r): Operation => ({ type: 'delete', collection: 'activity', id: r.id })),
    ]
  }

  const ventureOf = (name: CollectionName, record: object) =>
    name === 'ventures' ? (record as { id: string }).id : ((record as { ventureId?: string }).ventureId ?? '')

  function blueprintRecords(ventureId: string, blueprintId: string): Operation[] {
    const blueprint = BLUEPRINTS.find((b) => b.id === blueprintId) ?? BLUEPRINTS[0]
    const folders = [...blueprint.folders, 'Templates'].map((name) => build('folders', { ventureId, name }))
    const templates = blueprint.templates.map((t) =>
      build('docs', { ventureId, folderId: folders[folders.length - 1].id, kind: 'template', ...t }),
    )
    return [
      ...folders.map((record): Operation => ({ type: 'put', collection: 'folders', record })),
      ...templates.map((record): Operation => ({ type: 'put', collection: 'docs', record })),
    ]
  }

  /** Keeps one venture's records from pointing at another's after a project, milestone or task moves. */
  function unlinkMoved(data: Snapshot, name: CollectionName, id: string, ventureId: string): Operation[] {
    const put = <T extends { id: string }>(collection: CollectionName, record: T): Operation => ({ type: 'put', collection, record })
    const apps: Operation[] = []
    const stranded = REFS.filter(([, , to]) => to === name).flatMap(([from, field]) =>
      (data[from] as unknown as Record<string, unknown>[])
        .filter((r) => r.ventureId !== ventureId && [r[field]].flat().includes(id))
        .map((r) => {
          const next: Record<string, unknown> = { ...r, [field]: Array.isArray(r[field]) ? (r[field] as string[]).filter((v) => v !== id) : '' }
          if (name === 'finance' && 'amount' in next) next.amount = data.finance.find((f) => f.id === id)?.amount ?? next.amount
          return put(from, next as { id: string })
        }),
    )
    apps.push(...stranded)
    if (name === 'projects')
      return [
        ...apps,
        ...data.tasks.filter((t) => t.projectId === id).map((t) => put('tasks', { ...t, projectId: '' })),
        ...data.milestones.filter((m) => m.projectId === id).map((m) => put('milestones', { ...m, projectId: '' })),
      ]
    if (name === 'milestones') return data.tasks.filter((t) => t.milestoneId === id).map((t) => put('tasks', { ...t, milestoneId: '' }))
    // Subtasks travel with their parent.
    if (name === 'tasks')
      return data.tasks
        .filter((t) => t.parentId === id)
        .flatMap((t) => [put('tasks', { ...t, ventureId, projectId: '', milestoneId: '' }), ...unlinkMoved(data, 'tasks', t.id, ventureId)])
        .concat(apps)
    return apps
  }

  /** Clears, or removes, application records that point at deleted records. */
  function repair(data: Snapshot, gone: [CollectionName, string][], ops: Operation[]) {
    const touched = new Map<string, Operation>()
    const removed = new Set(gone.map(([name, id]) => `${name}:${id}`))
    for (let i = 0; i < gone.length; i++) {
      const [to, id] = gone[i]
      for (const [from, field, target, cascade] of REFS) {
        if (target !== to) continue
        for (const original of data[from] as unknown as Record<string, unknown>[]) {
          const key = `${from}:${original.id}`
          if (removed.has(key)) continue
          const record = ((touched.get(key) as { record?: Record<string, unknown> })?.record ?? original) as Record<string, unknown>
          const value = record[field]
          if (value !== id && !(Array.isArray(value) && value.includes(id))) continue
          if (cascade) {
            removed.add(key)
            touched.set(key, { type: 'delete', collection: from, id: String(original.id) })
            gone.push([from, String(original.id)])
            continue
          }
          const next = { ...record, [field]: Array.isArray(value) ? value.filter((v) => v !== id) : '' } as Record<string, unknown>
          // Keep the figure when its finance entry goes away.
          if (target === 'finance' && 'amount' in next) next.amount = data.finance.find((f) => f.id === id)?.amount ?? next.amount
          touched.set(key, { type: 'put', collection: from, record: next as { id: string } })
        }
      }
    }
    ops.push(...touched.values())
  }

  function setApp(ventureId: string, appId: string, enabled: boolean) {
    return write((data) => {
      const app = appById(appId)
      const venture = data.ventures.find((v) => v.id === ventureId)
      if (!app || !venture) throw new Error('That application or venture does not exist.')
      const id = installationId(ventureId, appId)
      const current = data.installations.find((i) => i.id === id)
      const now = new Date().toISOString()
      const record = build('installations', {
        ...current, id, ventureId, appId, enabled, createdAt: current?.createdAt ?? now, installedAt: current?.installedAt || now,
        preferences: current?.preferences ?? Object.fromEntries(app.preferences.map((p) => [p.key, p.fallback])),
      })
      const ops: Operation[] = [
        { type: 'put', collection: 'installations', record },
        ...log(data, ventureId, enabled ? 'enabled' : 'disabled', `${enabled ? 'Enabled' : 'Disabled'} ${app.name}`),
      ]
      return { ops, result: record }
    })
  }

  /** Creates the matching finance entry once and links it, so the amount is never entered twice. */
  function recordInFinance(collection: 'licenses' | 'costs' | 'payments', id: string) {
    return write((data) => {
      const record = (data[collection] as unknown as Record<string, unknown>[]).find((r) => r.id === id)
      if (!record) throw new Error('That record no longer exists.')
      if (record.financeId) throw new Error('This is already linked to a finance entry.')
      const amount = Number(collection === 'licenses' ? record.cost : record.amount)
      if (!(amount > 0)) throw new Error('Enter an amount first.')
      const date = String((collection === 'licenses' ? record.effective : collection === 'costs' ? record.date : record.receivedDate) || '')
      const entry = build('finance', {
        ventureId: String(record.ventureId), kind: collection === 'payments' ? 'revenue' : 'expense', amount, date,
        description: titleOf(record), category: collection === 'licenses' ? 'Licensing' : 'Client work',
      })
      return {
        result: entry,
        ops: [
          { type: 'put', collection: 'finance', record: entry },
          { type: 'put', collection, record: { ...record, financeId: entry.id, updatedAt: entry.createdAt } as unknown as { id: string } },
          ...log(data, String(record.ventureId), 'created', `Added finance entry “${titleOf(record)}”`),
        ] as Operation[],
      }
    })
  }

  function create<K extends CollectionName>(name: K, values: Partial<Collections[K]>) {
    return write((data) => {
      const record = build(name, values)
      const ops: Operation[] = [{ type: 'put', collection: name, record }]
      if (name === 'ventures') ops.push(...blueprintRecords(record.id, (record as Collections['ventures']).blueprint))
      ops.push(...log(data, ventureOf(name, record), 'created', `Added ${LABELS[name]} “${titleOf(record)}”`))
      return { ops, result: record }
    })
  }

  function update<K extends CollectionName>(name: K, id: string, patch: Partial<Collections[K]>) {
    return write((data) => {
      const current = (data[name] as Collections[K][]).find((r) => r.id === id)
      if (!current) throw new Error('That record no longer exists.')
      const record = normalize(name, { ...current, ...patch, id, updatedAt: new Date().toISOString() })
      const ops: Operation[] = [{ type: 'put', collection: name, record }]
      if (name !== 'ventures' && ventureOf(name, current) !== ventureOf(name, record)) ops.push(...unlinkMoved(data, name, id, ventureOf(name, record)))
      const before = current as unknown as Record<string, unknown>
      const after = record as unknown as Record<string, unknown>
      let verb = 'Updated'
      if (after.status === 'done' && before.status !== 'done') verb = 'Completed'
      if (after.archivedAt && !before.archivedAt) verb = 'Archived'
      if (!after.archivedAt && before.archivedAt) verb = 'Restored'
      ops.push(...log(data, ventureOf(name, record), verb.toLowerCase(), `${verb} ${LABELS[name]} “${titleOf(record)}”`))
      return { ops, result: record }
    })
  }

  /** Deletes a record and repairs anything that pointed at it. Ventures are archived, never deleted. */
  function remove(name: Exclude<CollectionName, 'ventures'>, id: string) {
    return write((data) => {
      const record = (data[name] as { id: string }[]).find((r) => r.id === id)
      if (!record) return { ops: [], result: undefined }
      const ops: Operation[] = [{ type: 'delete', collection: name, id }]
      const patch = <K extends CollectionName>(collection: K, match: (r: Collections[K]) => boolean, change: (r: Collections[K]) => Partial<Collections[K]>) => {
        for (const item of data[collection] as Collections[K][]) {
          if (match(item)) ops.push({ type: 'put', collection, record: { ...item, ...change(item) } })
        }
      }
      if (name === 'tasks') {
        const doomed = new Set([id])
        for (let size = 0; size !== doomed.size; ) {
          size = doomed.size
          data.tasks.forEach((t) => doomed.has(t.parentId) && doomed.add(t.id))
        }
        doomed.delete(id)
        doomed.forEach((child) => ops.push({ type: 'delete', collection: 'tasks', id: child }))
      }
      if (name === 'projects') {
        patch('tasks', (t) => t.projectId === id, () => ({ projectId: '' }))
        patch('milestones', (m) => m.projectId === id, () => ({ projectId: '' }))
      }
      if (name === 'milestones') patch('tasks', (t) => t.milestoneId === id, () => ({ milestoneId: '' }))
      if (name === 'folders') {
        const parentId = data.folders.find((f) => f.id === id)?.parentId ?? ''
        patch('folders', (f) => f.parentId === id, () => ({ parentId }))
        patch('docs', (d) => d.folderId === id, () => ({ folderId: parentId }))
      }
      // Links are stored as "collection:id".
      const linksHere = (link: string) => link.endsWith(`:${id}`)
      patch('docs', (d) => d.id !== id && d.linked.some(linksHere), (d) => ({ linked: d.linked.filter((x) => !linksHere(x)) }))
      repair(data, ops.flatMap((op): [CollectionName, string][] => (op.type === 'delete' ? [[op.collection, op.id]] : [])), ops)
      ops.push(...log(data, ventureOf(name, record), 'deleted', `Deleted ${LABELS[name]} “${titleOf(record)}”`))
      return { ops, result: undefined }
    })
  }

  /** Creates the venture, keeps the idea's research as a document and links the two, in one write. */
  function convertIdea(ideaId: string, values: Partial<Collections['ventures']>) {
    return write((data) => {
      const idea = data.ideas.find((i) => i.id === ideaId)
      if (!idea) throw new Error('That idea no longer exists.')
      if (idea.ventureId) throw new Error('That idea has already been converted.')
      const venture = build('ventures', values)
      const sections: [string, string][] = [
        ['Description', idea.description], ['Target customer', idea.targetCustomer], ['Problem', idea.problem],
        ['Unique value proposition', idea.uvp], ['Proposed monetization', idea.monetization],
        ['Competitive landscape', idea.competition], ['Validation notes', idea.validationNotes], ['Next steps', idea.nextSteps],
      ]
      const brief = build('docs', {
        ventureId: venture.id, kind: 'research', departmentId: 'research', title: `Original idea: ${idea.name}`,
        body: sections.filter(([, text]) => text).map(([heading, text]) => `${heading}\n${text}`).join('\n\n'),
      })
      return {
        result: venture,
        ops: [
          { type: 'put', collection: 'ventures', record: venture },
          ...blueprintRecords(venture.id, venture.blueprint),
          { type: 'put', collection: 'docs', record: brief },
          { type: 'put', collection: 'ideas', record: { ...idea, ventureId: venture.id, updatedAt: venture.createdAt } },
          ...log(data, venture.id, 'converted', `Converted idea “${idea.name}” into a venture`),
        ] as Operation[],
      }
    })
  }

  /** `replace` empties the workspace first; `merge` adds records and overwrites those with matching ids. */
  function importData(incoming: Snapshot, mode: 'merge' | 'replace') {
    return write((data) => {
      const ops: Operation[] = []
      for (const name of COLLECTIONS) {
        if (mode === 'replace') (data[name] as { id: string }[]).forEach((r) => ops.push({ type: 'delete', collection: name, id: r.id }))
        ;(incoming[name] as { id: string }[]).forEach((record) => ops.push({ type: 'put', collection: name, record }))
      }
      return { ops, result: undefined }
    })
  }

  async function reload() {
    try {
      set({ data: await adapter.load(), ready: true, error: '' })
    } catch (error) {
      set({ ready: true, error: `Browser storage could not be opened. ${error instanceof Error ? error.message : ''}`.trim() })
    }
  }

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    reload, create, update, remove, convertIdea, importData, setApp, recordInFinance,
  }
}

export type Store = ReturnType<typeof createStore>
