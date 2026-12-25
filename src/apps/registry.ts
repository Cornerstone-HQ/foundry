import { Calculator, ShieldCheck, type LucideIcon } from 'lucide-react'
import type { CollectionName, Snapshot } from '../data/types'

export interface AppPreference { key: string; label: string; hint: string; fallback: string }

export interface AppDefinition {
  id: string
  name: string
  description: string
  purpose: string
  icon: LucideIcon
  category: string
  departments: string[]
  version: string
  /** The first section is the overview. */
  sections: [id: string, label: string][]
  entities: CollectionName[]
  dependencies: CollectionName[]
  preferences: AppPreference[]
}

export const APPS: AppDefinition[] = [
  {
    id: 'clearance',
    name: 'Clearance',
    description: 'Record what creative material and intellectual property you own, license or have permission to use.',
    purpose: 'Rights and permissions documentation',
    icon: ShieldCheck,
    category: 'Rights management',
    departments: ['legal', 'product', 'marketing'],
    version: '1.0.0',
    sections: [['overview', 'Overview'], ['assets', 'Assets'], ['licenses', 'Licenses & Rights'], ['permissions', 'Releases & Permissions'], ['projects', 'Project Clearance'], ['reminders', 'Expirations & Reminders']],
    entities: ['assets', 'licenses', 'permissions', 'clearances', 'clearanceItems'],
    dependencies: ['projects', 'product', 'campaigns', 'docs', 'tasks', 'finance'],
    preferences: [{ key: 'noticeDays', label: 'Expiry notice (days)', hint: 'How far ahead the overview lists expirations', fallback: '60' }],
  },
  {
    id: 'commission',
    name: 'Commission',
    description: 'Price services, manage scope and see what each client engagement contributes after its direct costs and labor.',
    purpose: 'Project economics and profitability',
    icon: Calculator,
    category: 'Financial operations',
    departments: ['finance', 'sales', 'operations'],
    version: '1.0.0',
    sections: [['overview', 'Overview'], ['services', 'Services'], ['estimates', 'Estimates'], ['engagements', 'Engagements'], ['changes', 'Change Orders'], ['costs', 'Time & Costs'], ['profitability', 'Profitability']],
    entities: ['services', 'estimates', 'estimateLines', 'engagements', 'changeOrders', 'timeEntries', 'costs', 'payments'],
    dependencies: ['clients', 'projects', 'docs', 'tasks', 'finance'],
    preferences: [{ key: 'hourlyCost', label: 'Default internal hourly cost (USD)', hint: 'Prefills new services, engagements and time entries', fallback: '' }],
  },
]

export const appById = (id: string) => APPS.find((a) => a.id === id)

export const installationId = (ventureId: string, appId: string) => `${ventureId}:${appId}`

export const isEnabled = (data: Snapshot, ventureId: string, appId: string) =>
  data.installations.some((i) => i.ventureId === ventureId && i.appId === appId && i.enabled)

export function preference(data: Snapshot, ventureId: string, appId: string, key: string) {
  const saved = data.installations.find((i) => i.ventureId === ventureId && i.appId === appId)?.preferences[key]
  return saved ?? appById(appId)?.preferences.find((p) => p.key === key)?.fallback ?? ''
}
