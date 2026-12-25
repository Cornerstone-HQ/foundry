import {
  DIFFICULTIES, DOC_KINDS, FINANCE_KINDS, GOAL_PERIODS, GOAL_STATUSES, HORIZONS, PRIORITIES, PRODUCT_STATUSES,
  PRODUCT_TYPES, PROJECT_STATUSES, RECURRENCES, STAGES, TASK_STATUSES,
  type CollectionName, type Collections, type Snapshot,
} from './types'
import { APP_DEFAULTS, APP_ENUMS } from '../apps/schema'

type Fields<K extends CollectionName> = Omit<Collections[K], 'id' | 'createdAt' | 'updatedAt'>

export const DEFAULTS: { [K in CollectionName]: Fields<K> } = {
  ventures: {
    name: '', category: '', stage: 'idea', description: '', accent: '#263C36', logo: '', cover: '', blueprint: 'general',
    departments: [], overview: '', mission: '', vision: '', values: '', businessModel: '', uvp: '', repoUrl: '',
    exitChecks: [], archivedAt: '',
  },
  tasks: {
    ventureId: '', title: '', notes: '', status: 'todo', priority: 'medium', dueDate: '', departmentId: '',
    projectId: '', milestoneId: '', parentId: '', tags: [], appId: '', recordRef: '',
  },
  ...APP_DEFAULTS,
  projects: { ventureId: '', name: '', description: '', status: 'planned', departmentId: '', dueDate: '', tags: [] },
  milestones: { ventureId: '', projectId: '', name: '', dueDate: '', done: false },
  folders: { ventureId: '', name: '', parentId: '' },
  docs: { ventureId: '', folderId: '', departmentId: '', kind: 'note', title: '', body: '', tags: [], linked: [] },
  ideas: {
    name: '', description: '', targetCustomer: '', problem: '', uvp: '', monetization: '', competition: '',
    difficulty: 'unknown', validationNotes: '', nextSteps: '', ventureId: '',
  },
  competitors: {
    ventureId: '', name: '', website: '', pricing: '', positioning: '', strengths: '', weaknesses: '', audience: '',
    differentiation: '',
  },
  goals: { ventureId: '', title: '', period: 'strategic', status: 'open', dueDate: '', detail: '', priority: false },
  kpis: { ventureId: '', name: '', current: '', target: '', unit: '' },
  decisions: { ventureId: '', title: '', date: '', context: '', decision: '' },
  product: { ventureId: '', title: '', type: 'feature', status: 'open', horizon: 'next', date: '', detail: '', url: '' },
  finance: { ventureId: '', description: '', kind: 'expense', recurrence: 'once', amount: 0, date: '', category: '' },
  activity: { ventureId: '', action: '', summary: '' },
}

export const COLLECTIONS = Object.keys(DEFAULTS) as CollectionName[]

const keys = (list: readonly (readonly [string, string])[]) => list.map(([key]) => key)
const ENUMS: Partial<Record<CollectionName, Record<string, string[]>>> = {
  ...APP_ENUMS,
  ventures: { stage: keys(STAGES) },
  tasks: { status: keys(TASK_STATUSES), priority: keys(PRIORITIES) },
  projects: { status: keys(PROJECT_STATUSES) },
  docs: { kind: keys(DOC_KINDS) },
  ideas: { difficulty: keys(DIFFICULTIES) },
  goals: { period: keys(GOAL_PERIODS), status: keys(GOAL_STATUSES) },
  product: { type: keys(PRODUCT_TYPES), status: keys(PRODUCT_STATUSES), horizon: keys(HORIZONS) },
  finance: { kind: keys(FINANCE_KINDS), recurrence: keys(RECURRENCES) },
}

export const emptySnapshot = (): Snapshot =>
  Object.fromEntries(COLLECTIONS.map((name) => [name, []])) as unknown as Snapshot

export const isWebUrl = (value: string) => /^https?:\/\/\S+$/i.test(value)
const isImageData = (value: string) => /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value)

/** Fill missing fields and discard wrong types, so imported or older records can never break the UI. */
export function normalize<K extends CollectionName>(name: K, input: unknown): Collections[K] {
  if (!input || typeof input !== 'object') throw new Error(`A record in "${name}" is not an object.`)
  const raw = input as Record<string, unknown>
  if (typeof raw.id !== 'string' || !raw.id) throw new Error(`A record in "${name}" has no id.`)
  const now = new Date().toISOString()
  const out: Record<string, unknown> = {
    id: raw.id,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
  }
  for (const [key, fallback] of Object.entries(DEFAULTS[name])) {
    const value = raw[key]
    let ok = Array.isArray(fallback) ? Array.isArray(value) : typeof value === typeof fallback
    // The only object fields are flat string maps (application preferences).
    if (ok && typeof fallback === 'object' && !Array.isArray(fallback))
      ok = value !== null && !Array.isArray(value) && Object.values(value as object).every((item) => typeof item === 'string')
    if (ok && Array.isArray(value)) ok = value.every((item) => typeof item === 'string')
    if (ok && typeof value === 'number') ok = Number.isFinite(value)
    const allowed = ENUMS[name]?.[key]
    if (ok && allowed) ok = allowed.includes(value as string)
    out[key] = ok ? value : Array.isArray(fallback) ? [...fallback] : fallback
  }
  if (name === 'ventures') {
    if (!isImageData(out.logo as string)) out.logo = ''
    if (!isImageData(out.cover as string)) out.cover = ''
    if (!/^#[0-9a-f]{6}$/i.test(out.accent as string)) out.accent = DEFAULTS.ventures.accent
  }
  if (name === 'assets' && !isImageData(out.thumbnail as string)) out.thumbnail = ''
  return out as unknown as Collections[K]
}
