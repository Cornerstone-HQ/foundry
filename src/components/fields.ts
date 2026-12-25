import { appFields } from '../apps/fields'
import { BLUEPRINTS, DEPARTMENTS } from '../data/blueprints'
import { isWebUrl } from '../data/schema'
import {
  DIFFICULTIES, DOC_KINDS, FINANCE_KINDS, GOAL_PERIODS, GOAL_STATUSES, HORIZONS, PRIORITIES, PRODUCT_STATUSES,
  PRODUCT_TYPES, PROJECT_STATUSES, RECURRENCES, STAGES, TASK_STATUSES, type Snapshot,
} from '../data/types'
import type { EditorRequest } from './context'
import { activeVentures, today } from './format'

type Options = readonly (readonly [string, string])[]
export type Values = Record<string, unknown>

export interface Field {
  key: string
  label: string
  type?: 'text' | 'textarea' | 'select' | 'date' | 'number' | 'url' | 'tags' | 'checkbox' | 'multicheck' | 'color' | 'image'
  options?: Options
  required?: boolean
  half?: boolean
  hint?: string
  rows?: number
}

export const NOUNS: Record<EditorRequest['collection'], string> = {
  ventures: 'venture', tasks: 'task', projects: 'project', milestones: 'milestone', folders: 'folder', docs: 'document',
  ideas: 'idea', competitors: 'competitor', goals: 'goal', kpis: 'KPI', decisions: 'decision', product: 'product item',
  finance: 'finance entry', installations: 'application setting', clients: 'client', campaigns: 'campaign', assets: 'asset',
  licenses: 'license', permissions: 'permission', clearances: 'checklist', clearanceItems: 'checklist item', services: 'service',
  estimates: 'estimate', estimateLines: 'line item', engagements: 'engagement', changeOrders: 'change order', timeEntries: 'time entry',
  costs: 'direct cost', payments: 'payment',
}

export const initialValues = (collection: EditorRequest['collection']): Values =>
  collection === 'ventures' ? { departments: BLUEPRINTS[0].departments }
  : collection === 'finance' || collection === 'decisions' ? { date: today() }
  : {}

