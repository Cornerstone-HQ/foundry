import type { AppCollections } from '../apps/types'

export const STAGES = [
  ['idea', 'Idea'], ['research', 'Research'], ['validation', 'Validation'], ['development', 'Development'],
  ['beta', 'Beta'], ['launch', 'Launch'], ['growth', 'Growth'], ['established', 'Established'],
  ['exit_readiness', 'Exit readiness'], ['exited', 'Exited or archived'],
] as const

export const TASK_STATUSES = [['todo', 'To do'], ['in_progress', 'In progress'], ['blocked', 'Blocked'], ['done', 'Done']] as const
export const PRIORITIES = [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['urgent', 'Urgent']] as const
export const PROJECT_STATUSES = [['planned', 'Planned'], ['active', 'Active'], ['paused', 'Paused'], ['complete', 'Complete']] as const
export const GOAL_PERIODS = [['strategic', 'Strategic objective'], ['quarterly', 'Quarterly goal'], ['annual', 'Annual goal']] as const
export const GOAL_STATUSES = [['open', 'Open'], ['on_track', 'On track'], ['at_risk', 'At risk'], ['achieved', 'Achieved'], ['dropped', 'Dropped']] as const
export const PRODUCT_TYPES = [
  ['feature', 'Roadmap feature'], ['backlog', 'Backlog item'], ['request', 'Feature request'], ['bug', 'Bug or issue'],
  ['release', 'Release'], ['feedback', 'User feedback'], ['experiment', 'Validation experiment'], ['product', 'Product'],
] as const
export const HORIZONS = [['now', 'Now'], ['next', 'Next'], ['later', 'Later']] as const
export const PRODUCT_STATUSES = [['open', 'Open'], ['in_progress', 'In progress'], ['done', 'Done'], ['declined', 'Declined']] as const
export const DOC_KINDS = [
  ['note', 'Note'], ['meeting', 'Meeting notes'], ['research', 'Research'], ['interview', 'Customer interview'],
  ['persona', 'Customer persona'], ['finding', 'Validation finding'], ['playbook', 'Playbook'], ['policy', 'Policy'],
  ['template', 'Template'], ['resource', 'Resource'],
] as const
export const DIFFICULTIES = [['unknown', 'Not assessed'], ['low', 'Low'], ['moderate', 'Moderate'], ['high', 'High'], ['very_high', 'Very high']] as const
export const FINANCE_KINDS = [['expense', 'Expense'], ['revenue', 'Revenue']] as const
export const RECURRENCES = [['once', 'One-time'], ['monthly', 'Monthly'], ['annual', 'Annual']] as const

type Value<T extends readonly (readonly [string, string])[]> = T[number][0]

export interface Base { id: string; createdAt: string; updatedAt: string }
export interface Link { label: string; url: string }

export interface Venture extends Base {
  name: string
  category: string
  stage: Value<typeof STAGES>
  description: string
  accent: string
  logo: string
  cover: string
  blueprint: string
  departments: string[]
  overview: string
  mission: string
  vision: string
  values: string
  businessModel: string
  uvp: string
  repoUrl: string
  exitChecks: string[]
  archivedAt: string
}
export interface Task extends Base {
  ventureId: string; title: string; notes: string; status: Value<typeof TASK_STATUSES>; priority: Value<typeof PRIORITIES>
  dueDate: string; departmentId: string; projectId: string; milestoneId: string; parentId: string; tags: string[]
  /** Set on reminders created from an application record ("collection:id"). */
  appId: string; recordRef: string
}
export interface Project extends Base {
  ventureId: string; name: string; description: string; status: Value<typeof PROJECT_STATUSES>
  departmentId: string; dueDate: string; tags: string[]
}
export interface Milestone extends Base { ventureId: string; projectId: string; name: string; dueDate: string; done: boolean }
export interface Folder extends Base { ventureId: string; name: string; parentId: string }
export interface Doc extends Base {
  ventureId: string; folderId: string; departmentId: string; kind: Value<typeof DOC_KINDS>
  title: string; body: string; tags: string[]; linked: string[]
}
export interface Idea extends Base {
  name: string; description: string; targetCustomer: string; problem: string; uvp: string; monetization: string
  competition: string; difficulty: Value<typeof DIFFICULTIES>; validationNotes: string; nextSteps: string; ventureId: string
}
export interface Competitor extends Base {
  ventureId: string; name: string; website: string; pricing: string; positioning: string; strengths: string
  weaknesses: string; audience: string; differentiation: string
}
export interface Goal extends Base {
  ventureId: string; title: string; period: Value<typeof GOAL_PERIODS>; status: Value<typeof GOAL_STATUSES>
  dueDate: string; detail: string; priority: boolean
}
export interface Kpi extends Base { ventureId: string; name: string; current: string; target: string; unit: string }
export interface Decision extends Base { ventureId: string; title: string; date: string; context: string; decision: string }
export interface ProductItem extends Base {
  ventureId: string; title: string; type: Value<typeof PRODUCT_TYPES>; status: Value<typeof PRODUCT_STATUSES>
  horizon: Value<typeof HORIZONS>; date: string; detail: string; url: string
}
export interface FinanceEntry extends Base {
  ventureId: string; description: string; kind: Value<typeof FINANCE_KINDS>; recurrence: Value<typeof RECURRENCES>
  amount: number; date: string; category: string
}
export interface Activity extends Base { ventureId: string; action: string; summary: string }

export interface Collections extends AppCollections {
  ventures: Venture; tasks: Task; projects: Project; milestones: Milestone; folders: Folder; docs: Doc
  ideas: Idea; competitors: Competitor; goals: Goal; kpis: Kpi; decisions: Decision; product: ProductItem
  finance: FinanceEntry; activity: Activity
}
export type CollectionName = keyof Collections
export type Snapshot = { [K in CollectionName]: Collections[K][] }
