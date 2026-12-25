import { createContext, useContext, useSyncExternalStore } from 'react'
import type { Store } from '../data/store'
import type { CollectionName, Collections } from '../data/types'

export interface EditorRequest {
  collection: Exclude<CollectionName, 'activity'>
  id?: string
  defaults?: Record<string, unknown>
  /** Set when a new venture is being created from an idea. */
  ideaId?: string
  onSaved?: (record: Collections[CollectionName]) => void
}

export const StoreContext = createContext<Store | null>(null)
export const EditorContext = createContext<(request: EditorRequest) => void>(() => {})

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('StoreContext is missing')
  return store
}

export function useAppState() {
  const store = useStore()
  return useSyncExternalStore(store.subscribe, store.getState)
}

export const useData = () => useAppState().data
export const useEditor = () => useContext(EditorContext)
