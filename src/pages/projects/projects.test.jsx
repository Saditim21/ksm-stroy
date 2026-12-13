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
    expect(within(half('mn')).getByRole('link', { name: 'Изберете етаж' })).toHaveAttribute('href', '/projects/mnogofamilna-sgrada#explorer')
    expect(within(half('gr')).getByRole('link', { name: 'Изберете етаж' })).toHaveClass('btn--solid')

    await userEvent.click(within(half('mn')).getByRole('link', { name: 'Само свободните' }))
    expect(within(list()).getByRole('button', { name: /^Многофамилна/ })).toHaveAttribute('aria-pressed', 'true')
    expect(rowsOf(list()).every((row) => row.textContent.includes('Многофамилна'))).toBe(true)
  }, 30000)
})

// Client feedback 2026-12: the floors as the explorer lists them
// (src/explorer/FloorList.jsx), each row a link to its floor on its block's
// page, which opens the floor view there (projects.clicks.test.jsx). One
// building at a time; its two blocks side by side from 1250 px, each under
// its name and its free count, tabs below that (projects.css).
const floorRows = () => [...ledger().querySelectorAll('a.flr')]
const floorRow = (label) => floorRows().find((row) => row.getAttribute('aria-label').startsWith(label))
const buildingChoice = (name) => within(within(ledger()).getByRole('group', { name: 'Сграда' })).getByRole('button', { name: new RegExp(`^${name}`) })
const blockOf = (letter) => ledger().querySelector(`.ff__blk[data-blk="${letter}"]`)
const freeIn = (rows) => rows.reduce((sum, row) => sum + Number(/: (\d+) свобод/.exec(row.getAttribute('aria-label'))?.[1] ?? 0), 0)

describe('#etazhi, floor by floor', () => {
  it('says what a row is for', async () => {
    await openPage()

    expect(textOf(ledger().querySelector('.lead'))).toBe('Изберете сграда, блок и етаж. Ще видите плана на етажа с всеки апартамент.')
  }, 30000)

  it('shows Golden Residence first: each block’s floors, top floor first, each with its apartments and its statuses', async () => {
    await openPage()

    const rows = floorRows()
    expect(rows).toHaveLength(16)
    expect(rows.map((row) => row.dataset.k)).toEqual(['А-8', 'А-7', 'А-6', 'А-5', 'А-4', 'А-3', 'А-2', 'А-1', 'Б-8', 'Б-7', 'Б-6', 'Б-5', 'Б-4', 'Б-3', 'Б-2', 'Б-1'])
    expect(rows[0]).toHaveAccessibleName('Блок А, етаж 8, 12 апартамента: 12 свободни. Вижте етажа')
    expect(floorRow('Блок Б, етаж 3,')).toHaveAccessibleName(/^Блок Б, етаж 3, 12 апартамента: няма свободни, /)
    expect(textOf(rows[0].querySelector('.flr__n'))).toBe('Етаж 8')
  }, 30000)

  it('links each floor to its block’s page', async () => {
    await openPage()

    expect(floorRow('Блок А, етаж 5,')).toHaveAttribute('href', '/projects/golden-residence/block-a?floor=5')
    expect(floorRow('Блок Б, етаж 3,')).toHaveAttribute('href', '/projects/golden-residence/block-b?floor=3')
    await userEvent.click(buildingChoice('Многофамилна сграда'))
    expect(floorRow('Блок Б, етаж 2,')).toHaveAttribute('href', '/projects/mnogofamilna-sgrada/block-b?floor=2')
  }, 30000)

  it('names the attic in Многофамилна’s list', async () => {
    await openPage()
    await userEvent.click(buildingChoice('Многофамилна сграда'))

    const rows = floorRows()
    expect(rows).toHaveLength(18)
    expect(textOf(rows[0].querySelector('.flr__n'))).toBe('Етаж 10 тавански')
    expect(rows[0]).toHaveAccessibleName(/^Блок А, етаж 10, тавански, 8 апартамента: няма свободни, /)
    expect(rows[0]).toHaveAttribute('href', '/projects/mnogofamilna-sgrada/block-a?floor=10')
    expect(floorRow('Блок А, етаж 9,')).toHaveAccessibleName(/^Блок А, етаж 9, 8 апартамента: 2 свободни, /)
    expect(textOf(floorRow('Блок А, етаж 9,').querySelector('.flr__n'))).toBe('Етаж 9')
  }, 30000)

  it('has no squares', async () => {
    await openPage()

    expect(document.querySelector('.fr__c, .fr')).toBeNull()
    expect(within(ledger()).queryAllByRole('button', { name: /^Блок .*, етаж/ })).toEqual([])
  }, 30000)

  // „Golden Residence · 69 свободни“: each building with its free count.
  it('chooses the building, each with its free count', async () => {
    await openPage()

    expect(textOf(buildingChoice('Golden Residence'))).toBe('Golden Residence · 127 свободни')
    expect(textOf(buildingChoice('Многофамилна сграда'))).toBe('Многофамилна сграда · 16 свободни')
    expect(buildingChoice('Golden Residence')).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(buildingChoice('Многофамилна сграда'))
    expect(buildingChoice('Многофамилна сграда')).toHaveAttribute('aria-pressed', 'true')
    expect(buildingChoice('Golden Residence')).toHaveAttribute('aria-pressed', 'false')
  }, 30000)

  // Each block under its name and its free count (side by side from 1250
  // px), and the same as tabs (below 1250 px, projects.css), the one shown
  // pressed: the stage says which block a narrow screen shows.
  it('names each block with its free count, and as a tab that shows it', async () => {
    await openPage()

    const counts = ['А', 'Б'].map((letter) => freeIn([...blockOf(letter).querySelectorAll('a.flr')]))
    expect(counts[0] + counts[1]).toBe(127)
    expect(within(ledger()).getAllByRole('heading', { level: 3 }).map(textOf)).toEqual([`Блок А ${counts[0]} свободни`, `Блок Б ${counts[1]} свободни`])
    const tabs = within(within(ledger()).getByRole('group', { name: 'Блок' })).getAllByRole('button')
    expect(tabs.map(textOf)).toEqual([`Блок А ${counts[0]} свободни`, `Блок Б ${counts[1]} свободни`])
    expect(tabs.map((tab) => tab.getAttribute('aria-pressed'))).toEqual(['true', 'false'])
    expect([blockOf('А'), blockOf('Б')].map((block) => block.dataset.shown)).toEqual(['true', 'false'])

    await userEvent.click(tabs[1])
    expect(tabs.map((tab) => tab.getAttribute('aria-pressed'))).toEqual(['false', 'true'])
    expect([blockOf('А'), blockOf('Б')].map((block) => block.dataset.shown)).toEqual(['false', 'true'])
  }, 30000)
})

