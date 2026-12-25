import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { financeSummary } from '../src/components/format'
import { search } from '../src/components/search'
import { createBackup, parseBackup } from '../src/data/backup'
import { backupDue } from '../src/data/reminder'
import { emptySnapshot } from '../src/data/schema'
import { indexedDbAdapter } from '../src/data/storage'
import { createStore } from '../src/data/store'

const fresh = async (name: string = crypto.randomUUID()) => {
  const store = createStore(indexedDbAdapter(name))
  await store.reload()
  return store
}

describe('store', () => {
  it('persists records across a reload, including blueprint folders and templates', async () => {
    const first = await fresh('persist')
    const venture = await first.create('ventures', { name: 'Acme', blueprint: 'software' })
    await first.create('tasks', { title: 'Ship', ventureId: venture.id })
    const second = await fresh('persist')
    const { data } = second.getState()
    expect(data.ventures[0].name).toBe('Acme')
    expect(data.tasks).toHaveLength(1)
    expect(data.folders.length).toBeGreaterThan(1)
    expect(data.docs.every((d) => d.kind === 'template')).toBe(true)
  })

  it('keeps one task record when it is updated', async () => {
    const store = await fresh()
    const task = await store.create('tasks', { title: 'Call' })
    await Promise.all([store.update('tasks', task.id, { status: 'done' }), store.update('tasks', task.id, { priority: 'high' })])
    expect(store.getState().data.tasks).toMatchObject([{ status: 'done', priority: 'high' }])
  })

  it('repairs references and removes subtasks on delete', async () => {
    const store = await fresh()
    const project = await store.create('projects', { name: 'P' })
    const parent = await store.create('tasks', { title: 'Parent', projectId: project.id })
    const child = await store.create('tasks', { title: 'Child', parentId: parent.id, projectId: project.id })
    await store.create('tasks', { title: 'Grandchild', parentId: child.id })
    await store.create('docs', { title: 'D', linked: [`projects:${project.id}`] })
    await store.remove('projects', project.id)
    expect(store.getState().data.tasks.every((t) => !t.projectId)).toBe(true)
    expect(store.getState().data.docs[0].linked).toEqual([])
    await store.remove('tasks', parent.id)
    expect(store.getState().data.tasks).toEqual([])
  })

  it('never leaves links crossing ventures after a move', async () => {
    const store = await fresh()
    const project = await store.create('projects', { name: 'P', ventureId: 'a' })
    const parent = await store.create('tasks', { title: 'Parent', ventureId: 'a', projectId: project.id })
    await store.create('tasks', { title: 'Child', ventureId: 'a', parentId: parent.id })
    await store.update('projects', project.id, { ventureId: 'b' })
    expect(store.getState().data.tasks.every((t) => !t.projectId)).toBe(true)
    await store.update('tasks', parent.id, { ventureId: 'b' })
    expect(store.getState().data.tasks.every((t) => t.ventureId === 'b')).toBe(true)
  })

  it('moves documents up when their folder is deleted', async () => {
    const store = await fresh()
    const outer = await store.create('folders', { name: 'Outer' })
    const inner = await store.create('folders', { name: 'Inner', parentId: outer.id })
    await store.create('docs', { title: 'D', folderId: inner.id })
    await store.remove('folders', inner.id)
    expect(store.getState().data.docs[0].folderId).toBe(outer.id)
  })

  it('converts an idea once, keeping its research', async () => {
    const store = await fresh()
    const idea = await store.create('ideas', { name: 'Kiosk', problem: 'Queues' })
    const venture = await store.convertIdea(idea.id, { name: 'Kiosk Co' })
    const { data } = store.getState()
    expect(data.ideas[0].ventureId).toBe(venture.id)
    expect(data.docs.some((d) => d.body.includes('Queues'))).toBe(true)
    await expect(store.convertIdea(idea.id, { name: 'Again' })).rejects.toThrow('already')
  })
})

describe('backup', () => {
  it('round-trips and replaces the workspace', async () => {
    const source = await fresh()
    await source.create('ventures', { name: 'Acme' })
    const target = await fresh()
    await target.create('ideas', { name: 'Old' })
    await target.importData(parseBackup(createBackup(source.getState().data)), 'replace')
    expect(target.getState().data.ventures.map((v) => v.name)).toEqual(['Acme'])
    expect(target.getState().data.ideas).toEqual([])
  })

  it('rejects files that are not backups and neutralizes unsafe values', () => {
    expect(() => parseBackup('nope')).toThrow('valid JSON')
    expect(() => parseBackup('{"a":1}')).toThrow('not a Foundry backup')
    expect(() => parseBackup('{"format":"foundry-backup","version":99,"data":{}}')).toThrow('newer')
    const parsed = parseBackup(JSON.stringify({
      format: 'foundry-backup', version: 1,
      data: { ventures: [{ id: 'v', name: 'X', stage: 'bogus', logo: 'javascript:alert(1)', departments: 'all', accent: 'red' }] },
    }))
    expect(parsed.ventures[0]).toMatchObject({ stage: 'idea', logo: '', departments: [], accent: '#263C36' })
  })
})

describe('backup reminder', () => {
  const now = new Date('2030-01-20T12:00:00Z')
  const prefs = { lastExport: '2030-01-01T00:00:00.000Z', snoozedUntil: '', everyDays: 7 }
  const changed = '2030-01-02T00:00:00.000Z'

  it('is due only for unsaved changes after the interval', () => {
    expect(backupDue(prefs, changed, now)).toBe(true)
    expect(backupDue({ ...prefs, everyDays: 30 }, changed, now)).toBe(false)
    expect(backupDue({ ...prefs, everyDays: 0 }, changed, now)).toBe(false)
    expect(backupDue(prefs, '2029-12-01T00:00:00.000Z', now)).toBe(false)
    expect(backupDue({ ...prefs, lastExport: '' }, changed, now)).toBe(true)
    expect(backupDue({ ...prefs, lastExport: '' }, '', now)).toBe(false)
    expect(backupDue({ ...prefs, snoozedUntil: '2030-01-21T00:00:00.000Z' }, changed, now)).toBe(false)
  })
})

describe('calculations', () => {
  it('separates one-time totals from monthly rates', () => {
    const data = emptySnapshot()
    const base = { id: '', createdAt: '', updatedAt: '', ventureId: '', description: '', date: '', category: '' }
    data.finance = [
      { ...base, kind: 'revenue', recurrence: 'once', amount: 100 },
      { ...base, kind: 'expense', recurrence: 'once', amount: 30 },
      { ...base, kind: 'expense', recurrence: 'annual', amount: 120 },
      { ...base, kind: 'revenue', recurrence: 'monthly', amount: 5 },
    ]
    expect(financeSummary(data.finance)).toMatchObject({ net: 70, monthlyExpense: 10, monthlyRevenue: 5 })
  })

  it('searches across record types', async () => {
    const store = await fresh()
    await store.create('competitors', { name: 'Rival', pricing: 'freemium' })
    expect(search(store.getState().data, 'freemium')[0].title).toBe('Rival')
  })
})
