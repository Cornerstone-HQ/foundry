import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { useEditor, type EditorRequest } from './context'
import { NOUNS } from './fields'
import { Button, Empty, Section } from './ui'

/** A titled list of one record type with create and edit wired up. */
export function Records<T extends { id: string }>({ title, collection, items, defaults, empty, render, addLabel }: {
  title: string
  collection: EditorRequest['collection']
  items: T[]
  defaults: Record<string, unknown>
  empty: string
  render: (item: T) => ReactNode
  addLabel?: string
}) {
  const openEditor = useEditor()
  return (
    <Section title={title} actions={<Button onClick={() => openEditor({ collection, defaults })}><Plus size={14} /> {addLabel ?? `Add ${NOUNS[collection]}`}</Button>}>
      {!items.length ? (
        <Empty>{empty}</Empty>
      ) : (
        <ul className="rows">
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" className="block w-full py-2.5 text-left break-words hover:bg-mist/50" onClick={() => openEditor({ collection, id: item.id })}>
                {render(item)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
