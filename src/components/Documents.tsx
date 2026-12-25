import { FileText, Folder as FolderIcon, FolderPlus, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { DOC_KINDS, type Doc, type Folder } from '../data/types'
import { useData, useEditor } from './context'
import { formatDay, labelOf, toDay } from './format'
import { Button, Empty, Select } from './ui'

export function DocList({ docs, empty }: { docs: Doc[]; empty: string }) {
  const openEditor = useEditor()
  if (!docs.length) return <Empty>{empty}</Empty>
  return (
    <ul className="rows">
      {[...docs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((d) => (
        <li key={d.id}>
          <button type="button" className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-mist/50" onClick={() => openEditor({ collection: 'docs', id: d.id })}>
            <FileText size={15} strokeWidth={1.5} className="mt-0.5 shrink-0 text-brass" />
            <span className="min-w-0 flex-1">
              <span className="block break-words">{d.title}</span>
              <span className="line-clamp-1 block text-xs text-muted">{[labelOf(DOC_KINDS, d.kind), ...d.tags.map((t) => `#${t}`), d.body.slice(0, 90)].filter(Boolean).join(' · ')}</span>
            </span>
            <span className="shrink-0 text-xs text-muted">{formatDay(toDay(new Date(d.updatedAt)))}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function Documents({ ventureId }: { ventureId: string }) {
  const data = useData()
  const openEditor = useEditor()
  const [folderId, setFolderId] = useState('all')
  const [kind, setKind] = useState('all')
  const [text, setText] = useState('')
  const folders = data.folders.filter((f) => f.ventureId === ventureId)
  const current = folders.find((f) => f.id === folderId)
  const selected = current?.id ?? 'all'
  const q = text.trim().toLowerCase()
  const docs = data.docs.filter(
    (d) =>
      d.ventureId === ventureId && (selected === 'all' || d.folderId === selected) && (kind === 'all' || d.kind === kind) &&
      (!q || `${d.title} ${d.body} ${d.tags.join(' ')}`.toLowerCase().includes(q)),
  )

  const tree = (parentId: string, depth: number): [Folder, number][] =>
    folders.filter((f) => f.parentId === parentId).sort((a, b) => a.name.localeCompare(b.name)).flatMap((f) => [[f, depth] as [Folder, number], ...tree(f.id, depth + 1)])
  const item = (id: string, name: string, depth = 0) => (
    <button key={id} type="button" aria-pressed={selected === id} onClick={() => setFolderId(id)} style={{ paddingLeft: 8 + depth * 14 }} className={`flex w-full items-center gap-2 rounded-sm py-1.5 pr-2 text-left ${selected === id ? 'bg-mist' : 'hover:bg-mist/50'}`}>
      <FolderIcon size={14} strokeWidth={1.5} className="shrink-0 text-brass" /> <span className="truncate">{name}</span>
    </button>
  )

  return (
    <div className="grid gap-6 md:grid-cols-[13rem_minmax(0,1fr)]">
      <nav aria-label="Folders">
        {item('all', 'All documents')}
        {tree('', 0).map(([f, depth]) => item(f.id, f.name, depth))}
        <Button variant="quiet" className="mt-2" onClick={() => openEditor({ collection: 'folders', defaults: { ventureId, parentId: current?.id ?? '' }, onSaved: (f) => setFolderId(f.id) })}>
          <FolderPlus size={14} /> {current ? 'New subfolder' : 'New folder'}
        </Button>
        {current && <Button variant="quiet" onClick={() => openEditor({ collection: 'folders', id: current.id })}><Pencil size={13} /> Rename or delete</Button>}
      </nav>
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap gap-2">
          <input type="search" aria-label="Filter documents" placeholder="Filter…" className="input !w-44 !py-1" value={text} onChange={(e) => setText(e.target.value)} />
          <Select label="Document type" value={kind} onChange={setKind} options={[['all', 'All types'], ...DOC_KINDS]} />
          <span className="flex-1" />
          <Button variant="primary" onClick={() => openEditor({ collection: 'docs', defaults: { ventureId, folderId: current?.id ?? '' } })}><Plus size={14} /> Document</Button>
        </div>
        <DocList docs={docs} empty="No documents here yet. Create notes, meeting records, playbooks or policies and organize them in folders." />
      </div>
    </div>
  )
}
