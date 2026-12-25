import type { Snapshot } from '../data/types'
import type { EditorRequest } from './context'
import { ventureName } from './format'

export interface Hit { id: string; collection: EditorRequest['collection']; type: string; title: string; where: string; ventureId: string }

const SOURCES: [EditorRequest['collection'], string][] = [
  ['ventures', 'Venture'], ['tasks', 'Task'], ['projects', 'Project'], ['milestones', 'Milestone'], ['docs', 'Document'],
  ['ideas', 'Idea'], ['competitors', 'Competitor'], ['goals', 'Goal'], ['kpis', 'KPI'], ['decisions', 'Decision'],
  ['product', 'Product'], ['finance', 'Finance'],
]
const SKIP = new Set(['id', 'ventureId', 'createdAt', 'updatedAt', 'logo', 'cover', 'linked', 'folderId', 'projectId', 'milestoneId', 'parentId', 'departments', 'exitChecks'])

/** Every word must appear somewhere in the record's text. Title matches rank first. */
export function search(data: Snapshot, query: string): Hit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const hits: (Hit & { inTitle: boolean })[] = []
  for (const [collection, type] of SOURCES) {
    for (const record of data[collection] as unknown as Record<string, unknown>[]) {
      const text = Object.entries(record).filter(([k]) => !SKIP.has(k)).map(([, v]) => (Array.isArray(v) ? v.join(' ') : String(v))).join(' ').toLowerCase()
      if (!words.every((w) => text.includes(w))) continue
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
