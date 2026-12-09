import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { goOffline, renderSiteAt } from '../../../tests/contracts/site'
import { meta } from '../../routes/projects'

// Продажби, „Две сгради“ (polish spec §3), opened as a visitor opens it
// (tests/contracts/site.jsx), offline, so the store ends on the data built
// into the site: Golden Residence's built-in rows (127 free of 192: 12
// ателиета, 53 двустайни, 31 тристайни, 31 with no type; free from 43,98 to
// 114,58 м²) and Многофамилна's snapshot of 01.12.2025 (16 free of 144: 6
// двустайни, 10 тристайни; free from 63,84 to 100,75 м²).

const textOf = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const half = (key) => document.querySelector(`.gw__half--${key}`)
const ledger = () => screen.getByRole('region', { name: 'Етаж по етаж' })
const list = () => screen.getByRole('region', { name: 'Свободни апартаменти' })
const rowsOf = (region) => within(region).queryAllByRole('link').filter((link) => link.classList.contains('fl__row'))

beforeEach(() => {
  goOffline()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function openPage() {
  renderSiteAt('/projects')
  await waitFor(() => expect(textOf(half('gr').querySelector('.gw__count'))).toMatch(/^127 /), { timeout: 15000 })
}

// Client feedback 2026-12 (Gate B): the opening follows the theme, each
// building on a light sky by day and at night in the dark theme, its words
// under it on the page's own ground (the trial's gw2,
// design/2026-12-09-light-pictures/trial).
describe('#top, the two buildings', () => {
  it('opens on both buildings by name and place, under the page’s title', async () => {
    await openPage()

    expect(screen.getByRole('heading', { level: 1, name: 'Продажби' })).toBeInTheDocument()
    expect(textOf(document.querySelector('.gw__sub'))).toBe('Апартаменти в две нови сгради в София')
    expect(within(half('gr')).getByRole('heading', { level: 2, name: 'Golden Residence' })).toBeInTheDocument()
    expect(within(half('mn')).getByRole('heading', { level: 2, name: 'Многофамилна сграда' })).toBeInTheDocument()
    expect(textOf(half('gr').querySelector('.gw__place'))).toBe('жк Левски Г, София')
    expect(textOf(half('mn').querySelector('.gw__place'))).toBe('ж.к. Връбница-1, София')
  }, 30000)

  // ThemePicture's two pictures, the theme's shown by CSS alone: a light
  // render and its night twin, and on a phone (up to 900 px) the crop of
  // each, so a phone never loads a desktop picture. No half is a dark
  // island any more.
  it('shows each building light by day and dark by night', async () => {
    await openPage()

    const looks = {
      gr: { light: 'gr-light', dark: 'gr-dusk', alt: 'Golden Residence, визуализация' },
      mn: { light: 'mn-light', dark: 'mn-dusk', alt: 'Многофамилна сграда, визуализация' },
    }
    for (const [key, { light, dark, alt }] of Object.entries(looks)) {
      const pictures = [...half(key).querySelectorAll('.gw__ph picture')]
      expect(pictures.map((picture) => [...picture.classList].filter((name) => name.startsWith('only-')))).toEqual([['only-light'], ['only-dark']])
      for (const [picture, name] of [[pictures[0], light], [pictures[1], dark]]) {
        const img = picture.querySelector('img')
        expect(img.getAttribute('src'), name).toMatch(new RegExp(`^/img/${name}-\\d+\\.webp$`))
        expect(img).toHaveAttribute('alt', alt)
        const phone = [...picture.querySelectorAll('source[media="(max-width: 900px)"]')]
        expect(phone, name).toHaveLength(2)
        for (const source of phone) expect(source.getAttribute('srcset'), name).toMatch(new RegExp(`^/img/${name}-m-\\d+\\.(avif|webp) \\d+w`))
      }
    }
    expect(document.querySelector('#top').closest('.dark')).toBeNull()
    expect(document.querySelectorAll('#top .dark')).toHaveLength(0)
  }, 30000)

  // Under each picture: the free count, green, over „свободни от 192“; a
  // bar of the statuses; the rest in words (Многофамилна's with the date of
  // its numbers); the free apartments by type, and the range of their
  // areas. A part after a „·“ carries its dot, so a part that starts a line
  // takes the dot out of sight with it (projects.css): no line starts with
  // one.
  it('says each building’s free count, the rest, the types and the areas', async () => {
    await openPage()

    expect(textOf(half('gr').querySelector('.gw__count'))).toBe('127 свободни от 192')
    expect(textOf(half('mn').querySelector('.gw__count'))).toBe('16 свободни от 144')
    expect(within(half('gr')).getByRole('img', { name: '127 свободни, 6 резервирани, 59 продадени' })).toHaveClass('sbar')
    expect(textOf(half('gr').querySelector('.gw__rest'))).toBe('6 резервирани, 59 продадени')
    expect(textOf(half('mn').querySelector('.gw__rest'))).toBe('6 резервирани, 122 продадени · по данни към 01.12.2025')
    expect(textOf(half('gr').querySelector('.gw__types'))).toBe('12 ателиета · 53 двустайни · 31 тристайни · от 43,98 до 114,58 м²')
    expect(textOf(half('mn').querySelector('.gw__types'))).toBe('6 двустайни · 10 тристайни · от 63,84 до 100,75 м²')
    expect([...half('gr').querySelectorAll('.gw__types b')].map(textOf)).toEqual(['12', '53', '31'])

    const parts = (key, line) => [...half(key).querySelector(line).children]
    expect(parts('gr', '.gw__types').map(textOf)).toEqual(['12 ателиета', '· 53 двустайни', '· 31 тристайни', '· от 43,98 до 114,58 м²'])
    expect(parts('mn', '.gw__rest').map(textOf)).toEqual(['6 резервирани, 122 продадени', '· по данни към 01.12.2025'])
    for (const part of [...parts('gr', '.gw__types').slice(1), parts('mn', '.gw__rest')[1]]) expect(part.querySelector('.gw__dot')).toHaveTextContent(/^·$/)
  }, 30000)

  it('leads to each building’s floors, and to its free apartments alone', async () => {
    await openPage()

    expect(within(half('gr')).getByRole('link', { name: 'Изберете етаж' })).toHaveAttribute('href', '/projects/golden-residence#explorer')
    expect(within(half('mn')).getByRole('link', { name: 'Изберете етаж' })).toHaveAttribute('href', '/projects/mnogofamilna-sgrada')
    expect(within(half('gr')).getByRole('link', { name: 'Изберете етаж' })).toHaveClass('btn--solid')

    await userEvent.click(within(half('mn')).getByRole('link', { name: 'Само свободните' }))
    expect(within(list()).getByRole('button', { name: /^Многофамилна/ })).toHaveAttribute('aria-pressed', 'true')
    expect(rowsOf(list()).every((row) => row.textContent.includes('Многофамилна'))).toBe(true)
  }, 30000)
})

describe('#etazhi, floor by floor', () => {
  it('shows Golden Residence first: a row a floor, top floor first, each with its free count', async () => {
    await openPage()

    const rows = within(ledger()).getAllByRole('button', { name: /^Блок/ })
    expect(rows).toHaveLength(16)
    expect(rows[0]).toHaveAccessibleName('Блок А, етаж 8: 12 свободни от 12')
    expect(rows.find((row) => row.getAttribute('aria-label').startsWith('Блок Б, етаж 3'))).toHaveAccessibleName('Блок Б, етаж 3: няма свободни от 12')
    expect(rows[0].querySelectorAll('.fr__c > i')).toHaveLength(12)
  }, 30000)

  it('switches to Многофамилна: floors 10 to 2, labelled as on its page', async () => {
    await openPage()
    await userEvent.click(within(ledger()).getByRole('button', { name: 'Многофамилна сграда' }))

    const rows = within(ledger()).getAllByRole('button', { name: /^Блок/ })
    expect(rows).toHaveLength(18)
    expect(rows[0]).toHaveAccessibleName('Блок А, етаж 10: няма свободни от 8')
    expect(rows.find((row) => row.getAttribute('aria-label').startsWith('Блок А, етаж 9'))).toHaveAccessibleName('Блок А, етаж 9: 2 свободни от 8')
  }, 30000)

  it('opens a floor to its free apartments, each a link to it on its building’s page', async () => {
    await openPage()
    await userEvent.click(within(ledger()).getByRole('button', { name: 'Многофамилна сграда' }))
    const row = within(ledger()).getByRole('button', { name: /^Блок А, етаж 9:/ })

    await userEvent.click(row)

    expect(row).toHaveAttribute('aria-expanded', 'true')
    const panel = document.getElementById(row.getAttribute('aria-controls'))
    const links = within(panel).getAllByRole('link')
    expect(links.map((link) => textOf(link.querySelector('b')))).toEqual(['А-802', 'А-808'])
    expect(links[0]).toHaveAttribute('href', '/projects/mnogofamilna-sgrada?unit=%D0%90-802')

    await userEvent.click(row)
    expect(row).toHaveAttribute('aria-expanded', 'false')
  }, 30000)
})

describe('#svobodni, the free apartments', () => {
  it('lists both buildings’ free apartments, ten, then the rest on request', async () => {
    await openPage()

    expect(textOf(list().querySelector('.fl__sum'))).toBe('143 от 143 свободни в двете сгради')
    expect(rowsOf(list())).toHaveLength(10)
    await userEvent.click(within(list()).getByRole('button', { name: 'Покажи още 133' }))
    expect(rowsOf(list())).toHaveLength(143)
  }, 30000)

  it('filters by building, rooms and floor, each choice with its count', async () => {
    await openPage()
    const choice = (name) => within(list()).getByRole('button', { name })

    expect(choice(/^Многофамилна 16$/)).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(choice(/^Многофамилна 16$/))
    await userEvent.click(choice(/^Тристаен 10$/))

    expect(textOf(list().querySelector('.fl__sum'))).toBe('10 от 143 свободни в двете сгради')
    expect(rowsOf(list())).toHaveLength(10)
    expect(rowsOf(list()).every((row) => /Многофамилна.*тристаен/.test(textOf(row)))).toBe(true)
  }, 30000)

  it('says what to do when nothing matches', async () => {
    await openPage()
    await userEvent.click(within(list()).getByRole('button', { name: /^Многофамилна/ }))
    await userEvent.click(within(list()).getByRole('button', { name: /^Ателие 0$/ }))

    expect(rowsOf(list())).toHaveLength(0)
    expect(list()).toHaveTextContent('Няма свободни апартаменти с тези условия')
  }, 30000)

  it('links each apartment to it on its building’s page', async () => {
    await openPage()

    const [first] = rowsOf(list())
    expect(textOf(first.querySelector('.fl__id'))).toBe('А 101')
    expect(first).toHaveAttribute('href', '/projects/golden-residence?unit=%D0%90%20101#explorer')
  }, 30000)
})

it('keeps production’s head', () => {
  const head = meta()
  expect(head).toContainEqual({ title: 'Продажби - KSM Stroy' })
})
