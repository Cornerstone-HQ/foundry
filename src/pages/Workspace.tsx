import { ExternalLink } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { DEPARTMENTS } from '../data/blueprints'
import { isWebUrl } from '../data/schema'
import { STAGES, type Venture } from '../data/types'
import { useData, useEditor, useStore } from '../components/context'
import { Records } from '../components/Records'
import { CalendarMonth } from '../components/CalendarMonth'
import { DocList, Documents } from '../components/Documents'
import { Finance } from '../components/Finance'
import { formatDay, labelOf } from '../components/format'
import { GoalLine } from '../components/Goals'
import { ActivityList, DeadlineList } from '../components/lists'
import { Projects } from '../components/Projects'
import { byUrgency, QuickAddTask, TaskBrowser, TaskRow } from '../components/Tasks'
import { Button, ConfirmButton, Empty, PageHeader, Section, Select } from '../components/ui'
import { VentureMark } from '../components/VentureCard'
import { ExitReadiness, Product, Research, Strategy } from './departments'
import { NotFound } from './NotFound'

const WORK: Record<string, string> = { tasks: 'Tasks', projects: 'Projects', calendar: 'Calendar', documents: 'Knowledge base' }

export function Workspace() {
  const { ventureId = '', section = '' } = useParams()
  const venture = useData().ventures.find((v) => v.id === ventureId)
  const openEditor = useEditor()
  const store = useStore()
  const department = DEPARTMENTS.find((d) => d.id === section)
  if (!venture || (section && !department && !WORK[section])) return <NotFound />

  const title = section ? (department?.name ?? WORK[section]) : venture.name
  return (
    // Keyed so filters and drafts never carry from one venture or section to another.
    <div key={`${venture.id}/${section}`}>
      <div className="mb-6 h-1" style={{ background: venture.accent }} />
      {!section && venture.cover && <img src={venture.cover} alt="" className="mb-6 h-40 w-full rounded-sm object-cover sm:h-52" />}
      <PageHeader
        title={title}
        crumbs={[['Headquarters', '/'], [venture.name, section ? `/v/${venture.id}` : undefined], ...(section ? [[title] as [string]] : [])]}
        lead={section ? undefined : venture.description || undefined}
        actions={
          !section && (
            <>
              <VentureMark venture={venture} size="h-9 w-9" />
              <Select label="Lifecycle stage" value={venture.stage} options={STAGES} onChange={(stage) => void store.update('ventures', venture.id, { stage: stage as Venture['stage'] })} />
              <Button onClick={() => openEditor({ collection: 'ventures', id: venture.id })}>Edit venture</Button>
              {!venture.archivedAt && <ConfirmButton label="Archive" confirmLabel="Confirm archive" onConfirm={() => void store.update('ventures', venture.id, { archivedAt: new Date().toISOString() })} />}
            </>
          )
        }
      />
      {venture.archivedAt && (
        <p className="card mb-6 flex flex-wrap items-center justify-between gap-2 p-3">
          This venture is archived. It is hidden from portfolio views.
          <Button onClick={() => void store.update('ventures', venture.id, { archivedAt: '' })}>Restore venture</Button>
        </p>
      )}
      <SectionBody venture={venture} section={section} />
    </div>
  )
}