export function fieldsFor(collection: EditorRequest['collection'], values: Values, data: Snapshot, isNew: boolean): Field[] {
  const ventureId = String(values.ventureId ?? '')
  const none: [string, string] = ['', 'None']
  const venture: Field = {
    key: 'ventureId', label: 'Venture', type: 'select', half: true,
    options: [['', 'Portfolio (no venture)'], ...activeVentures(data).map((v) => [v.id, v.name] as const)],
  }
  const department: Field = { key: 'departmentId', label: 'Department', type: 'select', half: true, options: [none, ...DEPARTMENTS.map((d) => [d.id, d.name] as const)] }
  const project: Field = { key: 'projectId', label: 'Project', type: 'select', half: true, options: [none, ...data.projects.filter((p) => p.ventureId === ventureId).map((p) => [p.id, p.name] as const)] }
  const tags: Field = { key: 'tags', label: 'Tags', type: 'tags', hint: 'Separate with commas' }
  const area = (key: string, label: string, rows = 3): Field => ({ key, label, type: 'textarea', rows })
  const select = (key: string, label: string, options: Options): Field => ({ key, label, options, type: 'select', half: true })
  const date = (key: string, label: string): Field => ({ key, label, type: 'date', half: true })

  switch (collection) {
    default:
      return collection === 'installations' ? [] : appFields(collection, values, data)
    case 'ventures':
      return [
        { key: 'name', label: 'Name', required: true },
        { key: 'category', label: 'Category', half: true },
        select('stage', 'Lifecycle stage', STAGES),
        area('description', 'Description'),
        ...(isNew ? [{ key: 'blueprint', label: 'Blueprint', type: 'select' as const, options: BLUEPRINTS.map((b) => [b.id, `${b.name}: ${b.summary}`] as const), hint: 'Sets starting departments, folders and templates' }] : []),
        { key: 'departments', label: 'Departments', type: 'multicheck', options: DEPARTMENTS.map((d) => [d.id, d.name] as const) },
        { key: 'accent', label: 'Accent colour', type: 'color', half: true },
        { key: 'repoUrl', label: 'Repository link', type: 'url', half: true },
        { key: 'logo', label: 'Logo', type: 'image', half: true },
        { key: 'cover', label: 'Cover image', type: 'image', half: true },
      ]
    case 'tasks': {
      const id = String(values.id ?? '')
      return [
        { key: 'title', label: 'Title', required: true },
        venture, department, select('status', 'Status', TASK_STATUSES), select('priority', 'Priority', PRIORITIES),
        date('dueDate', 'Due date'), project,
        { key: 'milestoneId', label: 'Milestone', type: 'select', half: true, options: [none, ...data.milestones.filter((m) => m.ventureId === ventureId).map((m) => [m.id, m.name] as const)] },
        { key: 'parentId', label: 'Subtask of', type: 'select', half: true, options: [none, ...data.tasks.filter((t) => t.ventureId === ventureId && !t.parentId && t.id !== id).map((t) => [t.id, t.title] as const)] },
        area('notes', 'Notes'), tags,
      ]
    }
    case 'projects':
      return [{ key: 'name', label: 'Name', required: true }, venture, department, select('status', 'Status', PROJECT_STATUSES), date('dueDate', 'Due date'), area('description', 'Description'), tags]
    case 'milestones':
      return [{ key: 'name', label: 'Name', required: true }, venture, project, date('dueDate', 'Target date'), { key: 'done', label: 'Reached', type: 'checkbox' }]
    case 'folders':
      return [{ key: 'name', label: 'Name', required: true }]
    case 'docs': {
      const folders = data.folders.filter((f) => f.ventureId === ventureId).map((f) => [f.id, f.name] as const)
      const linkable = [
        ...data.projects.filter((r) => r.ventureId === ventureId).map((r) => [`projects:${r.id}`, `Project: ${r.name}`] as const),
        ...data.tasks.filter((r) => r.ventureId === ventureId && r.status !== 'done').map((r) => [`tasks:${r.id}`, `Task: ${r.title}`] as const),
        ...data.competitors.filter((r) => r.ventureId === ventureId).map((r) => [`competitors:${r.id}`, `Competitor: ${r.name}`] as const),
      ]
      return [
        { key: 'title', label: 'Title', required: true },
        select('kind', 'Type', DOC_KINDS), venture, select('folderId', 'Folder', [['', 'No folder'], ...folders]), department,
        area('body', 'Content', 12), tags,
        ...(linkable.length ? [{ key: 'linked', label: 'Linked records', type: 'multicheck' as const, options: linkable }] : []),
      ]
    }
    case 'ideas':
      return [
        { key: 'name', label: 'Idea name', required: true }, area('description', 'Description'), area('targetCustomer', 'Target customer', 2),
        area('problem', 'Problem being solved', 2), area('uvp', 'Unique value proposition', 2), area('monetization', 'Proposed monetization', 2),
        area('competition', 'Competitive landscape'), select('difficulty', 'Development difficulty', DIFFICULTIES),
        area('validationNotes', 'Validation notes'), area('nextSteps', 'Next steps'),
      ]
    case 'competitors':
      return [
        { key: 'name', label: 'Competitor', required: true }, { key: 'website', label: 'Website', type: 'url' },
        area('pricing', 'Pricing', 2), area('positioning', 'Positioning', 2), area('strengths', 'Strengths'), area('weaknesses', 'Weaknesses'),
        area('audience', 'Target audience', 2), area('differentiation', 'How we differ', 2),
      ]
    case 'goals':
      return [
        { key: 'title', label: 'Objective or goal', required: true }, venture, select('period', 'Type', GOAL_PERIODS),
        select('status', 'Status', GOAL_STATUSES), date('dueDate', 'Target date'), area('detail', 'Detail'),
        { key: 'priority', label: 'Current strategic priority (shown on Headquarters)', type: 'checkbox' },
      ]
    case 'kpis':
      return [{ key: 'name', label: 'Indicator', required: true }, { key: 'current', label: 'Current value', half: true }, { key: 'target', label: 'Target', half: true }, { key: 'unit', label: 'Unit' }]
    case 'decisions':
      return [{ key: 'title', label: 'Decision', required: true }, date('date', 'Date'), area('context', 'Context and options considered'), area('decision', 'What was decided and why')]
    case 'product':
      return [
        { key: 'title', label: 'Title', required: true }, select('type', 'Type', PRODUCT_TYPES), select('status', 'Status', PRODUCT_STATUSES),
        select('horizon', 'Roadmap horizon', HORIZONS), date('date', 'Date'), area('detail', 'Detail', 5), { key: 'url', label: 'Link', type: 'url' },
      ]
    case 'finance':
      return [
        { key: 'description', label: 'Description', required: true }, venture, select('kind', 'Kind', FINANCE_KINDS),
        { key: 'amount', label: 'Amount (USD)', type: 'number', half: true, required: true }, select('recurrence', 'Recurrence', RECURRENCES),
        date('date', 'Date or start date'), { key: 'category', label: 'Category', half: true },
      ]
  }
}

/** Returns a message for the first problem, or an empty string. */
export function validate(fields: Field[], values: Values) {
  for (const field of fields) {
    const value = values[field.key]
    if (field.type === 'number' && Number(value ?? 0) < 0) return `${field.label} cannot be negative.`
    if (field.required && field.type !== 'number' && !String(value ?? '').trim()) return `${field.label} is required.`
    if (field.type === 'number' && field.required && !(typeof value === 'number' && value > 0)) return `${field.label} must be greater than zero.`
    if (field.type === 'url' && value && !isWebUrl(String(value))) return `${field.label} must start with http:// or https://`
  }
  return ''
}
