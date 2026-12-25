/**
 * Tracks when this browser last exported a backup. These are settings of the browser, not workspace
 * data, so they are kept in localStorage and never travel inside a backup file.
 */
export interface BackupPrefs { lastExport: string; snoozedUntil: string; everyDays: number }

export const INTERVALS: [string, string][] = [['1', 'Daily'], ['7', 'Weekly'], ['30', 'Every 30 days'], ['0', 'Never']]

const KEY = 'foundry:backup'
const DAY = 86_400_000
const FALLBACK: BackupPrefs = { lastExport: '', snoozedUntil: '', everyDays: 7 }
const listeners = new Set<() => void>()
let cache: { raw: string; prefs: BackupPrefs } = { raw: '', prefs: FALLBACK }

export function getPrefs(): BackupPrefs {
  let raw = ''
  try {
    raw = localStorage.getItem(KEY) ?? ''
  } catch {
    return cache.prefs
  }
  if (raw !== cache.raw) {
    let saved: Partial<BackupPrefs> = {}
    try {
      saved = JSON.parse(raw || '{}') ?? {}
    } catch {
      // A damaged value falls back to the defaults.
    }
    cache = { raw, prefs: { ...FALLBACK, ...saved } }
  }
  return cache.prefs
}

export function setPrefs(patch: Partial<BackupPrefs>) {
  const prefs = { ...getPrefs(), ...patch }
  const raw = JSON.stringify(prefs)
  try {
    localStorage.setItem(KEY, raw)
    cache = { raw, prefs }
  } catch {
    cache = { raw: cache.raw, prefs }
  }
  listeners.forEach((listener) => listener())
}

export function subscribePrefs(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export const markExported = (now = new Date()) => setPrefs({ lastExport: now.toISOString(), snoozedUntil: '' })
export const snooze = (now = new Date()) => setPrefs({ snoozedUntil: new Date(now.getTime() + DAY).toISOString() })

/** Due when something changed since the last export and the chosen interval has passed. */
export function backupDue(prefs: BackupPrefs, latestChange: string, now = new Date()) {
  if (!prefs.everyDays || !latestChange || prefs.snoozedUntil > now.toISOString()) return false
  if (!prefs.lastExport) return true
  return latestChange > prefs.lastExport && now.getTime() - Date.parse(prefs.lastExport) >= prefs.everyDays * DAY
}
