import { Link } from 'react-router-dom'
import { useData, useEditor } from './context'
import { deadlines, formatDay, isLive, today, ventureName } from './format'
import { Empty } from './ui'

export function DeadlineList({ ventureId, limit = 6 }: { ventureId?: string; limit?: number }) {
  const data = useData()
  const openEditor = useEditor()
  const items = deadlines(data, ventureId)
  if (!items.length) return <Empty>No deadlines. Give a task, project, milestone or goal a date and it appears here.</Empty>
  return (
    <ul className="rows">
      {items.slice(0, limit).map((d) => (
        <li key={`${d.id}${d.title}`}>
          <button type="button" className="flex w-full gap-3 py-2 text-left hover:bg-mist/50" onClick={() => openEditor({ collection: d.collection, id: d.id })}>
            <span className={`w-24 shrink-0 text-xs ${d.day < today() ? 'font-medium text-red-800' : 'text-muted'}`}>{formatDay(d.day)}{d.day < today() && ' · overdue'}</span>
            <span className="min-w-0 flex-1 break-words">{d.title}</span>
            {ventureId === undefined && <span className="shrink-0 text-xs text-muted">{ventureName(data, d.ventureId)}</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}

export function ActivityList({ ventureId, limit = 8 }: { ventureId?: string; limit?: number }) {
  const data = useData()
  const items = data.activity
    .filter((a) => (ventureId === undefined ? isLive(data)(a) : a.ventureId === ventureId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
  if (!items.length) return <Empty>Changes you make are listed here.</Empty>
  return (
    <ul className="rows">
      {items.map((a) => (
        <li key={a.id} className="py-2">
          <span className="block break-words">{a.summary}</span>
          <span className="text-xs text-muted">
            {new Date(a.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
            {ventureId === undefined && a.ventureId && <> · <Link className="underline" to={`/v/${a.ventureId}`}>{ventureName(data, a.ventureId)}</Link></>}
          </span>
        </li>
      ))}
    </ul>
  )
}
