import {
  ANSWERS, APPROVALS, ASSET_CATEGORIES, CLASSIFICATIONS, COST_CATEGORIES, DOC_STATUSES, ENGAGEMENT_STATUSES, ESTIMATE_STATUSES,
  LINE_KINDS, PERMISSION_TYPES, PRICING_MODELS, TARGET_TYPES, type AppCollections,
} from './types'

type Fields<K extends keyof AppCollections> = Omit<AppCollections[K], 'id' | 'createdAt' | 'updatedAt'>

export const APP_DEFAULTS: { [K in keyof AppCollections]: Fields<K> } = {
  installations: { ventureId: '', appId: '', enabled: false, installedAt: '', preferences: {} },
  clients: { ventureId: '', name: '', status: 'active', notes: '' },
  campaigns: { ventureId: '', name: '', description: '', date: '' },
  assets: {
    ventureId: '', name: '', category: 'other', description: '', thumbnail: '', creator: '', sourceUrl: '', acquired: '',
    classification: 'unknown', docStatus: 'not_reviewed', reference: '', projectIds: [], productIds: [], campaignIds: [], docIds: [], notes: '',
  },
  licenses: {
    ventureId: '', title: '', licensor: '', licensee: '', assetIds: [], licenseType: '', effective: '', expires: '', renewal: '',
    permittedUses: '', restrictions: '', territory: '', exclusivity: '', attribution: '', modification: 'unknown', commercial: 'unknown',
    transfer: '', cost: 0, financeId: '', reference: '', docIds: [], reviewStatus: 'not_reviewed',
  },
  permissions: {
    ventureId: '', title: '', type: 'other', party: '', status: 'not_reviewed', signed: '', expires: '', reference: '', assetIds: [],
    projectIds: [], docIds: [], notes: '',
  },
  clearances: { ventureId: '', name: '', targetType: 'project', targetId: '', reviewBy: '', notes: '' },
  clearanceItems: { ventureId: '', clearanceId: '', name: '', assetId: '', status: 'not_reviewed', notes: '' },
  services: {
    ventureId: '', name: '', description: '', pricingModel: 'fixed', basePrice: 0, hours: 0, hourlyCost: 0, expenseEstimate: 0,
    deliverables: '', revisions: '', turnaround: '', additionalCharges: '', notes: '',
  },
  estimates: { ventureId: '', name: '', clientId: '', projectId: '', status: 'draft', contingency: 0, discount: 0, validUntil: '', notes: '' },
  estimateLines: { ventureId: '', estimateId: '', serviceId: '', kind: 'service', description: '', quantity: 1, rate: 0, hours: 0 },
  engagements: {
    ventureId: '', name: '', clientId: '', projectId: '', estimateId: '', status: 'active', agreedFee: 0, scope: '', deliverables: '',
    revisions: '', estimatedHours: 0, hourlyCost: 0, estimatedCosts: 0, docIds: [], notes: '',
  },
  changeOrders: {
    ventureId: '', engagementId: '', description: '', reason: '', deliverables: '', hours: 0, expenses: 0, fee: 0, status: 'pending',
    requested: '', approved: '', notes: '',
  },
  timeEntries: { ventureId: '', engagementId: '', taskId: '', description: '', date: '', hours: 0, billable: true, hourlyCost: 0 },
  costs: { ventureId: '', engagementId: '', description: '', category: 'other', date: '', amount: 0, financeId: '' },
  payments: { ventureId: '', engagementId: '', description: '', amount: 0, dueDate: '', invoicedDate: '', receivedDate: '', financeId: '' },
}

const keys = (list: readonly (readonly [string, string])[]) => list.map(([key]) => key)

export const APP_ENUMS: Partial<Record<keyof AppCollections, Record<string, string[]>>> = {
  assets: { category: keys(ASSET_CATEGORIES), classification: keys(CLASSIFICATIONS), docStatus: keys(DOC_STATUSES) },
  licenses: { modification: keys(ANSWERS), commercial: keys(ANSWERS), reviewStatus: keys(DOC_STATUSES) },
  permissions: { type: keys(PERMISSION_TYPES), status: keys(DOC_STATUSES) },
  clearances: { targetType: keys(TARGET_TYPES) },
  clearanceItems: { status: keys(DOC_STATUSES) },
  services: { pricingModel: keys(PRICING_MODELS) },
  estimates: { status: keys(ESTIMATE_STATUSES) },
  estimateLines: { kind: keys(LINE_KINDS) },
  engagements: { status: keys(ENGAGEMENT_STATUSES) },
  changeOrders: { status: keys(APPROVALS) },
  costs: { category: keys(COST_CATEGORIES) },
}
