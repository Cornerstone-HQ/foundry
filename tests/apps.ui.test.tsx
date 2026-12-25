// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, expect, it } from 'vitest'
import { App } from '../src/App'
import { indexedDbAdapter } from '../src/data/storage'
import { createStore } from '../src/data/store'

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  window.scrollTo = () => {}
})
afterEach(cleanup)

const dialog = () => within(screen.getByRole('dialog'))
const main = () => within(screen.getByRole('main'))
const user = userEvent.setup()
const click = (name: string | RegExp) => user.click(main().getByRole('button', { name }))
const tab = (name: string) => user.click(within(screen.getByRole('navigation', { name: /^(Clearance|Commission) sections$/ })).getByRole('link', { name }))
const fill = (label: string | RegExp, value: string) => user.type(dialog().getByLabelText(label), value)
const save = async () => {
  await user.click(dialog().getByRole('button', { name: /^(Create|Save)/ }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
}

it('activates both applications and completes their workflows', async () => {
  localStorage.clear()
  const store = createStore(indexedDbAdapter('apps-ui'))
  await store.reload()
  const venture = await store.create('ventures', { name: 'Northwind', departments: ['legal'] })
  const project = await store.create('projects', { name: 'Catalogue', ventureId: venture.id })
  location.hash = `#/v/${venture.id}/apps`
  render(<App store={store} />)

  await click('Enable Clearance')
  await click('Enable Commission')
  const sidebar = () => within(screen.getByRole('navigation', { name: 'Northwind sections' }))

  // Clearance: asset, checklist from the linked project, reminder
  await user.click(sidebar().getByRole('link', { name: 'Clearance' }))
  await tab('Assets')
  await click('Asset')
  await fill(/^Asset name/, 'Cover photo')
  await user.click(dialog().getByLabelText('Catalogue'))
  await save()
  await tab('Project Clearance')
  await click('Checklist')
  await fill(/^Checklist name/, 'Catalogue rights')
  await user.selectOptions(dialog().getByLabelText('Which one'), project.id)
  await save()
  await user.click(await main().findByRole('button', { name: 'Add linked assets' }))
  expect(await main().findByRole('combobox', { name: 'Status of Cover photo' })).toBeTruthy()
  await click('Add reminder')
  await save()
  expect(await main().findByRole('button', { name: 'Complete Review clearance: Catalogue rights' })).toBeTruthy()

  // Commission: estimate with a line, accept, engagement, approved change order
  await user.click(sidebar().getByRole('link', { name: 'Commission' }))
  await tab('Estimates')
  await click('Estimate')
  await fill(/^Estimate name/, 'Catalogue shoot')
  await user.selectOptions(dialog().getByLabelText('Project'), project.id)
  await save()
  await user.click(await main().findByRole('button', { name: 'Line' }))
  await fill(/^Description/, 'Shoot day')
  await fill('Rate (USD)', '900')
  await fill('Total estimated hours', '8')
  await save()
  await user.selectOptions(await main().findByRole('combobox', { name: 'Status of Catalogue shoot' }), 'accepted')
  await click('Create engagement')
  await save()
  await user.click(await main().findByRole('button', { name: 'Add change order' }))
  await fill(/^Additional work/, 'Extra setup')
  await fill('Proposed additional fee', '100')
  await save()
  expect(await main().findByText(/\$100\.00 in change orders is pending/)).toBeTruthy()
  await user.selectOptions(main().getByRole('combobox', { name: 'Approval of Extra setup' }), 'approved')
  expect((await main().findAllByText('$1,000.00')).length).toBeGreaterThan(0)

  // One task record, visible in the core project page alongside both applications
  await user.click(sidebar().getByRole('link', { name: 'Projects' }))
  await user.click(main().getByRole('link', { name: /Catalogue/ }))
  expect(main().getByRole('link', { name: 'Catalogue rights' })).toBeTruthy()
  expect(main().getAllByRole('link', { name: 'Catalogue shoot' })).toHaveLength(2) // estimate and engagement
  expect(store.getState().data.tasks).toHaveLength(1)

  // Disabling hides navigation and keeps records
  await user.click(sidebar().getByRole('link', { name: 'Applications' }))
  await click('Disable Commission')
  expect(sidebar().queryByRole('link', { name: 'Commission' })).toBeNull()
  expect(store.getState().data.engagements).toHaveLength(1)
}, 30000)
