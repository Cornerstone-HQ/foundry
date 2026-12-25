import { ArrowRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BLUEPRINTS } from '../data/blueprints'
import { DIFFICULTIES, type Idea } from '../data/types'
import { useData, useEditor } from '../components/context'
import { labelOf, ventureName } from '../components/format'
import { Button, Empty, PageHeader } from '../components/ui'

export function Ideas() {
  const data = useData()
  const openEditor = useEditor()
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const q = text.trim().toLowerCase()
  const ideas = data.ideas
    .filter((i) => `${i.name} ${i.description} ${i.problem} ${i.targetCustomer}`.toLowerCase().includes(q))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const convert = (idea: Idea) =>
    openEditor({
      collection: 'ventures',
      ideaId: idea.id,
      defaults: { name: idea.name, description: idea.description, uvp: idea.uvp, businessModel: idea.monetization, blueprint: 'general', departments: BLUEPRINTS[0].departments },
      onSaved: (v) => navigate(`/v/${v.id}`),
    })

  return (
    <>
      <PageHeader title="Idea incubator" lead="Document possibilities without setting up a company. Convert one when it earns it." actions={<Button variant="primary" onClick={() => openEditor({ collection: 'ideas' })}><Plus size={14} /> Idea</Button>} />
      {data.ideas.length > 0 && <input type="search" aria-label="Filter ideas" placeholder="Filter…" className="input mb-4 !w-56 !py-1" value={text} onChange={(e) => setText(e.target.value)} />}
      {!ideas.length ? (
        <Empty>{data.ideas.length ? 'No ideas match.' : 'No ideas yet. Capture the problem, who has it and how it might earn money. The rest can wait.'}</Empty>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {ideas.map((idea) => (
            <li key={idea.id} className="card flex min-w-0 flex-col p-5">
              <h2 className="text-2xl break-words">{idea.name}</h2>
              <p className="mt-1 line-clamp-3 text-muted">{idea.description || idea.problem || 'No description yet.'}</p>
              <p className="eyebrow mt-3">Difficulty: {labelOf(DIFFICULTIES, idea.difficulty)}</p>
              {idea.nextSteps && <p className="mt-2 line-clamp-2"><span className="text-muted">Next: </span>{idea.nextSteps}</p>}
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                <Button onClick={() => openEditor({ collection: 'ideas', id: idea.id })}>Open</Button>
                {idea.ventureId && data.ventures.some((v) => v.id === idea.ventureId) ? (
                  <Link className="text-xs underline" to={`/v/${idea.ventureId}`}>Now the venture {ventureName(data, idea.ventureId)}</Link>
                ) : (
                  <Button variant="primary" onClick={() => convert(idea)}>Convert to venture <ArrowRight size={13} /></Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
