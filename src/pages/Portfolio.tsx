import { useData } from '../components/context'
import { CalendarMonth } from '../components/CalendarMonth'
import { Documents } from '../components/Documents'
import { Finance } from '../components/Finance'
import { isLive } from '../components/format'
import { GoalLine } from '../components/Goals'
import { Projects } from '../components/Projects'
import { Records } from '../components/Records'
import { TaskBrowser } from '../components/Tasks'
import { PageHeader } from '../components/ui'

export const TasksPage = () => (<><PageHeader title="Tasks" lead="Every task across the portfolio. Each is the same record you see inside its venture." /><TaskBrowser /></>)
export const ProjectsPage = () => (<><PageHeader title="Projects" /><Projects /></>)
export const CalendarPage = () => (<><PageHeader title="Calendar" lead="Deadlines from tasks, projects, milestones and goals." /><CalendarMonth /></>)
export const DocumentsPage = () => (<><PageHeader title="Shared documents" lead="Resources and documents that serve the whole portfolio." /><Documents ventureId="" /></>)
export const FinancePage = () => (<><PageHeader title="Finance" lead="A consolidated view of the entries recorded in each venture." /><Finance /></>)

export function StrategyPage() {
  const data = useData()
  const goals = data.goals.filter(isLive(data)).sort((a, b) => Number(b.priority) - Number(a.priority))
  return (
    <>
      <PageHeader title="Strategy" lead="Portfolio-level objectives alongside every venture’s goals." />
      <Records title="Objectives and goals" collection="goals" items={goals} defaults={{ ventureId: '' }} empty="No objectives yet." render={(g) => <GoalLine goal={g} showVenture />} />
    </>
  )
}
