import { COLLECTIONS, emptySnapshot, normalize } from './schema'
import type { Snapshot } from './types'

export const BACKUP_VERSION = 2

export const createBackup = (data: Snapshot) =>
  JSON.stringify({ format: 'foundry-backup', version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data }, null, 2)

/** Validates a whole file before anything is written, so a bad file changes nothing. */
export const backupVersion = (text: string): number => Number(JSON.parse(text).version)

export function parseBackup(text: string): Snapshot {
  let file: { format?: unknown; version?: unknown; data?: Record<string, unknown> }
  try {
    file = JSON.parse(text)
  } catch {
    throw new Error('This file is not valid JSON.')
  }
  if (file?.format !== 'foundry-backup' || !file.data || typeof file.data !== 'object') {
    throw new Error('This is not a Foundry backup file.')
  }
  if (typeof file.version !== 'number' || file.version > BACKUP_VERSION) {
    throw new Error('This backup was made by a newer version of Foundry.')
  }
  const snapshot = emptySnapshot()
  for (const name of COLLECTIONS) {
    const list = file.data[name] ?? []
    if (!Array.isArray(list)) throw new Error(`"${name}" should be a list.`)
    ;(snapshot[name] as unknown[]) = list.map((record) => normalize(name, record))
  }
  return snapshot
}

export function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
