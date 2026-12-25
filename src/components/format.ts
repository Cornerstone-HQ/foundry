import { isEnabled } from '../apps/registry'
import type { Snapshot, Venture } from '../data/types'

export const labelOf = (list: readonly (readonly [string, string])[], key: string) => list.find(([k]) => k === key)?.[1] ?? key

/** Dates are stored as local calendar days (YYYY-MM-DD), so they never shift with time zones. */
export const toDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const today = () => toDay(new Date())

export function formatDay(day: string) {
  const [y, m, d] = day.split('-').map(Number)
  if (!y || !m || !d) return ''
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

export const money = (amount: number) => amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

export const activeVentures = (data: Snapshot): Venture[] =>
  data.ventures.filter((v) => !v.archivedAt).sort((a, b) => a.name.localeCompare(b.name))

/** True for portfolio-level records and records of ventures that are not archived. */
export const isLive = (data: Snapshot) => {
  const archived = new Set(data.ventures.filter((v) => v.archivedAt).map((v) => v.id))
  return (record: { ventureId: string }) => !archived.has(record.ventureId)
}

export const ventureName = (data: Snapshot, id: string) => data.ventures.find((v) => v.id === id)?.name ?? 'Portfolio'

export function financeSummary(entries: Snapshot['finance']) {
  const sum = { revenue: 0, expense: 0, monthlyRevenue: 0, monthlyExpense: 0 }
  for (const e of entries) {
    if (e.recurrence === 'once') sum[e.kind] += e.amount
    else sum[e.kind === 'revenue' ? 'monthlyRevenue' : 'monthlyExpense'] += e.recurrence === 'annual' ? e.amount / 12 : e.amount
  }
  return { ...sum, net: sum.revenue - sum.expense }
}

export interface Deadline { id: string; collection: 'tasks' | 'projects' | 'milestones' | 'goals' | 'licenses' | 'permissions' | 'clearances' | 'payments'; day: string; title: string; ventureId: string }

export function deadlines(data: Snapshot, ventureId?: string): Deadline[] {
  const live = isLive(data)
  const pick = <T extends { id: string; ventureId: string; dueDate: string }>(
    list: T[], collection: Deadline['collection'], open: (r: T) => boolean, title: (r: T) => string,
  ) =>
    list
      .filter((r) => r.dueDate && open(r) && live(r) && (ventureId === undefined || r.ventureId === ventureId))
      .map((r) => ({ id: r.id, collection, day: r.dueDate, title: title(r), ventureId: r.ventureId }))
  // Dates held on application records, shown only while that application is enabled.
  const app = <T extends { id: string; ventureId: string }>(appId: string, list: T[], collection: Deadline['collection'], day: (r: T) => string, title: (r: T) => string) =>
    list
      .filter((r) => day(r) && live(r) && (ventureId === undefined || r.ventureId === ventureId) && isEnabled(data, r.ventureId, appId))
      .map((r) => ({ id: r.id, collection, day: day(r), title: title(r), ventureId: r.ventureId }))
  return [
    ...app('clearance', data.licenses, 'licenses', (l) => l.expires, (l) => `License expires: ${l.title}`),
    ...app('clearance', data.licenses, 'licenses', (l) => l.renewal, (l) => `License renewal: ${l.title}`),
    ...app('clearance', data.permissions, 'permissions', (p) => p.expires, (p) => `Permission expires: ${p.title}`),
    ...app('clearance', data.clearances, 'clearances', (c) => c.reviewBy, (c) => `Clearance review: ${c.name}`),
    ...app('commission', data.payments.filter((p) => !p.receivedDate), 'payments', (p) => p.dueDate, (p) => `Payment due: ${p.description}`),
    ...pick(data.tasks, 'tasks', (t) => t.status !== 'done', (t) => t.title),
    ...pick(data.projects, 'projects', (p) => p.status !== 'complete', (p) => p.name),
    ...pick(data.milestones, 'milestones', (m) => !m.done, (m) => m.name),
    ...pick(data.goals, 'goals', (g) => g.status !== 'achieved' && g.status !== 'dropped', (g) => g.title),
  ].sort((a, b) => a.day.localeCompare(b.day))
}
