import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData, useEditor } from './context'
import { search, type Hit } from './search'
import { Modal } from './ui'

export function SearchDialog({ onClose }: { onClose: () => void }) {
  const data = useData()
  const navigate = useNavigate()
  const openEditor = useEditor()
  const [query, setQuery] = useState('')
  const hits = search(data, query)

  function open(hit: Hit) {
    onClose()
    if (hit.collection === 'ventures') return navigate(`/v/${hit.id}`)
    if (hit.collection === 'ideas') navigate('/ideas')
    else if (hit.ventureId) navigate(`/v/${hit.ventureId}`)
    openEditor({ collection: hit.collection, id: hit.id })
  }

  return (
    <Modal title="Search" onClose={onClose}>
      <input autoFocus type="search" aria-label="Search everything" placeholder="Search ventures, tasks, documents, ideas…" className="input" value={query} onChange={(e) => setQuery(e.target.value)} />
      {query.trim() && !hits.length && <p className="mt-4 text-muted">Nothing matches “{query}”.</p>}
      {hits.length > 0 && (
        <ul className="rows mt-4">
          {hits.slice(0, 50).map((hit) => (
            <li key={hit.id}>
              <button type="button" className="w-full py-2 text-left hover:bg-mist/50" onClick={() => open(hit)}>
                <span className="block break-words">{hit.title}</span>
                <span className="text-xs text-muted">{hit.type} · {hit.where}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {hits.length > 50 && <p className="mt-2 text-xs text-muted">Showing 50 of {hits.length}. Add words to narrow the results.</p>}
    </Modal>
  )
}
