import type { Field, Values } from '../components/fields'
import { today } from '../components/format'
import type { Snapshot } from '../data/types'
import { preference } from './registry'
import {
  ANSWERS, APPROVALS, ASSET_CATEGORIES, CLASSIFICATIONS, COST_CATEGORIES, DOC_STATUSES, ENGAGEMENT_STATUSES, ESTIMATE_STATUSES,
  LINE_KINDS, PERMISSION_TYPES, PRICING_MODELS, TARGET_TYPES, type AppCollections,
} from './types'

type Name = Exclude<keyof AppCollections, 'installations'>
type Options = readonly (readonly [string, string])[]

export const TARGETS = { project: 'projects', product: 'product', campaign: 'campaigns' } as const

export function targetOptions(data: Snapshot, ventureId: string, type: string): [string, string][] {
  const list: [string, string][] =
    type === 'campaign' ? data.campaigns.filter((c) => c.ventureId === ventureId).map((c) => [c.id, c.name])
    : type === 'product' ? data.product.filter((p) => p.ventureId === ventureId && p.type === 'product').map((p) => [p.id, p.title])
    : data.projects.filter((p) => p.ventureId === ventureId).map((p) => [p.id, p.name])
  return list
}

/** Values that depend on an earlier choice. */
export function deriveValues(collection: string, key: string, next: Values, data: Snapshot): Values {
  if (collection === 'estimateLines' && key === 'serviceId') {
    const service = data.services.find((s) => s.id === next.serviceId)
    if (service) return { ...next, description: service.name, rate: service.basePrice, hours: service.hours }
  }
  if (collection === 'timeEntries' && key === 'engagementId') {
    const engagement = data.engagements.find((e) => e.id === next.engagementId)
    if (engagement) return { ...next, hourlyCost: engagement.hourlyCost }
  }
  if (collection === 'changeOrders' && key === 'status' && next.status === 'approved' && !next.approved) return { ...next, approved: today() }
  if (collection === 'clearances' && key === 'targetType') return { ...next, targetId: '' }
  if (collection === 'clearanceItems' && key === 'assetId' && !next.name) {
    const asset = data.assets.find((a) => a.id === next.assetId)
    if (asset) return { ...next, name: asset.name, status: asset.docStatus }
  }
  return next
}

export function appInitialValues(collection: string, ventureId: string, data: Snapshot): Values {
  const rate = Number(preference(data, ventureId, 'commission', 'hourlyCost')) || 0
  if (collection === 'services' || collection === 'engagements') return { hourlyCost: rate }
  if (collection === 'timeEntries') return { date: today(), hourlyCost: rate }
  if (collection === 'costs') return { date: today() }
  if (collection === 'changeOrders') return { requested: today() }
  return {}
}

