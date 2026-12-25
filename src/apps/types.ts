import type { Base } from '../data/types'

export const ASSET_CATEGORIES = [
  ['photography', 'Photography'], ['illustration', 'Illustrations'], ['design', 'Graphic designs'], ['video', 'Video footage'],
  ['audio', 'Audio and music'], ['font', 'Typography and fonts'], ['writing', 'Written content'], ['code', 'Software and code'],
  ['mark', 'Logos and trademarks'], ['digital', 'Digital products'], ['other', 'Other intellectual property'],
] as const
export const CLASSIFICATIONS = [
  ['unknown', 'Unknown or unverified'], ['original', 'Original company-owned'], ['commissioned', 'Commissioned'],
  ['licensed', 'Licensed third-party'], ['public_domain', 'Public domain'], ['open', 'Open-source or Creative Commons'], ['ai', 'AI-generated'],
] as const
export const DOC_STATUSES = [
  ['not_reviewed', 'Not reviewed'], ['required', 'Documentation required'], ['incomplete', 'Documentation incomplete'],
  ['pending', 'Pending human review'], ['recorded', 'Documentation recorded'], ['verify', 'Further verification required'],
  ['expired', 'Expired'], ['restricted', 'Restricted'],
] as const
export const ANSWERS = [['unknown', 'Not recorded'], ['yes', 'Yes, per the agreement'], ['conditional', 'With conditions'], ['no', 'No']] as const
export const PERMISSION_TYPES = [
  ['model', 'Model release'], ['talent', 'Talent release'], ['location', 'Location release'], ['contributor', 'Contributor agreement'],
  ['photography', 'Photography permission'], ['media', 'Media usage permission'], ['other', 'Other creative permission'],
] as const
export const TARGET_TYPES = [['project', 'Project'], ['product', 'Product'], ['campaign', 'Campaign']] as const

export const PRICING_MODELS = [['fixed', 'Fixed fee'], ['hourly', 'Hourly'], ['retainer', 'Retainer'], ['milestone', 'Milestone-based'], ['custom', 'Custom']] as const
export const ESTIMATE_STATUSES = [
  ['draft', 'Draft'], ['prepared', 'Prepared'], ['sent', 'Sent'], ['accepted', 'Accepted'], ['declined', 'Declined'],
  ['revised', 'Revised'], ['expired', 'Expired'],
] as const
export const LINE_KINDS = [['service', 'Service or fee'], ['expense', 'Expense']] as const
export const ENGAGEMENT_STATUSES = [['planned', 'Planned'], ['active', 'Active'], ['paused', 'Paused'], ['complete', 'Complete'], ['cancelled', 'Cancelled']] as const
export const APPROVALS = [['pending', 'Pending'], ['approved', 'Approved'], ['declined', 'Declined']] as const
export const COST_CATEGORIES = [['subcontractor', 'Subcontractor'], ['materials', 'Materials'], ['travel', 'Travel'], ['software', 'Software'], ['other', 'Other direct cost']] as const

type Value<T extends readonly (readonly [string, string])[]> = T[number][0]
interface Scoped extends Base { ventureId: string }

export interface Installation extends Scoped { appId: string; enabled: boolean; installedAt: string; preferences: Record<string, string> }
export interface Client extends Scoped { name: string; status: string; notes: string }
export interface Campaign extends Scoped { name: string; description: string; date: string }

export interface Asset extends Scoped {
  name: string; category: Value<typeof ASSET_CATEGORIES>; description: string; thumbnail: string; creator: string; sourceUrl: string
  acquired: string; classification: Value<typeof CLASSIFICATIONS>; docStatus: Value<typeof DOC_STATUSES>; reference: string
  projectIds: string[]; productIds: string[]; campaignIds: string[]; docIds: string[]; notes: string
}
export interface License extends Scoped {
  title: string; licensor: string; licensee: string; assetIds: string[]; licenseType: string; effective: string; expires: string
  renewal: string; permittedUses: string; restrictions: string; territory: string; exclusivity: string; attribution: string
  modification: Value<typeof ANSWERS>; commercial: Value<typeof ANSWERS>; transfer: string; cost: number; financeId: string
  reference: string; docIds: string[]; reviewStatus: Value<typeof DOC_STATUSES>
}
export interface Permission extends Scoped {
  title: string; type: Value<typeof PERMISSION_TYPES>; party: string; status: Value<typeof DOC_STATUSES>; signed: string
  expires: string; reference: string; assetIds: string[]; projectIds: string[]; docIds: string[]; notes: string
}
export interface Clearance extends Scoped { name: string; targetType: Value<typeof TARGET_TYPES>; targetId: string; reviewBy: string; notes: string }
export interface ClearanceItem extends Scoped { clearanceId: string; name: string; assetId: string; status: Value<typeof DOC_STATUSES>; notes: string }

export interface Service extends Scoped {
  name: string; description: string; pricingModel: Value<typeof PRICING_MODELS>; basePrice: number; hours: number; hourlyCost: number
  expenseEstimate: number; deliverables: string; revisions: string; turnaround: string; additionalCharges: string; notes: string
}
export interface Estimate extends Scoped {
  name: string; clientId: string; projectId: string; status: Value<typeof ESTIMATE_STATUSES>; contingency: number; discount: number
  validUntil: string; notes: string
}
export interface EstimateLine extends Scoped {
  estimateId: string; serviceId: string; kind: Value<typeof LINE_KINDS>; description: string; quantity: number; rate: number; hours: number
}
export interface Engagement extends Scoped {
  name: string; clientId: string; projectId: string; estimateId: string; status: Value<typeof ENGAGEMENT_STATUSES>; agreedFee: number
  scope: string; deliverables: string; revisions: string; estimatedHours: number; hourlyCost: number; estimatedCosts: number
  docIds: string[]; notes: string
}
export interface ChangeOrder extends Scoped {
  engagementId: string; description: string; reason: string; deliverables: string; hours: number; expenses: number; fee: number
  status: Value<typeof APPROVALS>; requested: string; approved: string; notes: string
}
export interface TimeEntry extends Scoped {
  engagementId: string; taskId: string; description: string; date: string; hours: number; billable: boolean; hourlyCost: number
}
export interface Cost extends Scoped {
  engagementId: string; description: string; category: Value<typeof COST_CATEGORIES>; date: string; amount: number; financeId: string
}
export interface Payment extends Scoped {
  engagementId: string; description: string; amount: number; dueDate: string; invoicedDate: string; receivedDate: string; financeId: string
}

export interface AppCollections {
  installations: Installation; clients: Client; campaigns: Campaign
  assets: Asset; licenses: License; permissions: Permission; clearances: Clearance; clearanceItems: ClearanceItem
  services: Service; estimates: Estimate; estimateLines: EstimateLine; engagements: Engagement; changeOrders: ChangeOrder
  timeEntries: TimeEntry; costs: Cost; payments: Payment
}
