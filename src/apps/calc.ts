import type { Snapshot } from '../data/types'
import type { Engagement, Estimate } from './types'

export const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
const sum = <T>(list: T[], pick: (item: T) => number) => round(list.reduce((total, item) => total + pick(item), 0))
const ratio = (a: number, b: number) => (b > 0 ? a / b : null)

export function estimateTotals(data: Snapshot, estimate: Estimate) {
  const lines = data.estimateLines.filter((l) => l.estimateId === estimate.id)
  const services = sum(lines.filter((l) => l.kind === 'service'), (l) => l.quantity * l.rate)
  const expenses = sum(lines.filter((l) => l.kind === 'expense'), (l) => l.quantity * l.rate)
  const contingency = round((services + expenses) * (estimate.contingency / 100))
  return {
    lines, services, expenses, contingency,
    hours: sum(lines, (l) => l.hours),
    total: round(Math.max(0, services + expenses + contingency - estimate.discount)),
  }
}

/** A linked finance entry is the single source of the amount; otherwise the record's own figure is used. */
export const costAmount = (data: Snapshot, cost: { amount: number; financeId: string }) =>
  (cost.financeId ? data.finance.find((f) => f.id === cost.financeId)?.amount : undefined) ?? cost.amount

export function engagementEconomics(data: Snapshot, engagement: Engagement) {
  const own = <T extends { engagementId: string }>(list: T[]) => list.filter((r) => r.engagementId === engagement.id)
  const changes = own(data.changeOrders)
  const approved = changes.filter((c) => c.status === 'approved')
  const time = own(data.timeEntries)
  const costs = own(data.costs)
  const payments = own(data.payments)

  const changeFees = sum(approved, (c) => c.fee)
  const agreed = round(engagement.agreedFee + changeFees)
  const projectedHours = sum(approved, (c) => c.hours) + engagement.estimatedHours
  const projectedDirect = round(engagement.estimatedCosts + sum(approved, (c) => c.expenses))
  const projectedLabor = round(projectedHours * engagement.hourlyCost)
  const projected = round(agreed - projectedDirect - projectedLabor)

  const actualHours = sum(time, (t) => t.hours)
  const actualDirect = sum(costs, (c) => costAmount(data, c))
  const actualLabor = sum(time, (t) => t.hours * t.hourlyCost)
  const toDate = round(agreed - actualDirect - actualLabor)

  const received = sum(payments.filter((p) => p.receivedDate), (p) => costAmount(data, p))
  return {
    original: engagement.agreedFee, changeFees, agreed,
    pendingFees: sum(changes.filter((c) => c.status === 'pending'), (c) => c.fee),
    scopeChanges: approved.length,
    projectedHours, projectedDirect, projectedLabor, projected,
    projectedMargin: ratio(projected, agreed),
    projectedHourly: ratio(agreed - projectedDirect, projectedHours),
    actualHours, actualDirect, actualLabor, toDate,
    toDateMargin: ratio(toDate, agreed),
    actualHourly: ratio(agreed - actualDirect, actualHours),
    received,
    invoiced: sum(payments.filter((p) => p.invoicedDate), (p) => p.amount),
    outstanding: sum(payments.filter((p) => p.invoicedDate && !p.receivedDate), (p) => p.amount),
    hasActuals: time.length > 0 || costs.length > 0,
  }
}

export type Economics = ReturnType<typeof engagementEconomics>

export function clientSummary(data: Snapshot, ventureId: string) {
  const engagements = data.engagements.filter((e) => e.ventureId === ventureId && e.status !== 'cancelled')
  const groups = [...data.clients.filter((c) => c.ventureId === ventureId).map((c) => [c.id, c.name]), ['', 'No client recorded']]
  return groups.flatMap(([id, name]) => {
    const own = engagements.filter((e) => e.clientId === id).map((e) => engagementEconomics(data, e))
    if (!own.length) return []
    const total = (key: 'agreed' | 'received' | 'actualDirect' | 'actualHours' | 'toDate' | 'scopeChanges') => sum(own, (e) => e[key])
    return [{
      id, name, count: own.length, agreed: total('agreed'), received: total('received'), direct: total('actualDirect'),
      hours: total('actualHours'), contribution: total('toDate'), average: round(total('agreed') / own.length), changes: total('scopeChanges'),
    }]
  })
}

/** Reasons an asset's records look incomplete. An empty list means nothing is flagged, not that use is cleared. */
export function assetGaps(data: Snapshot, asset: Snapshot['assets'][number], today: string) {
  const gaps: string[] = []
  const licenses = data.licenses.filter((l) => l.assetIds.includes(asset.id))
  const permissions = data.permissions.filter((p) => p.assetIds.includes(asset.id))
  if (asset.docStatus !== 'recorded') gaps.push('Documentation not marked as recorded')
  if (asset.classification === 'unknown') gaps.push('Ownership or licensing unknown')
  if (['licensed', 'commissioned', 'open'].includes(asset.classification) && !licenses.length && !permissions.length)
    gaps.push('No license or permission linked')
  if ([...licenses, ...permissions].some((r) => r.expires && r.expires < today)) gaps.push('A linked record has expired')
  return gaps
}
