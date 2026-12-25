import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { STAGES } from '../data/types'
import { useData, useEditor } from '../components/context'
import { activeVentures, financeSummary, isLive, money } from '../components/format'
import { GoalLine } from '../components/Goals'
import { ActivityList, DeadlineList } from '../components/lists'
import { Milestones } from '../components/Projects'
import { byUrgency, QuickAddTask, TaskRow } from '../components/Tasks'
import { Button, Empty, PageHeader, Section } from '../components/ui'
import { VentureCard } from '../components/VentureCard'

export function Headquarters() {
  const data = useData()
  const openEditor = useEditor()
  const navigate = useNavigate()
  const ventures = activeVentures(data)
  const live = isLive(data)
  const priorities = data.goals.filter((g) => g.priority && g.status !== 'achieved' && g.status !== 'dropped' && live(g))
  const inbox = data.tasks.filter((t) => t.status !== 'done' && live(t)).sort(byUrgency)
  const money_ = financeSummary(data.finance.filter(live))
  const hasFinance = data.finance.some(live)
  const newVenture = () => openEditor({ collection: 'ventures', onSaved: (v) => navigate(`/v/${v.id}`) })
  const more = (to: string, label: string) => <Link className="text-xs text-muted underline" to={to}>{label}</Link>

  return (
    <>
      <PageHeader
        title="Headquarters"
        lead="Your ventures, what matters now and what is coming due."
        actions={
          <>
            <Button onClick={() => openEditor({ collection: 'ideas' })}><Plus size={14} /> Idea</Button>
            <Button variant="primary" onClick={newVenture}><Plus size={14} /> Venture</Button>
          </>
        }
      />
      <Section title="Active ventures" actions={more('/ventures', 'Gallery, list and pipeline')}>
        {ventures.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{ventures.map((v) => <VentureCard key={v.id} venture={v} />)}</div>
        ) : (
          <Empty action={<><Button variant="primary" onClick={newVenture}>Create a venture</Button><Button onClick={() => navigate('/settings')}>Import a starter or backup file</Button></>}>
            This browser has no workspace yet. Create your first venture, or import a Foundry file to load an existing one.
          </Empty>
        )}
      </Section>

      {ventures.length > 0 && (
        <nav aria-label="Lifecycle summary" className="mb-10 flex gap-px overflow-x-auto border-y border-mist bg-mist">
          {STAGES.map(([key, label]) => {
            const count = data.ventures.filter((v) => (v.archivedAt ? 'exited' : v.stage) === key).length
            return (
              <Link key={key} to="/ventures?view=board" className="min-w-24 flex-1 bg-ivory px-3 py-3 hover:bg-paper">
                <span className={`block font-serif text-xl ${count ? '' : 'text-muted/50'}`}>{count}</span>
                <span className="block text-xs text-muted">{label}</span>
              </Link>
            )
          })}
        </nav>
      )}

      <div className="grid gap-x-10 lg:grid-cols-2">
        <div className="min-w-0">
          <Section title="Strategic priorities" actions={more('/strategy', 'Strategy')}>
            {priorities.length ? (
              <ul className="rows">{priorities.map((g) => <li key={g.id} className="py-2"><button type="button" className="text-left" onClick={() => openEditor({ collection: 'goals', id: g.id })}><GoalLine goal={g} showVenture /></button></li>)}</ul>
            ) : (
              <Empty action={<Button onClick={() => openEditor({ collection: 'goals', defaults: { priority: true } })}>Set a priority</Button>}>No current priorities. Choose the few objectives that deserve attention now.</Empty>
            )}
          </Section>
          <Section title="Task inbox" actions={more('/tasks', `All tasks (${inbox.length} open)`)}>
            <QuickAddTask />
            {inbox.length ? <ul className="rows">{inbox.slice(0, 6).map((t) => <TaskRow key={t.id} task={t} showVenture />)}</ul> : <Empty>No open tasks across your ventures.</Empty>}
          </Section>
          <Section title="Financial summary" actions={more('/finance', 'Finance')}>
            {hasFinance ? (
              <dl className="grid grid-cols-3 gap-3 border-y border-mist py-4">
                <div><dt className="eyebrow">Net, one-time</dt><dd className="font-serif text-xl break-words">{money(money_.net)}</dd></div>
                <div><dt className="eyebrow">Recurring revenue</dt><dd className="font-serif text-xl break-words">{money(money_.monthlyRevenue)}/mo</dd></div>
                <div><dt className="eyebrow">Recurring costs</dt><dd className="font-serif text-xl break-words">{money(money_.monthlyExpense)}/mo</dd></div>
              </dl>
            ) : (
              <Empty>No financial entries. Figures appear only from what you record.</Empty>
            )}
          </Section>
        </div>
        <div className="min-w-0">
          <Section title="Upcoming deadlines" actions={more('/calendar', 'Calendar')}><DeadlineList /></Section>
          <Milestones />
          <Section title="Recent activity"><ActivityList /></Section>
        </div>
      </div>
    </>
  )
}