export function appFields(collection: Name, values: Values, data: Snapshot): Field[] {
  const ventureId = String(values.ventureId ?? '')
  const id = String(values.id ?? '')
  const own = <T extends { ventureId: string }>(list: T[]) => list.filter((r) => r.ventureId === ventureId)
  const none: [string, string] = ['', 'None']
  const text = (key: string, label: string, extra: Partial<Field> = {}): Field => ({ key, label, ...extra })
  const half = (key: string, label: string, extra: Partial<Field> = {}): Field => ({ key, label, half: true, ...extra })
  const area = (key: string, label: string, rows = 2): Field => ({ key, label, type: 'textarea', rows })
  const date = (key: string, label: string): Field => half(key, label, { type: 'date' })
  const number = (key: string, label: string, required = false): Field => half(key, label, { type: 'number', required })
  const select = (key: string, label: string, options: Options): Field => half(key, label, { type: 'select', options })
  const many = (key: string, label: string, options: Options): Field => ({ key, label, type: 'multicheck', options })
  const name = (label = 'Name'): Field => ({ key: 'name', label, required: true })
  const title = (key: string, label: string): Field => ({ key, label, required: true })

  const projects = own(data.projects).map((p) => [p.id, p.name] as const)
  const assets = own(data.assets).map((a) => [a.id, a.name] as const)
  const docs = many('docIds', 'Supporting documents (from the knowledge base)', own(data.docs).filter((d) => d.kind !== 'template').map((d) => [d.id, d.title] as const))
  const clients = select('clientId', 'Client', [none, ...own(data.clients).map((c) => [c.id, c.name] as const)])
  const engagement: Field = { ...select('engagementId', 'Engagement', [['', 'Choose an engagement'], ...own(data.engagements).map((e) => [e.id, e.name] as const)]), required: true }
  const finance = (kind: 'expense' | 'revenue'): Field => {
    const used = new Set([...data.licenses, ...data.costs, ...data.payments].filter((r) => r.id !== id).map((r) => r.financeId))
    return {
      key: 'financeId', label: 'Linked finance entry', type: 'select',
      hint: 'When linked, the amount comes from Finance, so it is counted once',
      options: [none, ...own(data.finance).filter((f) => f.kind === kind && f.recurrence === 'once' && !used.has(f.id)).map((f) => [f.id, `${f.description} · $${f.amount}`] as const)],
    }
  }

  switch (collection) {
    case 'clients':
      return [name('Client name'), select('status', 'Relationship', [['lead', 'Lead'], ['active', 'Active'], ['past', 'Past']]), { key: 'notes', label: 'Notes', type: 'textarea', rows: 3, hint: 'Avoid personal or confidential details' }]
    case 'campaigns':
      return [name('Campaign name'), date('date', 'Date'), area('description', 'Description', 3)]
    case 'assets':
      return [
        name('Asset name'), select('category', 'Category', ASSET_CATEGORIES), select('classification', 'Ownership or licensing', CLASSIFICATIONS),
        select('docStatus', 'Documentation status', DOC_STATUSES), date('acquired', 'Acquired'), area('description', 'Description'),
        half('creator', 'Creator or rights holder'), half('sourceUrl', 'Source link', { type: 'url' }), half('thumbnail', 'Preview image', { type: 'image' }),
        half('reference', 'Document reference', { hint: 'Where the paperwork is kept' }),
        many('projectIds', 'Projects', projects), many('productIds', 'Products', targetOptions(data, ventureId, 'product')),
        many('campaignIds', 'Campaigns', targetOptions(data, ventureId, 'campaign')), docs, area('notes', 'Notes'),
      ]
    case 'licenses':
      return [
        title('title', 'Agreement title'), half('licensor', 'Licensor or rights holder'), half('licensee', 'Licensee'), half('licenseType', 'License type'),
        select('reviewStatus', 'Review status', DOC_STATUSES), date('effective', 'Effective'), date('expires', 'Expires'), date('renewal', 'Renewal date'),
        half('territory', 'Geographic scope'), area('permittedUses', 'Permitted uses'), area('restrictions', 'Restrictions'),
        select('modification', 'Modification permitted', ANSWERS), select('commercial', 'Commercial use permitted', ANSWERS),
        half('exclusivity', 'Exclusivity'), half('transfer', 'Sublicensing or transfer'), text('attribution', 'Attribution required'),
        number('cost', 'Cost (USD)'), finance('expense'), text('reference', 'Supporting clause or document reference'),
        many('assetIds', 'Assets covered', assets), docs,
      ]
    case 'permissions':
      return [
        title('title', 'Title'), select('type', 'Type', PERMISSION_TYPES), select('status', 'Documentation status', DOC_STATUSES),
        half('party', 'Granted by (name or code)'), half('reference', 'Where the signed copy is kept'), date('signed', 'Signed'), date('expires', 'Expires'),
        many('assetIds', 'Assets', assets), many('projectIds', 'Projects', projects), docs,
        { key: 'notes', label: 'Notes', type: 'textarea', rows: 2, hint: 'Do not record personal details or paste signed agreements' },
      ]
    case 'clearances':
      return [
        name('Checklist name'), select('targetType', 'For a', TARGET_TYPES),
        select('targetId', 'Which one', [none, ...targetOptions(data, ventureId, String(values.targetType ?? 'project'))]),
        date('reviewBy', 'Review by'), area('notes', 'Notes'),
      ]
    case 'clearanceItems':
      return [select('assetId', 'Asset', [none, ...assets]), select('status', 'Status', DOC_STATUSES), name('What needs documenting'), area('notes', 'Notes')]
    case 'services':
      return [
        name('Service name'), area('description', 'Description'), select('pricingModel', 'Pricing model', PRICING_MODELS), number('basePrice', 'Base price (USD)'),
        number('hours', 'Estimated hours'), number('hourlyCost', 'Internal labor cost per hour'), number('expenseEstimate', 'Direct expense estimate'),
        half('turnaround', 'Typical turnaround'), area('deliverables', 'Standard deliverables'), half('revisions', 'Included revisions'),
        half('additionalCharges', 'Additional charges'), area('notes', 'Notes'),
      ]
    case 'estimates':
      return [
        name('Estimate name'), clients, select('projectId', 'Project', [none, ...projects]), select('status', 'Status', ESTIMATE_STATUSES),
        date('validUntil', 'Valid until'), number('contingency', 'Contingency (%)'), number('discount', 'Discount (USD)'), area('notes', 'Notes'),
      ]
    case 'estimateLines':
      return [
        select('kind', 'Line type', LINE_KINDS), select('serviceId', 'From service', [none, ...own(data.services).map((s) => [s.id, s.name] as const)]),
        title('description', 'Description'), number('quantity', 'Quantity', true), number('rate', 'Rate (USD)'), number('hours', 'Total estimated hours'),
      ]
    case 'engagements':
      return [
        name('Engagement name'), clients, select('projectId', 'Project', [none, ...projects]), select('status', 'Status', ENGAGEMENT_STATUSES),
        number('agreedFee', 'Original agreed fee (USD)'), number('estimatedHours', 'Estimated hours'), number('hourlyCost', 'Internal cost per hour'),
        number('estimatedCosts', 'Estimated direct costs'), half('revisions', 'Included revisions'), area('scope', 'Original scope of work', 4),
        area('deliverables', 'Deliverables', 3), docs, area('notes', 'Notes'),
      ]
    case 'changeOrders':
      return [
        engagement, select('status', 'Approval', APPROVALS), title('description', 'Additional work requested'), area('reason', 'Reason for change'),
        area('deliverables', 'Additional deliverables'), number('hours', 'Additional hours'), number('expenses', 'Additional direct expenses'),
        number('fee', 'Proposed additional fee'), date('requested', 'Requested'), date('approved', 'Approved on'), area('notes', 'Supporting notes'),
      ]
    case 'timeEntries':
      return [
        engagement, date('date', 'Date'), title('description', 'Task or service performed'), number('hours', 'Hours', true), number('hourlyCost', 'Internal cost per hour'),
        select('taskId', 'Foundry task', [none, ...own(data.tasks).map((t) => [t.id, t.title] as const)]), { key: 'billable', label: 'Billable', type: 'checkbox' },
      ]
    case 'costs':
      return [
        engagement, date('date', 'Date'), title('description', 'Description'), select('category', 'Category', COST_CATEGORIES),
        ...(values.financeId ? [] : [number('amount', 'Amount (USD)', true)]), finance('expense'),
      ]
    case 'payments':
      return [
        engagement, title('description', 'Payment or invoice'), ...(values.financeId ? [] : [number('amount', 'Amount (USD)', true)]),
        date('dueDate', 'Due date'), date('invoicedDate', 'Invoiced on'), date('receivedDate', 'Received on'), finance('revenue'),
      ]
  }
}
