import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { assetGaps, clientSummary, engagementEconomics, estimateTotals } from '../src/apps/calc'
import { isEnabled } from '../src/apps/registry'
import { createBackup, parseBackup } from '../src/data/backup'
import { indexedDbAdapter } from '../src/data/storage'
import { createStore } from '../src/data/store'

const fresh = async (name: string = crypto.randomUUID()) => {
  const store = createStore(indexedDbAdapter(name))
  await store.reload()
  return store
}

// The stores and records exactly as the first release wrote them.
const V1_STORES = ['ventures', 'tasks', 'projects', 'milestones', 'folders', 'docs', 'ideas', 'competitors', 'goals', 'kpis', 'decisions', 'product', 'finance', 'activity']
const stamp = { createdAt: '2030-01-01T00:00:00.000Z', updatedAt: '2030-01-01T00:00:00.000Z' }
const V1 = {
  ventures: { id: 'v1', ...stamp, name: 'Acme', category: 'Retail', stage: 'beta', description: 'd', accent: '#263C36', logo: '', cover: '', blueprint: 'general', departments: ['strategy'], overview: '', mission: 'm', vision: '', values: '', businessModel: '', uvp: '', repoUrl: '', exitChecks: ['ip'], archivedAt: '' },
  tasks: { id: 't1', ...stamp, ventureId: 'v1', title: 'Old task', notes: 'n', status: 'todo', priority: 'high', dueDate: '2030-02-01', departmentId: '', projectId: 'p1', milestoneId: '', parentId: '', tags: ['a'] },
  projects: { id: 'p1', ...stamp, ventureId: 'v1', name: 'Roadmap', description: '', status: 'active', departmentId: '', dueDate: '', tags: [] },
  goals: { id: 'g1', ...stamp, ventureId: 'v1', title: 'Grow', period: 'annual', status: 'open', dueDate: '', detail: '', priority: true },
}

function createV1(name: string) {
  return new Promise<void>((resolve, reject) => {
    const request = indexedDB.open(name, 1)
    request.onupgradeneeded = () => V1_STORES.forEach((s) => request.result.createObjectStore(s, { keyPath: 'id' }))
    request.onsuccess = () => {
      const tx = request.result.transaction(Object.keys(V1), 'readwrite')
      Object.entries(V1).forEach(([store, record]) => tx.objectStore(store).put(record))
      tx.oncomplete = () => { request.result.close(); resolve() }
      tx.onerror = () => reject(tx.error)
    }
    request.onerror = () => reject(request.error)
  })
}

describe('upgrading from the first release', () => {
  it('keeps every record and only adds empty stores and fields', async () => {
    await createV1('legacy')
    const { data } = (await fresh('legacy')).getState()
    expect(data.ventures).toEqual([V1.ventures])
    expect(data.projects).toEqual([V1.projects])
    expect(data.goals).toEqual([V1.goals])
    expect(data.tasks).toEqual([{ ...V1.tasks, appId: '', recordRef: '' }])
    expect(data.installations).toEqual([])
    expect(isEnabled(data, 'v1', 'clearance')).toBe(false)
  })

  it('imports a version 1 backup', () => {
    const data = parseBackup(JSON.stringify({ format: 'foundry-backup', version: 1, data: { ventures: [V1.ventures], tasks: [V1.tasks] } }))
    expect(data.ventures).toEqual([V1.ventures])
    expect(data.assets).toEqual([])
  })
})

describe('activation', () => {
  it('is per venture, keeps records and preferences when disabled, and survives backup', async () => {
    const store = await fresh()
    const a = await store.create('ventures', { name: 'A' })
    const b = await store.create('ventures', { name: 'B' })
    await store.setApp(a.id, 'clearance', true)
    const installed = store.getState().data.installations[0]
    await store.update('installations', installed.id, { preferences: { noticeDays: '30' } })
    await store.create('assets', { name: 'Photo', ventureId: a.id })
    await store.setApp(a.id, 'clearance', false)
    await store.setApp(a.id, 'clearance', true)
    const { data } = store.getState()
    expect(isEnabled(data, a.id, 'clearance')).toBe(true)
    expect(isEnabled(data, b.id, 'clearance')).toBe(false)
    expect(data.installations).toHaveLength(1)
    expect(data.installations[0]).toMatchObject({ installedAt: installed.installedAt, preferences: { noticeDays: '30' } })
    expect(data.assets).toHaveLength(1)

    const restored = await fresh()
    await restored.importData(parseBackup(createBackup(data)), 'replace')
    expect(restored.getState().data.installations[0].preferences).toEqual({ noticeDays: '30' })
    expect(restored.getState().data.assets[0].name).toBe('Photo')
  })
})