describe('#svobodni, the free apartments', () => {
  const buildings = () => within(within(list()).getByRole('group', { name: 'Сграда' })).getAllByRole('button')

  // The user's answer at Gate C (2026-12-13): a visitor looks for an
  // apartment in one building or in the other, so the list is one building's
  // at a time, Golden Residence's first; there is no list of both.
  it('lists one building at a time, Golden Residence first', async () => {
    await openPage()

    expect(buildings().map(textOf)).toEqual(['Golden Residence 127', 'Многофамилна 16'])
    expect(buildings().map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false'])
    expect(list()).not.toHaveTextContent('Двете сгради')
    expect(textOf(list().querySelector('.fl__sum'))).toBe('127 свободни в Golden Residence')
    await userEvent.click(within(list()).getByRole('button', { name: 'Покажете още 117' }))
    expect(rowsOf(list()).every((row) => row.getAttribute('href').startsWith('/projects/golden-residence?'))).toBe(true)

    await userEvent.click(buildings()[1])
    expect(buildings().map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true'])
    expect(textOf(list().querySelector('.fl__sum'))).toBe('16 свободни в многофамилната сграда')
    await userEvent.click(within(list()).getByRole('button', { name: 'Покажете още 6' }))
    expect(rowsOf(list())).toHaveLength(16)
    expect(rowsOf(list()).every((row) => row.getAttribute('href').startsWith('/projects/mnogofamilna-sgrada?'))).toBe(true)
  }, 30000)

  it('shows ten apartments, then the rest on request', async () => {
    await openPage()

    expect(rowsOf(list())).toHaveLength(10)
    await userEvent.click(within(list()).getByRole('button', { name: 'Покажете още 117' }))
    expect(rowsOf(list())).toHaveLength(127)
    // The button goes as the rest come in: the focus it had goes on to the
    // first of them, as the explorer's list does (UnitList.jsx).
    expect(within(list()).queryByRole('button', { name: /^Покажете още/ })).toBeNull()
    expect(document.activeElement).toBe(rowsOf(list())[10])
  }, 30000)

  // As the explorer's list names them (src/utils/roomTypes.js: typeName):
  // some of the test data's Golden Residence rows have no type, „—“.
  it('names each apartment’s type with a capital', async () => {
    await openPage()
    await userEvent.click(within(list()).getByRole('button', { name: 'Покажете още 117' }))

    const rows = rowsOf(list())
    const types = rows.map((row) => textOf(row.querySelector('.fl__c')))
    for (const type of types) expect(['Ателие', 'Двустаен', 'Тристаен', '—']).toContain(type)
    expect(types).toContain('Двустаен')
    expect(types).toContain('Тристаен')
    expect(textOf(rows[types.indexOf('Тристаен')].querySelector('.fl__meta'))).toMatch(/^Тристаен, /)
  }, 30000)

  // A phone shows a row's type, area, floor and exposure as one text, which
  // wraps: the exposure stays whole, as „етаж 1“ does, never „Юг/“ over
  // „Изток“ (B3's review), a word joiner after its slash.
  it('keeps each exposure whole in a row’s text on a phone', async () => {
    await openPage()
    await userEvent.click(buildings()[1])
    await userEvent.click(within(list()).getByRole('button', { name: 'Покажете още 6' }))

    const texts = rowsOf(list()).map((row) => row.querySelector('.fl__meta').textContent)
    expect(texts.filter((text) => text.includes('/\u2060'))).not.toEqual([])
    expect(texts.filter((text) => /\/(?!\u2060)/.test(text))).toEqual([])
  }, 30000)

  it('filters by building, rooms and floor, each choice with its count', async () => {
    await openPage()
    const choice = (name) => within(list()).getByRole('button', { name })

    expect(choice(/^Многофамилна 16$/)).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(choice(/^Многофамилна 16$/))
    await userEvent.click(choice(/^Тристаен 10$/))

    expect(textOf(list().querySelector('.fl__sum'))).toBe('10 от 16 свободни в многофамилната сграда')
    expect(rowsOf(list())).toHaveLength(10)
    expect(rowsOf(list()).every((row) => /Многофамилна.*Тристаен/.test(textOf(row)))).toBe(true)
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

    // Многофамилна's page has its floors under a hero too (client feedback
    // 2026-12), so its apartments' links name the explorer as well.
    await userEvent.click(within(list()).getByRole('button', { name: /^Многофамилна/ }))
    expect(rowsOf(list())[0].getAttribute('href')).toMatch(/^\/projects\/mnogofamilna-sgrada\?unit=[^#]+#explorer$/)
  }, 30000)
})

it('keeps production’s head', () => {
  const head = meta()
  expect(head).toContainEqual({ title: 'Продажби - KSM Stroy' })
})
