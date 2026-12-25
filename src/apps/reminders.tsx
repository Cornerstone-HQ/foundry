import { Bell } from 'lucide-react'
import { useData, useEditor } from '../components/context'
import { byUrgency, TaskRow } from '../components/Tasks'
import { Button, Empty } from '../components/ui'

/** A reminder is an ordinary Foundry task tagged with the application and record it came from. */
export function ReminderButton({ ventureId, appId, recordRef, title, dueDate = '', label = 'Add reminder' }: {
  ventureId: string; appId: string; recordRef: string; title: string; dueDate?: string; label?: string
}) {
  const openEditor = useEditor()
  return (
    <Button
      variant="quiet"
      onClick={() => openEditor({ collection: 'tasks', defaults: { ventureId, appId, recordRef, title, dueDate, departmentId: appId === 'clearance' ? 'legal' : 'finance' } })}
    >
      <Bell size={13} /> {label}
    </Button>
  )
}

export function ReminderList({ ventureId, appId, recordRefs }: { ventureId: string; appId: string; recordRefs?: string[] }) {
  const tasks = useData().tasks.filter((t) => t.ventureId === ventureId && t.appId === appId && (!recordRefs || recordRefs.includes(t.recordRef))).sort(byUrgency)
  if (!tasks.length) return <Empty>No reminders. A reminder is a normal task, so it also appears in Tasks and the calendar.</Empty>
  return <ul className="rows">{tasks.map((t) => <TaskRow key={t.id} task={t} />)}</ul>
}