function SectionBody({ venture, section }: { venture: Venture; section: string }) {
  const data = useData()
  const store = useStore()
  const openEditor = useEditor()
  const ventureId = venture.id
  const department = DEPARTMENTS.find((d) => d.id === section)

  if (section === 'tasks') return <TaskBrowser ventureId={ventureId} />
  if (section === 'projects') return <Projects ventureId={ventureId} />
  if (section === 'calendar') return <CalendarMonth ventureId={ventureId} />
  if (section === 'documents') return <Documents ventureId={ventureId} />

  if (department) {
    if (!venture.departments.includes(section))
      return <Empty action={<Button variant="primary" onClick={() => void store.update('ventures', ventureId, { departments: [...venture.departments, section] })}>Turn on {department.name}</Button>}>This department is turned off for {venture.name}.</Empty>
    if (section === 'strategy') return <Strategy venture={venture} />
    if (section === 'product') return <Product venture={venture} />
    if (section === 'research') return <Research venture={venture} />
    if (section === 'finance') return <Finance ventureId={ventureId} />
    if (section === 'exit') return <ExitReadiness venture={venture} />
    return (
      <>
        <p className="card mb-8 p-4 text-muted"><span className="eyebrow mr-2">Planned</span>{department.planned}. For now, run this department with its tasks and documents.</p>
        {section === 'sales' && (
          <Records title="Clients" collection="clients" defaults={{ ventureId }} items={data.clients.filter((c) => c.ventureId === ventureId)} empty="Record the clients Commission engagements refer to. Avoid confidential or personal details." render={(c) => c.name} />
        )}
        {section === 'marketing' && (
          <Records title="Campaigns" collection="campaigns" defaults={{ ventureId }} items={data.campaigns.filter((c) => c.ventureId === ventureId)} empty="Name campaigns here so assets and clearance checklists can refer to them." render={(c) => (<><span className="block">{c.name}</span><span className="text-xs text-muted">{formatDay(c.date)}</span></>)} />
        )}
        <Section title="Tasks"><TaskBrowser ventureId={ventureId} departmentId={section} /></Section>
        <Section title="Documents" actions={<Button onClick={() => openEditor({ collection: 'docs', defaults: { ventureId, departmentId: section } })}>Add document</Button>}>
          <DocList docs={data.docs.filter((d) => d.ventureId === ventureId && d.departmentId === section)} empty="No documents for this department yet." />
        </Section>
      </>
    )
  }

  const tasks = data.tasks.filter((t) => t.ventureId === ventureId && t.status !== 'done').sort(byUrgency)
  const priorities = data.goals.filter((g) => g.ventureId === ventureId && g.priority && g.status !== 'achieved' && g.status !== 'dropped')
  return (
    <div className="grid gap-x-10 lg:grid-cols-2">
      <div className="min-w-0">
        <Section title="Current priorities">
          {priorities.length ? (
            <ul className="rows">{priorities.map((g) => <li key={g.id} className="py-2"><button type="button" className="text-left" onClick={() => openEditor({ collection: 'goals', id: g.id })}><GoalLine goal={g} /></button></li>)}</ul>
          ) : (
            <Empty action={<Button onClick={() => openEditor({ collection: 'goals', defaults: { ventureId, priority: true } })}>Set a priority</Button>}>Nothing is marked as a current priority.</Empty>
          )}
        </Section>
        <Section title="Open tasks" actions={<Link className="text-xs text-muted underline" to={`/v/${ventureId}/tasks`}>All tasks ({tasks.length} open)</Link>}>
          <QuickAddTask ventureId={ventureId} />
          {tasks.length ? <ul className="rows">{tasks.slice(0, 7).map((t) => <TaskRow key={t.id} task={t} />)}</ul> : <Empty>No open tasks.</Empty>}
        </Section>
      </div>
      <div className="min-w-0">
        <Section title="At a glance">
          <dl className="rows">
            {([['Stage', labelOf(STAGES, venture.stage)], ['Category', venture.category || 'Not set'], ['Value proposition', venture.uvp || 'Not written yet']] as const).map(([k, v]) => (
              <div key={k} className="grid grid-cols-[9rem_minmax(0,1fr)] gap-2 py-2"><dt className="eyebrow pt-0.5">{k}</dt><dd className="break-words">{v}</dd></div>
            ))}
          </dl>
          {isWebUrl(venture.repoUrl) && <a className="mt-2 inline-flex items-center gap-1 text-xs underline" href={venture.repoUrl} target="_blank" rel="noreferrer">Repository <ExternalLink size={12} /></a>}
        </Section>
        <Section title="Upcoming deadlines"><DeadlineList ventureId={ventureId} /></Section>
        <Section title="Recent activity"><ActivityList ventureId={ventureId} limit={6} /></Section>
      </div>
    </div>
  )
}
