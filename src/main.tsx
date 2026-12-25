import '@fontsource-variable/inter'
import '@fontsource-variable/newsreader'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { indexedDbAdapter } from './data/storage'
import { createStore } from './data/store'
import './index.css'

// Other open tabs reload after a write, so they do not overwrite newer data with stale copies.
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('foundry') : undefined
const store = createStore(indexedDbAdapter(), () => channel?.postMessage('changed'))
if (channel) channel.onmessage = () => void store.reload()

void store.reload()
void navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App store={store} />
  </StrictMode>,
)
