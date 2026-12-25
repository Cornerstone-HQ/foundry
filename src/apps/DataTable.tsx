import { useState, type ReactNode } from 'react'
import { Empty, Select } from '../components/ui'

export interface Column<T> { label: string; cell: (row: T) => ReactNode; right?: boolean }
export interface Filter<T> { label: string; options: readonly (readonly [string, string])[]; value: (row: T) => string }

/** A searchable, filterable table. The first column opens the record. */
export function DataTable<T extends { id: string }>({ rows, columns, filters = [], text, onOpen, empty }: {
  rows: T[]
  columns: Column<T>[]
  filters?: Filter<T>[]
  text: (row: T) => string
  onOpen: (row: T) => void
  empty: string
}) {
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<Record<string, string>>({})
  if (!rows.length) return <Empty>{empty}</Empty>
  const q = query.trim().toLowerCase()
  const shown = rows.filter((r) => text(r).toLowerCase().includes(q) && filters.every((f) => !chosen[f.label] || f.value(r) === chosen[f.label]))
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2">
        <input type="search" aria-label="Search records" placeholder="Search…" className="input !w-48 !py-1" value={query} onChange={(e) => setQuery(e.target.value)} />
        {filters.map((f) => (
          <Select key={f.label} label={f.label} value={chosen[f.label] ?? ''} options={[['', `${f.label}: all`], ...f.options]} onChange={(v) => setChosen({ ...chosen, [f.label]: v })} />
        ))}
      </div>
      {!shown.length ? (
        <Empty>No records match.</Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead className="eyebrow border-b border-mist">
              <tr>{columns.map((c) => <th key={c.label} className={`px-3 py-2 font-medium ${c.right ? 'text-right' : ''}`}>{c.label}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-mist">
              {shown.map((row) => (
                <tr key={row.id} className="align-top">
                  {columns.map((c, i) => (
                    <td key={c.label} className={`px-3 py-2 ${c.right ? 'text-right tabular-nums' : ''}`}>
                      {i === 0 ? <button type="button" className="text-left break-words underline-offset-2 hover:underline" onClick={() => onOpen(row)}>{c.cell(row)}</button> : c.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="rows mb-8">
      {items.map(([label, value]) => (
        <div key={label} className="grid gap-1 py-2 sm:grid-cols-[13rem_minmax(0,1fr)]">
          <dt className="eyebrow pt-0.5">{label}</dt>
          <dd className="break-words whitespace-pre-wrap">{value || <span className="text-muted">Not recorded</span>}</dd>
        </div>
      ))}
    </dl>
  )
}
