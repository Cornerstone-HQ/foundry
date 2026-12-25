import { GOAL_PERIODS, GOAL_STATUSES, type Goal } from '../data/types'
import { useData } from './context'
import { formatDay, labelOf, ventureName } from './format'
import { Records } from './Records'

export function GoalLine({ goal, showVenture }: { goal: Goal; showVenture?: boolean }) {
  const data = useData()
  return (
    <>
      <span className="block">{goal.title}</span>
      <span className="text-xs text-muted">
        {[showVenture && ventureName(data, goal.ventureId), labelOf(GOAL_PERIODS, goal.period), labelOf(GOAL_STATUSES, goal.status), formatDay(goal.dueDate), goal.priority && 'Current priority'].filter(Boolean).join(' · ')}
      </span>
    </>
  )
}

export function Goals({ ventureId }: { ventureId: string }) {
  const items = useData().goals.filter((g) => g.ventureId === ventureId)
  return (
    <Records
      title="Objectives and goals"
      collection="goals"
      items={items}
      defaults={{ ventureId }}
      empty="Record long-range objectives and the quarterly or annual goals that serve them. Mark the ones that matter now as current priorities."
      render={(goal) => <GoalLine goal={goal} />}
    />
  )
}
