import { Pencil, Plus } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { engagementEconomics, estimateTotals } from '../apps/calc'
import { isEnabled } from '../apps/registry'
import { ASSET_CATEGORIES, ENGAGEMENT_STATUSES, ESTIMATE_STATUSES } from '../apps/types'
import { PROJECT_STATUSES } from '../data/types'
import { useData, useEditor } from '../components/context'
import { DocList } from '../components/Documents'
import { formatDay, labelOf, money } from '../components/format'
import { byUrgency, TaskRow } from '../components/Tasks'
import { Button, Empty, PageHeader, Section } from '../components/ui'
import { NotFound } from './NotFound'

function Links({ items, empty }: { items: { id: string; to: string; title: string; note: string }[]; empty: string }) {
  if (!items.length) return <Empty>{empty}</Empty>
  return (
    <ul className="rows">
      {items.map((i) => (
        <li key={i.id} className="flex flex-wrap justify-between gap-2 py-2">
          <Link className="break-words hover:underline" to={i.to}>{i.title}</Link>
          <span className="text-xs text-muted">{i.note}</span>
        </li>
      ))}
    </ul>
  )
}

export function ProjectDetail() {
  const { ventureId = '', projectId = '' } = useParams()
  const data = useData()
  const openEditor = useEditor()
  const venture = data.ventures.find((v) => v.id === ventureId)
  const project = data.projects.find((p) => p.id === projectId && p.ventureId === ventureId)
  if (!venture || !project) return <NotFound />
  const tasks = data.tasks.filter((t) => t.projectId === projectId).sort(byUrgency)
  const milestones = data.milestones.filter((m) => m.projectId === projectId)
  const app = `/v/${ventureId}/apps`

  return (
    <>
      <PageHeader
        title={project.name}
        lead={project.description || undefined}
        crumbs={[['Headquarters', '/'], [venture.name, `/v/${ventureId}`], ['Projects', `/v/${ventureId}/projects`], [project.name]]}
        actions={<Button onClick={() => openEditor({ collection: 'projects', id: project.id })}><Pencil size={13} /> Edit project</Button>}
      />
      <p className="eyebrow mb-8">{labelOf(PROJECT_STATUSES, project.status)}{project.dueDate && ` · Due ${formatDay(project.dueDate)}`}</p>
      <Section title="Tasks" actions={<Button onClick={() => openEditor({ collection: 'tasks', defaults: { ventureId, projectId } })}><Plus size={14} /> Task</Button>}>
        {tasks.length ? <ul className="rows">{tasks.map((t) => <TaskRow key={t.id} task={t} />)}</ul> : <Empty>No tasks linked to this project.</Empty>}
      </Section>
      {milestones.length > 0 && (
        <Section title="Milestones">
          <ul className="rows">{milestones.map((m) => <li key={m.id} className="py-2"><button type="button" onClick={() => openEditor({ collection: 'milestones', id: m.id })}>{m.name}<span className="ml-2 text-xs text-muted">{m.done ? 'Reached' : formatDay(m.dueDate)}</span></button></li>)}</ul>
        </Section>
      )}
      <Section title="Linked documents"><DocList docs={data.docs.filter((d) => d.linked.includes(`projects:${projectId}`))} empty="Link a document to this project from the knowledge base." /></Section>

      {isEnabled(data, ventureId, 'clearance') && (
        <Section title="Clearance">
          <Links
            empty="No assets or checklists are linked to this project yet."
            items={[
              ...data.clearances.filter((c) => c.targetType === 'project' && c.targetId === projectId).map((c) => ({ id: c.id, to: `${app}/clearance/projects/${c.id}`, title: c.name, note: 'Checklist' })),
              ...data.assets.filter((a) => a.projectIds.includes(projectId)).map((a) => ({ id: a.id, to: `${app}/clearance/assets/${a.id}`, title: a.name, note: labelOf(ASSET_CATEGORIES, a.category) })),
              ...data.permissions.filter((p) => p.projectIds.includes(projectId)).map((p) => ({ id: p.id, to: `${app}/clearance/permissions`, title: p.title, note: 'Permission' })),
            ]}
          />
        </Section>
      )}
      {isEnabled(data, ventureId, 'commission') && (
        <Section title="Commission">
          <Links
            empty="No engagements or estimates are linked to this project yet."
            items={[
              ...data.engagements.filter((e) => e.projectId === projectId).map((e) => {
                const figures = engagementEconomics(data, e)
                return { id: e.id, to: `${app}/commission/engagements/${e.id}`, title: e.name, note: `${labelOf(ENGAGEMENT_STATUSES, e.status)} · ${money(figures.agreed)} agreed · ${figures.actualHours} h · ${money(figures.actualDirect)} direct costs` }
              }),
              ...data.estimates.filter((e) => e.projectId === projectId).map((e) => ({ id: e.id, to: `${app}/commission/estimates/${e.id}`, title: e.name, note: `Estimate · ${labelOf(ESTIMATE_STATUSES, e.status)} · ${money(estimateTotals(data, e).total)}` })),
            ]}
          />
        </Section>
      )}
    </>
  )
}
