import { Check, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { PRIORITIES, TASK_STATUSES, type Task } from '../data/types'
import { DEPARTMENTS } from '../data/blueprints'
import { CalendarMonth } from './CalendarMonth'
import { useData, useEditor, useStore } from './context'
import { activeVentures, formatDay, isLive, labelOf, today, ventureName } from './format'
import { Button, Empty, Segmented, Select } from './ui'

const RANK = Object.fromEntries(PRIORITIES.map(([key], i) => [key, i]))
export const byUrgency = (a: Task, b: Task) =>
  Number(a.status === 'done') - Number(b.status === 'done') ||
  (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || RANK[b.priority] - RANK[a.priority] || a.createdAt.localeCompare(b.createdAt)

export function QuickAddTask({ ventureId = '', departmentId = '' }: { ventureId?: string; departmentId?: string }) {
  const store = useStore()
  const [title, setTitle] = useState('')
  async function add(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) return
    await store.create('tasks', { title: title.trim(), ventureId, departmentId })
    setTitle('')
  }
  return (
    <form onSubmit={add} className="mb-3 flex gap-2">
      <input aria-label="New task title" placeholder="Add a task and press Enter" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
      <Button type="submit" variant="primary" disabled={!title.trim()}><Plus size={14} /> Add</Button>
    </form>
  )
}

export function TaskRow({ task, showVenture }: { task: Task; showVenture?: boolean }) {
  const data = useData()
  const store = useStore()
  const openEditor = useEditor()
  const done = task.status === 'done'
  const parent = data.tasks.find((t) => t.id === task.parentId)
  const project = data.projects.find((p) => p.id === task.projectId)
  const meta = [
    showVenture && ventureName(data, task.ventureId), parent && `Subtask of ${parent.title}`, project?.name,
    task.status !== 'todo' && !done && labelOf(TASK_STATUSES, task.status),
    task.priority !== 'medium' && `${labelOf(PRIORITIES, task.priority)} priority`, ...task.tags.map((t) => `#${t}`),
  ].filter(Boolean)
  return (
    <li className="flex items-start gap-3 py-2.5">
      <button
        type="button"
        aria-label={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
        aria-pressed={done}
        onClick={() => void store.update('tasks', task.id, { status: done ? 'todo' : 'done' })}
        className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border ${done ? 'border-forest bg-forest text-ivory' : 'border-brass'}`}
      >
        {done && <Check size={11} />}
      </button>
      <button type="button" onClick={() => openEditor({ collection: 'tasks', id: task.id })} className="min-w-0 flex-1 text-left">
        <span className={`block break-words ${done ? 'text-muted line-through' : ''}`}>{task.title}</span>
        {meta.length > 0 && <span className="block text-xs text-muted">{meta.join(' · ')}</span>}
      </button>
      {task.dueDate && (
        <span className={`shrink-0 text-xs ${!done && task.dueDate < today() ? 'font-medium text-red-800' : 'text-muted'}`}>
          {!done && task.dueDate < today() ? 'Overdue · ' : ''}{formatDay(task.dueDate)}
        </span>
      )}
    </li>
  )
}

type View = 'list' | 'table' | 'board' | 'calendar'

export function TaskBrowser({ ventureId, departmentId }: { ventureId?: string; departmentId?: string }) {
  const data = useData()
  const store = useStore()
  const openEditor = useEditor()
  const [view, setView] = useState<View>('list')
  const [text, setText] = useState('')
  const [venture, setVenture] = useState('all')
  const [status, setStatus] = useState('open')
  const [priority, setPriority] = useState('all')
  const [department, setDepartment] = useState('all')

  const scoped = data.tasks.filter(
    (t) => (ventureId === undefined ? isLive(data)(t) : t.ventureId === ventureId) && (!departmentId || t.departmentId === departmentId),
  )
  const q = text.trim().toLowerCase()
  const tasks = scoped
    .filter(
      (t) =>
        (venture === 'all' || t.ventureId === (venture === 'none' ? '' : venture)) &&
        // A board already separates statuses, so "open" keeps its Done column.
        (status === 'all' || (status === 'open' ? view === 'board' || t.status !== 'done' : t.status === status)) &&
        (priority === 'all' || t.priority === priority) &&
        (department === 'all' || t.departmentId === department) &&
        (!q || `${t.title} ${t.notes} ${t.tags.join(' ')}`.toLowerCase().includes(q)),
    )
    .sort(byUrgency)
  const showVenture = ventureId === undefined

  return (
    <div>
      <QuickAddTask ventureId={ventureId} departmentId={departmentId} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented label="Task view" value={view} onChange={setView} options={[['list', 'List'], ['table', 'Table'], ['board', 'Board'], ['calendar', 'Calendar']]} />
        <input type="search" aria-label="Filter tasks" placeholder="Filter…" className="input !w-40 !py-1" value={text} onChange={(e) => setText(e.target.value)} />
        {showVenture && <Select label="Venture" value={venture} onChange={setVenture} options={[['all', 'All ventures'], ['none', 'Portfolio only'], ...activeVentures(data).map((v) => [v.id, v.name] as const)]} />}
        {!departmentId && <Select label="Department" value={department} onChange={setDepartment} options={[['all', 'All departments'], ...DEPARTMENTS.map((d) => [d.id, d.name] as const)]} />}
        <Select label="Status" value={status} onChange={setStatus} options={[['open', 'Open tasks'], ['all', 'All statuses'], ...TASK_STATUSES]} />
        <Select label="Priority" value={priority} onChange={setPriority} options={[['all', 'Any priority'], ...PRIORITIES]} />
      </div>

      {view === 'calendar' ? (
        <CalendarMonth items={tasks.filter((t) => t.dueDate).map((t) => ({ id: t.id, collection: 'tasks', day: t.dueDate, title: t.title, ventureId: t.ventureId }))} />
      ) : !tasks.length ? (
        <Empty>{scoped.length ? 'No tasks match these filters.' : 'No tasks yet. Type one above and press Enter.'}</Empty>
      ) : view === 'list' ? (
        <ul className="rows">{tasks.map((t) => <TaskRow key={t.id} task={t} showVenture={showVenture} />)}</ul>
      ) : view === 'table' ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="eyebrow border-b border-mist">
              <tr>{['Task', ...(showVenture ? ['Venture'] : []), 'Status', 'Priority', 'Due'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-mist">
              {tasks.map((t) => (
                <tr key={t.id}>
                  <td className="px-3 py-2"><button type="button" className="text-left underline-offset-2 hover:underline" onClick={() => openEditor({ collection: 'tasks', id: t.id })}>{t.title}</button></td>
                  {showVenture && <td className="px-3 py-2 text-muted">{ventureName(data, t.ventureId)}</td>}
                  <td className="px-3 py-2"><Select label={`Status of ${t.title}`} value={t.status} options={TASK_STATUSES} onChange={(s) => void store.update('tasks', t.id, { status: s as Task['status'] })} /></td>
                  <td className="px-3 py-2">{labelOf(PRIORITIES, t.priority)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{formatDay(t.dueDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {TASK_STATUSES.map(([key, label]) => {
            const column = tasks.filter((t) => t.status === key)
            return (
              <div key={key} className="min-w-0 border-t-2 border-forest/70 pt-2">
                <h3 className="eyebrow mb-2">{label} · {column.length}</h3>
                <ul className="space-y-2">
                  {column.map((t) => (
                    <li key={t.id} className="card p-3">
                      <button type="button" className="block w-full text-left break-words" onClick={() => openEditor({ collection: 'tasks', id: t.id })}>{t.title}</button>
                      <p className="mt-1 text-xs text-muted">{[showVenture && ventureName(data, t.ventureId), formatDay(t.dueDate)].filter(Boolean).join(' · ')}</p>
                      <Select label={`Move ${t.title}`} className="mt-2 w-full !text-xs" value={t.status} options={TASK_STATUSES} onChange={(s) => void store.update('tasks', t.id, { status: s as Task['status'] })} />
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
