import { APPS, isEnabled } from '../apps/registry'
import type { Snapshot } from '../data/types'
import type { EditorRequest } from './context'
import { ventureName } from './format'

export interface Hit { id: string; collection: EditorRequest['collection']; type: string; title: string; where: string; ventureId: string }

const SOURCES: [EditorRequest['collection'], string][] = [
  ['ventures', 'Venture'], ['tasks', 'Task'], ['projects', 'Project'], ['milestones', 'Milestone'], ['docs', 'Document'],
  ['ideas', 'Idea'], ['competitors', 'Competitor'], ['goals', 'Goal'], ['kpis', 'KPI'], ['decisions', 'Decision'],
  ['product', 'Product'], ['finance', 'Finance'], ['clients', 'Client'], ['campaigns', 'Campaign'], ['assets', 'Asset'],
  ['licenses', 'License'], ['permissions', 'Permission'], ['clearances', 'Clearance checklist'], ['services', 'Service'],
  ['estimates', 'Estimate'], ['engagements', 'Engagement'], ['changeOrders', 'Change order'],
]
const SKIP = new Set(['id', 'createdAt', 'updatedAt', 'logo', 'cover', 'thumbnail', 'linked', 'departments', 'exitChecks', 'recordRef'])
const isKey = (key: string) => SKIP.has(key) || key.endsWith('Id') || key.endsWith('Ids')

/** Every word must appear somewhere in the record's text. Title matches rank first. */
export function search(data: Snapshot, query: string): Hit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const hits: (Hit & { inTitle: boolean })[] = []
  for (const [collection, type] of SOURCES) {
    for (const record of data[collection] as unknown as Record<string, unknown>[]) {
      const text = Object.entries(record).filter(([k]) => !isKey(k)).map(([, v]) => (Array.isArray(v) ? v.join(' ') : String(v))).join(' ').toLowerCase()
      if (!words.every((w) => text.includes(w))) continue
      // Records of a disabled application stay out of results.
      const owner = APPS.find((a) => a.entities.includes(collection))
      if (owner && !isEnabled(data, String(record.ventureId), owner.id)) continue
      const title = String(record.title || record.name || record.description || 'Untitled')
      const id = String(record.id)
      const ventureId = collection === 'ventures' ? id : String(record.ventureId ?? '')
      hits.push({
        id, collection, type, title, ventureId,
        where: collection === 'ideas' ? 'Idea incubator' : ventureName(data, ventureId),
        inTitle: words.every((w) => title.toLowerCase().includes(w)),
      })
    }
  }
  return hits.sort((a, b) => Number(b.inTitle) - Number(a.inTitle))
}
