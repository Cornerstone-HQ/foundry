import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PROJECT_STATUSES } from '../data/types'
import { useData, useEditor, useStore } from './context'
import { formatDay, isLive, labelOf, ventureName } from './format'
import { Button, Empty, Section } from './ui'

export function Milestones({ ventureId }: { ventureId?: string }) {
  const data = useData()
  const store = useStore()
  const openEditor = useEditor()
  const items = data.milestones
    .filter((m) => (ventureId === undefined ? isLive(data)(m) : m.ventureId === ventureId))
    .sort((a, b) => Number(a.done) - Number(b.done) || (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
  return (
    <Section title="Milestones" actions={<Button onClick={() => openEditor({ collection: 'milestones', defaults: { ventureId: ventureId ?? '' } })}><Plus size={14} /> Milestone</Button>}>
      {!items.length ? (
        <Empty>No milestones yet. Add the points that will show real progress, with a target date if you have one.</Empty>
      ) : (
        <ul className="rows">
          {items.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-2.5">
              <input type="checkbox" aria-label={`Reached: ${m.name}`} checked={m.done} onChange={(e) => void store.update('milestones', m.id, { done: e.target.checked })} />
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openEditor({ collection: 'milestones', id: m.id })}>
                <span className={`block break-words ${m.done ? 'text-muted line-through' : ''}`}>{m.name}</span>
                {ventureId === undefined && <span className="text-xs text-muted">{ventureName(data, m.ventureId)}</span>}
              </button>
              <span className="text-xs text-muted">{formatDay(m.dueDate)}</span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

export function Projects({ ventureId }: { ventureId?: string }) {
  const data = useData()
  const openEditor = useEditor()
  const projects = data.projects.filter((p) => (ventureId === undefined ? isLive(data)(p) : p.ventureId === ventureId))
  const create = () => openEditor({ collection: 'projects', defaults: { ventureId: ventureId ?? '' } })
  return (
    <>
      <Section title="Projects" actions={<Button onClick={create}><Plus size={14} /> Project</Button>}>
        {!projects.length ? (
          <Empty>No projects yet. A project groups related tasks and milestones.</Empty>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {projects.map((p) => {
              const tasks = data.tasks.filter((t) => t.projectId === p.id)
              const done = tasks.filter((t) => t.status === 'done').length
              return (
                <li key={p.id} className="card p-4">
                  <Link className="block w-full text-left" to={p.ventureId ? `/v/${p.ventureId}/projects/${p.id}` : '#'} onClick={p.ventureId ? undefined : (e) => { e.preventDefault(); openEditor({ collection: 'projects', id: p.id }) }}>
                    <span className="eyebrow">{labelOf(PROJECT_STATUSES, p.status)}{ventureId === undefined && ` · ${ventureName(data, p.ventureId)}`}</span>
                    <span className="mt-1 block font-serif text-lg break-words">{p.name}</span>
                    {p.description && <span className="mt-1 line-clamp-2 block text-muted">{p.description}</span>}
                    <span className="mt-2 block text-xs text-muted">{tasks.length ? `${done} of ${tasks.length} tasks done` : 'No tasks linked'}{p.dueDate && ` · Due ${formatDay(p.dueDate)}`}</span>
                  </Link>
                  <Button variant="quiet" className="mt-2 -ml-3" onClick={() => openEditor({ collection: 'tasks', defaults: { ventureId: p.ventureId, projectId: p.id } })}><Plus size={13} /> Add task</Button>
                </li>
              )
            })}
          </ul>
        )}
      </Section>
      <Milestones ventureId={ventureId} />
    </>
  )
}
