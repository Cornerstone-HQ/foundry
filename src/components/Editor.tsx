import { useState, type FormEvent } from 'react'
import { appInitialValues, deriveValues } from '../apps/fields'
import { BLUEPRINTS } from '../data/blueprints'
import { DEFAULTS, isWebUrl } from '../data/schema'
import type { CollectionName, Collections } from '../data/types'
import { useData, useStore, type EditorRequest } from './context'
import { fieldsFor, initialValues, NOUNS, validate, type Field, type Values } from './fields'
import { readImage } from './images'
import { Button, ConfirmButton, Modal } from './ui'

const CASCADES = new Set(['engagements', 'estimates', 'clearances'])

export function Editor({ request, onClose }: { request: EditorRequest; onClose: () => void }) {
  const data = useData()
  const store = useStore()
  const { collection, id, ideaId } = request
  const existing = id ? (data[collection] as { id: string }[]).find((r) => r.id === id) : undefined
  const [values, setValues] = useState<Values>(() => ({
    // A new form starts from the record's defaults, so what it shows is what gets saved.
    ...(id ? {} : DEFAULTS[collection]), ...initialValues(collection), ...appInitialValues(collection, String(request.defaults?.ventureId ?? ''), data), ...request.defaults, ...existing,
  }))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const fields = fieldsFor(collection, values, data, !id)
  const noun = NOUNS[collection]

  if (id && !existing) return null

  const change = (key: string, value: unknown) =>
    setValues((previous) => {
      const next = { ...previous, [key]: value }
      // Projects, folders and the like belong to one venture, so moving a record drops them.
      if (key === 'ventureId') Object.assign(next, { projectId: '', milestoneId: '', parentId: '', folderId: '', linked: [], appId: '', recordRef: '' })
      if (key === 'blueprint') next.departments = BLUEPRINTS.find((b) => b.id === value)?.departments ?? []
      return deriveValues(collection, key, next, data)
    })

  async function submit(event: FormEvent) {
    event.preventDefault()
    const problem = validate(fields, values)
    if (problem) return setError(problem)
    setBusy(true)
    try {
      const name = collection as CollectionName
      const patch = values as Partial<Collections[CollectionName]>
      const saved = ideaId ? await store.convertIdea(ideaId, values) : id ? await store.update(name, id, patch) : await store.create(name, patch)
      onClose()
      request.onSaved?.(saved)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save.')
      setBusy(false)
    }
  }

  return (
    <Modal title={ideaId ? 'Convert idea to venture' : `${id ? 'Edit' : 'New'} ${noun}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <div key={field.key} className={field.half ? '' : 'sm:col-span-2'}>
              <FieldInput field={field} value={values[field.key]} onChange={(v) => change(field.key, v)} onError={setError} />
            </div>
          ))}
        </div>
        {error && <p role="alert" className="mt-4 text-red-800">{error}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Button type="submit" variant="primary" disabled={busy}>{id ? 'Save changes' : `Create ${noun}`}</Button>
          <Button onClick={onClose}>Cancel</Button>
          <span className="flex-1" />
          {id && collection !== 'ventures' && (
            <ConfirmButton
              label="Delete"
              confirmLabel={collection === 'tasks' && data.tasks.some((t) => t.parentId === id) ? 'Delete task and subtasks' : CASCADES.has(collection) ? `Delete ${noun} and its entries` : 'Confirm delete'}
              onConfirm={() => void store.remove(collection, id).then(onClose)}
            />
          )}
        </div>
      </form>
    </Modal>
  )
}

function FieldInput({ field, value, onChange, onError }: { field: Field; value: unknown; onChange: (v: unknown) => void; onError: (message: string) => void }) {
  const { type = 'text', label, hint, options = [] } = field
  const id = `field-${field.key}`
  const text = String(value ?? '')

  if (type === 'checkbox')
    return (
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} /> {label}
      </label>
    )

  if (type === 'multicheck') {
    const selected = Array.isArray(value) ? (value as string[]) : []
    return (
      <fieldset>
        <legend className="eyebrow mb-2">{label}</legend>
        <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
          {!options.length && <span className="text-muted">None recorded yet</span>}
          {options.map(([key, name]) => (
            <label key={key} className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={selected.includes(key)}
                onChange={(e) => onChange(e.target.checked ? [...selected, key] : selected.filter((k) => k !== key))}
              />
              {name}
            </label>
          ))}
        </div>
      </fieldset>
    )
  }

  if (type === 'image')
    return (
      <div>
        <label htmlFor={id} className="eyebrow mb-1.5 block">{label}</label>
        {text && <img src={text} alt="" className="mb-2 h-16 max-w-full rounded-sm border border-mist object-contain" />}
        <input
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="block w-full text-xs"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) readImage(file, field.key === 'cover' ? 1400 : 256).then(onChange, (r: Error) => onError(r.message))
          }}
        />
        {text && <Button variant="quiet" className="mt-1" onClick={() => onChange('')}>Remove {label.toLowerCase()}</Button>}
      </div>
    )

  return (
    <div>
      <label htmlFor={id} className="eyebrow mb-1.5 block">
        {label}
        {field.required && <span aria-hidden> *</span>}
      </label>
      {type === 'textarea' ? (
        <textarea id={id} className="input" rows={field.rows} value={text} onChange={(e) => onChange(e.target.value)} />
      ) : type === 'select' ? (
        <select id={id} className="input" value={text} onChange={(e) => onChange(e.target.value)}>
          {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select>
      ) : type === 'tags' ? (
        <TagsInput id={id} value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} />
      ) : type === 'color' ? (
        <input id={id} type="color" className="h-9 w-20 rounded-sm border border-mist bg-white" value={text || '#263c36'} onChange={(e) => onChange(e.target.value)} />
      ) : type === 'number' ? (
        <input id={id} type="number" min="0" step="0.01" className="input" value={value ? text : ''} onChange={(e) => onChange(Number(e.target.value) || 0)} />
      ) : (
        <input id={id} type={type} required={field.required} className="input" value={text} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {type === 'url' && isWebUrl(text) && <a className="mt-1 inline-block text-xs underline" href={text} target="_blank" rel="noreferrer">Open link</a>}
    </div>
  )
}

function TagsInput({ id, value, onChange }: { id: string; value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(value.join(', '))
  return (
    <input
      id={id}
      className="input"
      value={text}
      onChange={(e) => {
        setText(e.target.value)
        onChange([...new Set(e.target.value.split(',').map((t) => t.trim()).filter(Boolean))])
      }}
    />
  )
}
