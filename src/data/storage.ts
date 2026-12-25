import { COLLECTIONS, emptySnapshot, normalize } from './schema'
import type { CollectionName, Snapshot } from './types'

export type Operation =
  | { type: 'put'; collection: CollectionName; record: { id: string } }
  | { type: 'delete'; collection: CollectionName; id: string }

/**
 * The persistence boundary. A hosted backend replaces IndexedDB by implementing these two methods;
 * nothing above this file knows where records live.
 */
export interface StorageAdapter {
  load(): Promise<Snapshot>
  /** Applies every operation, or none of them. */
  commit(operations: Operation[]): Promise<void>
}

// Version 2 added application stores. Upgrades only ever create stores; existing records are untouched.
const DB_VERSION = 2

export function indexedDbAdapter(dbName = 'foundry'): StorageAdapter {
  let opening: Promise<IDBDatabase> | undefined
  const open = () =>
    (opening ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(dbName, DB_VERSION)
      request.onupgradeneeded = () => {
        for (const name of COLLECTIONS) {
          if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name, { keyPath: 'id' })
        }
      }
      request.onsuccess = () => {
        // Let a newer version of the app upgrade the database from another tab.
        request.result.onversionchange = () => request.result.close()
        resolve(request.result)
      }
      request.onerror = () => reject(request.error)
    }))

  return {
    async load() {
      const db = await open()
      const snapshot = emptySnapshot()
      const tx = db.transaction(COLLECTIONS, 'readonly')
      await Promise.all(
        COLLECTIONS.map(
          (name) =>
            new Promise<void>((resolve, reject) => {
              const request = tx.objectStore(name).getAll()
              request.onsuccess = () => {
                ;(snapshot[name] as unknown[]) = request.result.map((record) => normalize(name, record))
                resolve()
              }
              request.onerror = () => reject(request.error)
            }),
        ),
      )
      return snapshot
    },
    async commit(operations) {
      if (!operations.length) return
      const db = await open()
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([...new Set(operations.map((op) => op.collection))], 'readwrite')
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
        tx.onabort = () => reject(tx.error)
        for (const op of operations) {
          const store = tx.objectStore(op.collection)
          if (op.type === 'put') store.put(op.record)
          else store.delete(op.id)
        }
      })
    },
  }
}
