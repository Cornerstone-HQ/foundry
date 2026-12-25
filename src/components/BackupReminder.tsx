import { useSyncExternalStore } from 'react'
import { createBackup, download } from '../data/backup'
import { backupDue, getPrefs, markExported, snooze, subscribePrefs } from '../data/reminder'
import type { Snapshot } from '../data/types'
import { useData } from './context'
import { formatDay, toDay, today } from './format'
import { Button } from './ui'

export const useBackupPrefs = () => useSyncExternalStore(subscribePrefs, getPrefs)

export function exportBackup(data: Snapshot) {
  download(`foundry-backup-${today()}.json`, createBackup(data))
  markExported()
}

export function BackupReminder() {
  const data = useData()
  const prefs = useBackupPrefs()
  // Every change, including deletions, leaves an activity entry.
  const latest = data.activity.reduce((max, a) => (a.createdAt > max ? a.createdAt : max), '')
  if (!backupDue(prefs, latest)) return null
  return (
    <div role="region" aria-label="Backup reminder" className="flex flex-wrap items-center gap-2 border-b border-brass/50 bg-brass/15 px-4 py-2 sm:px-8">
      <p className="mr-auto">
        {prefs.lastExport ? `You have changes since your last backup on ${formatDay(toDay(new Date(prefs.lastExport)))}.` : 'This workspace has not been backed up from this browser.'}
      </p>
      <Button variant="primary" onClick={() => exportBackup(data)}>Export backup</Button>
      <Button variant="quiet" onClick={() => snooze()}>Remind me tomorrow</Button>
    </div>
  )
}
