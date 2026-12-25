import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { STAGES, type Venture } from '../data/types'
import { useData, useEditor, useStore } from '../components/context'
import { labelOf } from '../components/format'
import { Button, Empty, PageHeader, Segmented, Select } from '../components/ui'
import { VentureCard, VentureMark } from '../components/VentureCard'

export function Ventures() {
  const data = useData()
  const store = useStore()
  const openEditor = useEditor()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const view = (['list', 'board'].includes(params.get('view') ?? '') ? params.get('view') : 'gallery') as 'gallery' | 'list' | 'board'
  const [text, setText] = useState('')
  const [show, setShow] = useState<'active' | 'archived'>('active')
  const [dragOver, setDragOver] = useState('')
  const q = text.trim().toLowerCase()
  const ventures = data.ventures
    .filter((v) => Boolean(v.archivedAt) === (show === 'archived') && `${v.name} ${v.category} ${v.description}`.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name))
  const newVenture = () => openEditor({ collection: 'ventures', onSaved: (v) => navigate(`/v/${v.id}`) })
  const stageSelect = (v: Venture) => (
    <Select label={`Stage of ${v.name}`} className="!text-xs" value={v.stage} options={STAGES} onChange={(stage) => void store.update('ventures', v.id, { stage: stage as Venture['stage'] })} />
  )

  return (
    <>
      <PageHeader title="Ventures" lead="Your portfolio and where each business sits in its lifecycle." actions={<Button variant="primary" onClick={newVenture}><Plus size={14} /> Venture</Button>} />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Segmented label="Portfolio view" value={view} onChange={(v) => setParams({ view: v }, { replace: true })} options={[['gallery', 'Gallery'], ['list', 'List'], ['board', 'Lifecycle board']]} />
        <input type="search" aria-label="Filter ventures" placeholder="Filter…" className="input !w-44 !py-1" value={text} onChange={(e) => setText(e.target.value)} />
        <Segmented label="Archive filter" value={show} onChange={setShow} options={[['active', 'Active'], ['archived', 'Archived']]} />
      </div>

      {!ventures.length ? (
        <Empty>{q ? 'No ventures match.' : show === 'archived' ? 'Nothing is archived. Archiving keeps a venture and its records out of active views.' : 'No active ventures yet.'}</Empty>
      ) : view === 'gallery' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{ventures.map((v) => <VentureCard key={v.id} venture={v} />)}</div>
      ) : view === 'list' ? (
        <ul className="rows">
          {ventures.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center gap-3 py-3">
              <VentureMark venture={v} size="h-8 w-8" />
              <Link to={`/v/${v.id}`} className="min-w-40 flex-1">
                <span className="block font-serif text-lg">{v.name}</span>
                <span className="text-xs text-muted">{v.category}</span>
              </Link>
              {stageSelect(v)}
              <Button onClick={() => openEditor({ collection: 'ventures', id: v.id })} aria-label={`Edit ${v.name}`}>Edit</Button>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <p className="mb-3 text-xs text-muted">Drag a venture to another stage, or use its menu.</p>
          <div className="flex gap-3 overflow-x-auto pb-3">
            {STAGES.map(([key]) => (
              <div
                key={key}
                onDragOver={(e) => { e.preventDefault(); setDragOver(key) }}
                onDragLeave={() => setDragOver('')}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragOver('')
                  const id = e.dataTransfer.getData('text/plain')
                  if (ventures.some((v) => v.id === id)) void store.update('ventures', id, { stage: key })
                }}
                className={`w-52 shrink-0 border-t-2 pt-2 ${dragOver === key ? 'border-brass bg-mist/50' : 'border-forest/70'}`}
              >
                <h2 className="eyebrow mb-2 !font-sans">{labelOf(STAGES, key)}</h2>
                <ul className="min-h-24 space-y-2">
                  {ventures.filter((v) => v.stage === key).map((v) => (
                    <li key={v.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', v.id)} className="card cursor-grab border-l-2 p-3" style={{ borderLeftColor: v.accent }}>
                      <Link to={`/v/${v.id}`} className="block font-serif text-lg break-words">{v.name}</Link>
                      <div className="mt-2">{stageSelect(v)}</div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  )
}
