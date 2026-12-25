// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, expect, it } from 'vitest'
import { App } from '../src/App'
import { indexedDbAdapter } from '../src/data/storage'
import { createStore } from '../src/data/store'

beforeAll(() => {
  // jsdom does not implement modal dialogs.
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  window.scrollTo = () => {}
})
afterEach(cleanup)

const dialog = () => within(screen.getByRole('dialog'))
const main = () => within(screen.getByRole('main'))
const nav = (name: string) => within(screen.getByRole('navigation', { name: /sections$/ })).getByRole('link', { name })

it('covers the main workflows and keeps the data after a restart', async () => {
  localStorage.clear()
  const user = userEvent.setup()
  const store = createStore(indexedDbAdapter('app'))
  await store.reload()
  const app = render(<App store={store} />)

  // Venture
  await user.click(screen.getByRole('button', { name: 'Create a venture' }))
  await user.type(dialog().getByLabelText(/^Name/), 'Northwind')
  await user.selectOptions(dialog().getByLabelText('Blueprint'), 'software')
  await user.click(dialog().getByRole('button', { name: 'Create venture' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Northwind' })).toBeTruthy()

  // Backup reminder: shows after a change, clears on export
  URL.createObjectURL = () => 'blob:test'
  URL.revokeObjectURL = () => {}
  HTMLAnchorElement.prototype.click = () => {}
  const reminder = screen.getByRole('region', { name: 'Backup reminder' })
  await user.click(within(reminder).getByRole('button', { name: 'Export backup' }))
  expect(screen.queryByRole('region', { name: 'Backup reminder' })).toBeNull()

  // Stage and task
  await user.selectOptions(screen.getByLabelText('Lifecycle stage'), 'beta')
  await user.type(screen.getByLabelText('New task title'), 'Interview users{Enter}')
  expect(await screen.findByRole('button', { name: 'Complete Interview users' })).toBeTruthy()

  // Project
  await user.click(nav('Projects'))
  await user.click(main().getByRole('button', { name: 'Project' }))
  await user.type(dialog().getByLabelText(/^Name/), 'First release')
  await user.click(dialog().getByRole('button', { name: 'Create project' }))
  expect(await screen.findByText('First release')).toBeTruthy()

  // Note
  await user.click(nav('Knowledge base'))
  await user.click(main().getByRole('button', { name: 'Document' }))
  await user.type(dialog().getByLabelText(/^Title/), 'Kickoff')
  await user.type(dialog().getByLabelText('Content'), 'We agreed the scope.')
  await user.click(dialog().getByRole('button', { name: 'Create document' }))
  expect(await screen.findByText('Kickoff')).toBeTruthy()

  // Competitor
  await user.click(nav('Research & Intelligence'))
  await user.click(screen.getByRole('button', { name: 'Add competitor' }))
  await user.type(dialog().getByLabelText(/^Competitor/), 'Contoso')
  await user.click(dialog().getByRole('button', { name: 'Create competitor' }))
  expect(await screen.findByText('Contoso')).toBeTruthy()

  // The same task shows at portfolio level
  await user.click(nav('Back to Headquarters'))
  await user.click(nav('Tasks'))
  expect(await screen.findByRole('button', { name: 'Complete Interview users' })).toBeTruthy()
  expect(store.getState().data.tasks).toHaveLength(1)

  // Idea, then convert it
  await user.click(nav('Idea incubator'))
  await user.click(main().getByRole('button', { name: 'Idea' }))
  await user.type(dialog().getByLabelText(/^Idea name/), 'Fabrikam')
  await user.click(dialog().getByRole('button', { name: 'Create idea' }))
  await user.click(await screen.findByRole('button', { name: /Convert to venture/ }))
  await user.click(dialog().getByRole('button', { name: 'Create venture' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Fabrikam' })).toBeTruthy()

  // Edit and archive
  await user.click(screen.getByRole('button', { name: 'Edit venture' }))
  await user.type(dialog().getByLabelText('Category'), 'Retail')
  await user.click(dialog().getByRole('button', { name: 'Save changes' }))
  await user.click(screen.getByRole('button', { name: 'Archive' }))
  await user.click(screen.getByRole('button', { name: 'Confirm archive' }))
  expect(await screen.findByText(/This venture is archived/)).toBeTruthy()

  // Restart from storage
  app.unmount()
  const restarted = createStore(indexedDbAdapter('app'))
  await restarted.reload()
  const { data } = restarted.getState()
  expect(data.ventures.find((v) => v.name === 'Northwind')?.stage).toBe('beta')
  expect(data.ventures.find((v) => v.name === 'Fabrikam')).toMatchObject({ category: 'Retail' })
  expect(data.ventures.find((v) => v.name === 'Fabrikam')?.archivedAt).toBeTruthy()
  expect([data.tasks.length, data.projects.length, data.competitors.length, data.ideas.length]).toEqual([1, 1, 1, 1])
}, 30000)
