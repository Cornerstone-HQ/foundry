import { useState, type ChangeEvent } from 'react'
import { createBackup, download, parseBackup } from '../data/backup'
import type { Snapshot } from '../data/types'
import { useData, useStore } from '../components/context'
import { today } from '../components/format'
import { Button, ConfirmButton, PageHeader, Section } from '../components/ui'

export function Settings() {
  const data = useData()
  const store = useStore()
  const [pending, setPending] = useState<{ name: string; data: Snapshot }>()
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)

  const report = (text: string, bad = false) => { setMessage(text); setFailed(bad) }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setPending(undefined)
    try {
      setPending({ name: file.name, data: parseBackup(await file.text()) })
      report('')
    } catch (reason) {
      report(reason instanceof Error ? reason.message : 'Could not read the file.', true)
    }
  }

  async function apply(mode: 'merge' | 'replace') {
    if (!pending) return
    try {
      await store.importData(pending.data, mode)
      report(`Imported ${pending.name}.`)
      setPending(undefined)
    } catch {
      report('Import failed. Your workspace was not changed.', true)
    }
  }

  return (
    <>
      <PageHeader title="Backup & data" />
      <Section title="Where your data lives">
        <p className="max-w-2xl text-muted">Everything is stored in this browser on this device (IndexedDB). There is no account, no cloud copy and no synchronization. Clearing site data, using private browsing or switching devices means the workspace is not there. It is not encrypted, so it is not the place for confidential customer records, sensitive financial documents or passwords.</p>
      </Section>
      <Section title="Export">
        <p className="mb-3 max-w-2xl text-muted">Download the whole workspace as a JSON file. Keep it somewhere private, since it contains everything you have entered.</p>
        <Button variant="primary" onClick={() => download(`foundry-backup-${today()}.json`, createBackup(data))}>Export backup</Button>
      </Section>
      <Section title="Import">
        <label className="block">
          <span className="eyebrow mb-1.5 block">Foundry JSON file</span>
          <input type="file" accept="application/json,.json" onChange={choose} />
        </label>
        {pending && (
          <div className="card mt-4 p-4">
            <p>
              <strong className="font-medium">{pending.name}</strong> contains {pending.data.ventures.length} ventures, {pending.data.tasks.length} tasks, {pending.data.docs.length} documents and {pending.data.ideas.length} ideas.
            </p>
            <p className="mt-1 text-muted">Merge adds the file to your workspace and overwrites records that have the same ID. Replace removes everything currently here first.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => void apply('merge')}>Merge into workspace</Button>
              <ConfirmButton label="Replace workspace" confirmLabel="Confirm: erase and replace" onConfirm={() => void apply('replace')} />
              <Button onClick={() => setPending(undefined)}>Cancel</Button>
            </div>
          </div>
        )}
        {message && <p role={failed ? 'alert' : 'status'} className={`mt-3 ${failed ? 'text-red-800' : ''}`}>{message}</p>}
      </Section>
    </>
  )
}
