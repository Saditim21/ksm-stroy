import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { goOffline, mainText, renderSiteAt } from '../../../tests/contracts/site'
import { resetInquiry } from '../../components/inquiry/inquiryStore'
import { named } from '../../explorer/testing'
import { mouseClick } from '../../test/pointer'

// A Многофамилна block page (spec M3 §6.5), opened as a visitor opens it
// (tests/contracts/site.jsx), offline: its numbers are the dated snapshot of
// 01.12.2025. Its floors are the floor picker's (client feedback 2026-12,
// §5.3; src/explorer/FloorPicker.test.jsx has its own cases): a row, or its
// floor on the building, opens the floor's view, which gives the focus back
// to the row.

const pathOf = (id) => `/projects/mnogofamilna-sgrada/${id}`
const text = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const row = (key) => document.querySelector(`#explorer .flr[data-k="${key}"]`)
const facade = () => document.querySelector('#explorer .fx')
const band = (key) => facade().querySelector(`[data-k="${key}"]`)
const tabs = () => within(document.getElementById('explorer')).getByRole('group', { name: 'Блок' })
const opened = () => screen.findByRole('heading', { level: 1 }, { timeout: 15000 })
const stageOf = (name) => screen.findByRole('dialog', { name: named(name) }, { timeout: 15000 })
async function close(stage) {
  fireEvent.keyDown(stage, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), { timeout: 15000 })
}
// The routes contract's „блок А“ and „блок Б“ (tests/contracts/site.jsx).
const BLOCK = {
  'А': /блок\s+[аa](?![а-яёa-z])/i,
  'Б': /блок\s+[бb](?![а-яёa-z])/i,
}

beforeEach(() => {
  goOffline()
})

