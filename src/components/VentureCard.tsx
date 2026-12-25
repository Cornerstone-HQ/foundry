import { Link } from 'react-router-dom'
import { STAGES, type Venture } from '../data/types'
import { useData } from './context'
import { labelOf } from './format'

export function VentureMark({ venture, size = 'h-10 w-10' }: { venture: Venture; size?: string }) {
  return venture.logo ? (
    <img src={venture.logo} alt="" className={`${size} shrink-0 rounded-sm object-contain`} />
  ) : (
    <span aria-hidden className={`${size} flex shrink-0 items-center justify-center rounded-sm font-serif text-lg text-ivory`} style={{ background: venture.accent }}>
      {venture.name.slice(0, 1).toUpperCase()}
    </span>
  )
}

export function VentureCard({ venture }: { venture: Venture }) {
  const open = useData().tasks.filter((t) => t.ventureId === venture.id && t.status !== 'done').length
  return (
    <Link to={`/v/${venture.id}`} className="card group flex min-w-0 flex-col overflow-hidden transition-colors hover:border-brass">
      {venture.cover ? <img src={venture.cover} alt="" className="h-24 w-full object-cover" /> : <span className="h-1" style={{ background: venture.accent }} />}
      <span className="flex flex-1 flex-col p-5">
        <span className="flex items-center gap-3">
          <VentureMark venture={venture} />
          <span className="min-w-0 font-serif text-2xl leading-tight break-words">{venture.name}</span>
        </span>
        <span className="mt-3 block text-xs font-medium text-ink/80">{venture.category || 'Uncategorized'}</span>
        <span className="mt-1.5 mb-4 line-clamp-3 text-muted">{venture.description || 'No description yet.'}</span>
        <span className="mt-auto flex justify-between gap-2 border-t border-mist pt-3 text-xs text-muted">
          <span>{venture.archivedAt ? 'Archived' : labelOf(STAGES, venture.stage)}</span>
          <span>{open} open {open === 1 ? 'task' : 'tasks'}</span>
        </span>
      </span>
    </Link>
  )
}
