import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useData, useEditor } from './context'
import { deadlines, formatDay, toDay, today, ventureName, type Deadline } from './format'
import { Button, Empty } from './ui'

/** `items` lets a filtered task list reuse the calendar; otherwise every dated record in scope is shown. */
export function CalendarMonth({ ventureId, items }: { ventureId?: string; items?: Deadline[] }) {
  const data = useData()
  const openEditor = useEditor()
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const all = items ?? deadlines(data, ventureId)
  const prefix = toDay(month).slice(0, 7)
  const inMonth = all.filter((d) => d.day.startsWith(prefix))
  const offset = (month.getDay() + 6) % 7
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [...Array(offset).fill(''), ...Array.from({ length }, (_, i) => `${prefix}-${String(i + 1).padStart(2, '0')}`)]
  while (cells.length % 7) cells.push('')
  const move = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1))

  const entry = (d: Deadline) => (
    <button key={`${d.id}${d.title}`} type="button" onClick={() => openEditor({ collection: d.collection, id: d.id })} className="block w-full truncate border-l-2 border-brass bg-ivory px-1.5 py-0.5 text-left text-xs hover:bg-mist" title={`${d.title} · ${ventureName(data, d.ventureId)}`}>
      {d.title}
    </button>
  )

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <h3 className="min-w-40 text-lg" aria-live="polite">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>
        <Button aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft size={14} /></Button>
        <Button aria-label="Next month" onClick={() => move(1)}><ChevronRight size={14} /></Button>
        <Button onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>Today</Button>
      </div>
      <div className="hidden grid-cols-7 gap-px border border-mist bg-mist sm:grid">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="eyebrow bg-ivory px-2 py-1">{d}</div>)}
        {cells.map((day, i) => (
          <div key={day || i} className="min-h-24 min-w-0 space-y-1 bg-paper p-1">
            {day && (
              <>
                <span className={`inline-block px-1 text-xs ${day === today() ? 'rounded-sm bg-forest text-ivory' : 'text-muted'}`}>{Number(day.slice(8))}</span>
                {inMonth.filter((d) => d.day === day).map(entry)}
              </>
            )}
          </div>
        ))}
      </div>
      {/* Narrow screens get an agenda, which stays readable. */}
      <ul className="rows sm:hidden">
        {inMonth.map((d) => (
          <li key={`${d.id}${d.title}`} className="py-2"><span className="text-xs text-muted">{formatDay(d.day)}</span>{entry(d)}</li>
        ))}
      </ul>
      {!inMonth.length && <Empty>Nothing is dated this month. Tasks, projects, milestones and goals with a date appear here.</Empty>}
    </div>
  )
}