afterEach(() => {
  resetInquiry()
  document.documentElement.removeAttribute('data-eu-hold')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe.each([
  ['block-a', 'А', 'block-b', 'Б'],
  ['block-b', 'Б', 'block-a', 'А'],
])('/projects/mnogofamilna-sgrada/%s', (id, letter, otherId, other) => {
  beforeEach(() => {
    renderSiteAt(pathOf(id))
  })

  it('opens on the way back, then the H1, then the block’s facts', async () => {
    const h1 = await opened()
    const main = document.querySelector('main')

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(text(h1)).toBe(`Многофамилна сграда, блок ${letter}`)
    expect(within(main).getAllByRole('link')[0]).toBe(within(main).getByRole('link', { name: 'Към Многофамилна сграда' }))
    expect(within(main).getByText('72 апартамента · 9 етажа (2–10) · 8 на етаж', { normalizer: (value) => value.replace(/\s+/g, ' ').trim() })).toBeInTheDocument()
  })

  // The routes contract (tests/contracts/site.jsx): the page names the
  // building and its block.
  it('names its building and its block as the routes contract reads the page', async () => {
    await opened()

    expect(mainText()).toMatch(/Многофамилна/)
    expect(mainText()).toMatch(BLOCK[letter])
  })

  it('has one main, its floors with the block’s own half of the building, then the inquiry', async () => {
    await opened()
    const mains = document.querySelectorAll('main')

    expect(mains).toHaveLength(1)
    expect(facade()).toHaveAttribute('data-block', letter)
    expect(mains[0].querySelectorAll('#explorer a.flr')).toHaveLength(9)
    expect(within(mains[0]).getByRole('heading', { level: 2, name: named('Свържете се с нас') })).toBeInTheDocument()
    expect([...mains[0].querySelectorAll('section[id]')].map((section) => section.id)).toEqual(['explorer', 'kontakti'])
  })

  // As on Golden Residence's block pages, and in the floor view's switch.
  it('links the other block to its own page', async () => {
    await opened()

    expect(within(tabs()).getAllByRole('link').map((link) => [text(link).slice(0, 6), link.getAttribute('href')])).toEqual([[`Блок ${other}`, pathOf(otherId)]])
    expect(text(within(tabs()).getByRole('button', { pressed: true }))).toMatch(new RegExp(`^Блок ${letter} `))
  })
})

describe('a floor, opened and closed', () => {
  beforeEach(async () => {
    renderSiteAt(pathOf('block-a'))
    await opened()
  })

  it('lights a row’s floor on the building, and the floor’s row', () => {
    fireEvent.pointerEnter(row('А-5'), { pointerType: 'mouse' })
    expect(band('А-5')).toHaveClass('is-hot')
    fireEvent.pointerOver(band('А-3').firstElementChild, { pointerType: 'mouse' })
    expect(row('А-3')).toHaveClass('is-hot')
    expect(row('А-5')).not.toHaveClass('is-hot')
  })

  it('opens from its row, and gives the row the focus back', async () => {
    mouseClick(row('А-7'))
    await close(await stageOf('Блок А · Етаж 7'))
    await waitFor(() => expect(document.activeElement).toBe(row('А-7')), { timeout: 15000 })
  }, 30000)

  it('opens from the building, and gives the focus to the floor’s row', async () => {
    mouseClick(band('А-4').firstElementChild)
    await close(await stageOf('Блок А · Етаж 4'))
    await waitFor(() => expect(document.activeElement).toBe(row('А-4')), { timeout: 15000 })
  }, 30000)

  // The attic has no drawing (client feedback §5.4).
  it('opens the attic’s view from its row', async () => {
    mouseClick(row('А-10'))
    expect(await stageOf('Блок А · Етаж 10 · тавански')).toBeInTheDocument()
  }, 30000)
})

// Spec M3 §6.4, §6.5; Review Focus 2: on a block page a bare ?floor names
// the block's own floor; a floor the building does not have opens nothing.
describe('deep links', () => {
  it.each([
    ['block-a', 'Блок А · Етаж 7'],
    ['block-b', 'Блок Б · Етаж 7'],
  ])('a bare ?floor=7 on %s opens floor 7 of this block', async (id, dialog) => {
    renderSiteAt(`${pathOf(id)}?floor=7`)

    expect(await stageOf(dialog)).toBeInTheDocument()
  }, 30000)

  it.each(['1', '11'])('?floor=%s opens nothing', async (floor) => {
    renderSiteAt(`${pathOf('block-a')}?floor=${floor}`)
    await opened()

    // Long enough for the dialogs' chunk, had anything asked for it.
    await act(() => new Promise((resolve) => { setTimeout(resolve, 300) }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.documentElement).not.toHaveAttribute('data-eu-hold')
  })

  // An address that names the other block's floor: the picker turns to that
  // block behind the view, its half of the building and its floors with it.
  it('shows the other block’s half and its floors after a floor of it', async () => {
    renderSiteAt(`${pathOf('block-a')}?floor=${encodeURIComponent('Б-5')}`)
    await close(await stageOf('Блок Б · Етаж 5'))

    expect(facade()).toHaveAttribute('data-block', 'Б')
    expect([...facade().querySelectorAll('.fx__no')].map(text)).toEqual(['10', '9', '8', '7', '6', '5', '4', '3', '2'])
    await waitFor(() => expect(document.activeElement).toBe(row('Б-5')), { timeout: 15000 })
  }, 30000)

  // The address asks for a list these pages have not, and the picker stays on
  // its page's block: no row of the other block's is there for the focus, so
  // it goes to the tab of the block on show.
  it('gives the focus to the block’s tab as an apartment of the other block closes over ?view=list', async () => {
    renderSiteAt(`${pathOf('block-a')}?view=list&unit=${encodeURIComponent('Б-101')}`)
    await close(await stageOf('Б-101'))

    const tab = within(tabs()).getByRole('button', { name: named('Блок А 4 свободни') })
    await waitFor(() => expect(document.activeElement).toBe(tab), { timeout: 15000 })
  }, 30000)

  // Client feedback 2026-12, §5.11 #2: these pages have no list view, so its
  // address shows their floors.
  it('?view=list shows the floor picker, and no list', async () => {
    renderSiteAt(`${pathOf('block-a')}?view=list`)
    await opened()

    expect(document.querySelectorAll('#explorer a.flr')).toHaveLength(9)
    expect(document.querySelector('.lv, [role="tablist"]')).toBeNull()
    expect(document.documentElement).not.toHaveAttribute('data-eu-hold')
  })
})