describe('commission calculations', () => {
  it('counts approved changes only and separates projected from recorded figures', async () => {
    const store = await fresh()
    const engagement = await store.create('engagements', { name: 'E', ventureId: 'v', agreedFee: 1000, estimatedHours: 10, hourlyCost: 40, estimatedCosts: 100 })
    const link = { engagementId: engagement.id, ventureId: 'v' }
    await store.create('changeOrders', { ...link, status: 'approved', fee: 500, hours: 5, expenses: 50 })
    await store.create('changeOrders', { ...link, status: 'pending', fee: 900, hours: 9 })
    await store.create('timeEntries', { ...link, hours: 4, hourlyCost: 50 })
    await store.create('costs', { ...link, amount: 75 })
    await store.create('payments', { ...link, amount: 600, invoicedDate: '2030-01-01', receivedDate: '2030-01-05' })
    await store.create('payments', { ...link, amount: 200, invoicedDate: '2030-01-02' })
    const e = engagementEconomics(store.getState().data, engagement)
    expect(e).toMatchObject({
      agreed: 1500, pendingFees: 900, scopeChanges: 1, projectedHours: 15, projectedDirect: 150, projectedLabor: 600, projected: 750,
      projectedMargin: 0.5, projectedHourly: 90, actualHours: 4, actualDirect: 75, actualLabor: 200, toDate: 1225,
      actualHourly: 356.25, received: 600, invoiced: 800, outstanding: 200,
    })
    expect(clientSummary(store.getState().data, 'v')[0]).toMatchObject({ name: 'No client recorded', agreed: 1500, received: 600 })
  })

  it('does not invent ratios for zero values', async () => {
    const store = await fresh()
    const engagement = await store.create('engagements', { name: 'Zero' })
    expect(engagementEconomics(store.getState().data, engagement)).toMatchObject({ projectedMargin: null, projectedHourly: null, actualHourly: null })
  })

  it('totals an estimate with contingency and discount, rounded to cents', async () => {
    const store = await fresh()
    const estimate = await store.create('estimates', { name: 'Q', contingency: 10, discount: 5 })
    await store.create('estimateLines', { estimateId: estimate.id, quantity: 3, rate: 33.33, hours: 6 })
    await store.create('estimateLines', { estimateId: estimate.id, kind: 'expense', quantity: 1, rate: 0.01 })
    expect(estimateTotals(store.getState().data, estimate)).toMatchObject({ services: 99.99, expenses: 0.01, contingency: 10, total: 105, hours: 6 })
  })

  it('counts a linked finance entry once and keeps the figure if the entry is deleted', async () => {
    const store = await fresh()
    const engagement = await store.create('engagements', { name: 'E', agreedFee: 100 })
    const cost = await store.create('costs', { engagementId: engagement.id, description: 'Prints', amount: 20 })
    const entry = await store.recordInFinance('costs', cost.id)
    await expect(store.recordInFinance('costs', cost.id)).rejects.toThrow('already')
    await store.update('finance', entry.id, { amount: 30 })
    expect(engagementEconomics(store.getState().data, engagement).actualDirect).toBe(30)
    expect(store.getState().data.finance).toHaveLength(1)
    await store.remove('finance', entry.id)
    expect(store.getState().data.costs[0]).toMatchObject({ financeId: '', amount: 30 })
  })
})

describe('relationships', () => {
  it('clears or cascades references on delete', async () => {
    const store = await fresh()
    const project = await store.create('projects', { name: 'P', ventureId: 'v' })
    const asset = await store.create('assets', { name: 'A', ventureId: 'v', projectIds: [project.id] })
    const license = await store.create('licenses', { title: 'L', ventureId: 'v', assetIds: [asset.id] })
    const list = await store.create('clearances', { name: 'C', ventureId: 'v', targetId: project.id })
    await store.create('clearanceItems', { clearanceId: list.id, assetId: asset.id, ventureId: 'v' })
    const engagement = await store.create('engagements', { name: 'E', ventureId: 'v', projectId: project.id })
    await store.create('costs', { engagementId: engagement.id, ventureId: 'v' })

    await store.remove('projects', project.id)
    let { data } = store.getState()
    expect([data.assets[0].projectIds, data.clearances[0].targetId, data.engagements[0].projectId]).toEqual([[], '', ''])
    await store.remove('assets', asset.id)
    await store.remove('clearances', list.id)
    await store.remove('engagements', engagement.id)
    data = store.getState().data
    expect(data.licenses.find((l) => l.id === license.id)?.assetIds).toEqual([])
    expect([data.clearanceItems.length, data.costs.length]).toEqual([0, 0])
  })

  it('unlinks application records when a project moves to another venture', async () => {
    const store = await fresh()
    const project = await store.create('projects', { name: 'P', ventureId: 'a' })
    await store.create('engagements', { name: 'E', ventureId: 'a', projectId: project.id })
    await store.update('projects', project.id, { ventureId: 'b' })
    expect(store.getState().data.engagements[0].projectId).toBe('')
  })

  it('flags gaps without ever declaring clearance', async () => {
    const store = await fresh()
    const asset = await store.create('assets', { name: 'A', classification: 'licensed', docStatus: 'recorded' })
    expect(assetGaps(store.getState().data, asset, '2030-01-01')).toEqual(['No license or permission linked'])
    await store.create('licenses', { title: 'L', assetIds: [asset.id], expires: '2029-12-31' })
    expect(assetGaps(store.getState().data, asset, '2030-01-01')).toEqual(['A linked record has expired'])
  })
})
