import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { goOffline, mainText, renderSiteAt } from '../../../tests/contracts/site'
import { resetInquiry } from '../../components/inquiry/inquiryStore'
import { mapsUrl } from '../../config/site'
import * as grModule from '../../routes/golden-residence'
import { setLenis } from '../../utils/lenis'
import { EXPO_IN_OUT } from '../../utils/motion'

// The Golden Residence page (spec §8.2; client feedback 2026-12, §5.3): the
// hero, the explorer, the story, the gallery, the garages and parking places,
// and the inquiry, opened as a visitor opens it (tests/contracts/site.jsx),
// offline, so the counts come from the data built into the site. The
// explorer's own cases are src/explorer/FloorPicker.test.jsx's and
// ExplorerSection.test.jsx's, on the sheets snapshot.

const text = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const section = (id) => document.getElementById(id)
// Where the browser, which follows the router here, says the page is.
const address = () => `${window.location.pathname}${window.location.search}${window.location.hash}`
// The routes contract's „блок А“ and „блок Б“ (tests/contracts/site.jsx).
const BLOCK_A = /блок\s+[аa](?![а-яёa-z])/i
const BLOCK_B = /блок\s+[бb](?![а-яёa-z])/i

beforeEach(() => {
  goOffline()
  renderSiteAt('/projects/golden-residence')
})

afterEach(() => {
  resetInquiry()
  setLenis(null)
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the hero (spec §6.14)', () => {
  it('names the building in the one H1, its italic word „Residence“', async () => {
    const h1 = await screen.findByRole('heading', { level: 1 })
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(text(h1)).toBe('Golden Residence')
    expect(h1.querySelector('em')).toHaveTextContent(/^Residence$/)
    expect(section('top')).toContainElement(h1)
  })

  it('gives the address, the 192 apartments in 2 blocks, and the free ones once the data is in', async () => {
    const hero = section('top')
    expect(within(hero).getByText('ул. Ген. Климент Бояджиев, жк Левски Г, София')).toBeInTheDocument()
    const [all, free] = hero.querySelectorAll('.fact')
    expect(text(all)).toBe('192 апартамента в 2 блока')
    // Offline, its rows are the built-in ones: no „в момента“.
    await waitFor(() => expect(text(free)).toMatch(/^\d+ свободни$/))
    // The status bar's words, the same free count first.
    expect(text(hero.querySelector('.grhero__words'))).toMatch(new RegExp(`^${parseInt(text(free), 10)} свободни \\d+ `))
  })

  it('leads to the explorer and to the inquiry', () => {
    const hero = within(section('top'))
    expect(hero.getByRole('link', { name: 'Вижте свободните апартаменти' })).toHaveAttribute('href', '#explorer')
    expect(hero.getByRole('link', { name: 'Запитване' })).toHaveAttribute('href', '#zapitvane')
  })
})

describe('the story (spec §6.15)', () => {
  it('tells it in four blocks, in order, one italic word or name in each heading', () => {
    const story = section('sgradata')
    expect(story).toHaveAccessibleName('Сградата')
    expect(within(story).getAllByRole('heading', { level: 2 }).map(text)).toEqual([
      'Модерен дом в жк Левски Г',
      'Бронзови рамки',
      'Продължение на дневната',
      'Озеленен двор',
    ])
    expect([...story.querySelectorAll('h2 em')].map(text)).toEqual(['Левски Г', 'рамки', 'дневната', 'двор'])
  })

  it('places the building: 500 м to the metro, and the address on Google Maps', () => {
    const story = within(section('sgradata'))
    expect(story.getByText('500 м')).toBeInTheDocument()
    expect(story.getByText('до метростанция')).toBeInTheDocument()
    expect(story.getByRole('link', { name: 'Отвори в\u00a0Google Maps' }))
      .toHaveAttribute('href', mapsUrl('ул. Ген. Климент Бояджиев, жк Левски Г, София'))
  })

  // Spec §3.3: a one-letter word never ends a line; a no-break space binds
  // it to the word after it (final review F8).
  it('binds each one-letter word to the word after it, in the story and the explorer’s lead', () => {
    const copy = `${section('sgradata').textContent} ${section('explorer').querySelector('.lead').textContent}`
    for (const bound of ['е\u00a0новострояща', 'в\u00a0Google Maps', 'А\u00a0и\u00a0Б', 'входът и\u00a0градината', 'с\u00a0всеки', 'и\u00a0площите', 'е\u00a0от']) {
      expect(copy).toContain(bound)
    }
  })

  // Final review F9: a hinge's lead never ends on one word alone, nor breaks
  // the client's name, in any browser (text-wrap: pretty does it in Chrome
  // and Safari only, and not for a long last word on a phone): its last two
  // words are bound, and „КСМ Строй“ is.
  it('binds the parking’s lead at its end, the client’s name whole', () => {
    expect(section('garazhi').querySelector('.hinge .lead').textContent).toMatch(/КСМ\u00a0Строй\.\s*$/)
  })

  it('gives the building’s figures, 2, 8, 192 and 12, from 43,98 to 114,58 m², and the index 01 / 04', () => {
    const story = section('sgradata')
    const figures = story.querySelector('dl.kv')
    expect([...figures.querySelectorAll('dt')].map(text)).toEqual(['2', '8', '192', '12'])
    expect(text(figures)).toContain('от 43,98 до 114,58 м²')
    expect(text(story.querySelector('.story__idx'))).toBe('01 / 04')
  })

  // Spec §5.3: a link to a section of the page glides there (glideToHash,
  // src/utils/scroll.js) and leaves the address as it was. jsdom lays
  // nothing out, so parking is placed by hand, 4321 px down the page, where
  // the glide must come to rest; the glide is followed to the Lenis it drives.
  it('glides to the garages from „113 гаража и 68 паркоместа“, with no new address', async () => {
    const lenis = { scrollTo: vi.fn(), dimensions: { resize() {} } }
    setLenis(lenis)
    vi.spyOn(section('garazhi'), 'getBoundingClientRect')
      .mockReturnValue({ top: 4321, bottom: 5000, left: 0, right: 0, width: 0, height: 679, x: 0, y: 4321 })
    const link = within(section('sgradata')).getByRole('link', { name: /^113\s+гаража и\s+68\s+паркоместа$/ })
    expect(link).toHaveAttribute('href', '#garazhi')

    expect(fireEvent.click(link)).toBe(false)
    expect(lenis.scrollTo).toHaveBeenCalledTimes(1)
    expect(lenis.scrollTo).toHaveBeenCalledWith(4321, expect.objectContaining({ duration: 1.5, easing: EXPO_IN_OUT }))
    expect(document.activeElement).toBe(section('garazhi'))
    // jsdom follows a fragment link a task after the click, as a browser does.
    await new Promise((resolve) => { setTimeout(resolve, 0) })
    expect(address()).toBe('/projects/golden-residence')
  })

  // Decision A1, spec §8.2: КСМ Строй takes the inquiries here.
  it('never names the agency, nor links to it', () => {
    expect(document.body.textContent).not.toMatch(/Диана/)
    expect(document.querySelectorAll('a[href*="dianahomes"]')).toHaveLength(0)
  })
})

// Spec §7.10: ?view=list opens „Всички апартаменти“, read once the page has
// hydrated (the prerendered HTML is „По етажи“'s, gr.hydration.test.jsx).
it('/projects/golden-residence?view=list selects „Всички апартаменти“ after hydration, and shows the list', async () => {
  cleanup()
  renderSiteAt('/projects/golden-residence?view=list')
  await waitFor(() => expect(screen.getByRole('tab', { name: 'Всички апартаменти' })).toHaveAttribute('aria-selected', 'true'))
  expect(screen.getByRole('tab', { name: 'По етажи' })).toHaveAttribute('aria-selected', 'false')
  expect(await screen.findByRole('group', { name: 'Статус' }, { timeout: 15000 })).toBeInTheDocument()
  expect(document.querySelector('#explorer .fx').closest('[role="tabpanel"]')).toHaveAttribute('hidden')
}, 30000)

describe('the gallery (spec §6.17)', () => {
  it('turns its spreads with the buttons and the arrow keys, the caption and the counter following', () => {
    const gallery = section('galeriya')
    const s = within(gallery)
    const counter = gallery.querySelector('.gal__n')
    const caption = gallery.querySelector('.gal__cap')
    expect(s.getByRole('group', { name: 'Визуализации' })).toHaveAttribute('aria-roledescription', 'галерия')
    expect(caption).toHaveAttribute('aria-live', 'polite')
    expect(text(counter)).toBe('01 / 03')
    expect(text(caption)).toBe('Изчистени линии и фасада с бронзови рамки около просторните остъклени тераси.')

    fireEvent.click(s.getByRole('button', { name: 'Следващи' }))
    expect(text(counter)).toBe('02 / 03')
    expect(text(caption)).toBe('Двата блока откъм двора и паркинга: по осем жилищни етажа, по 12 апартамента на етаж.')

    fireEvent.keyDown(s.getByRole('button', { name: 'Следващи' }), { key: 'ArrowLeft' })
    expect(text(counter)).toBe('01 / 03')
    // Round from the first to the last, and back.
    fireEvent.click(s.getByRole('button', { name: 'Предишни' }))
    expect(text(counter)).toBe('03 / 03')
    expect(text(caption)).toBe('Golden Residence през деня и по здрач.')
    fireEvent.keyDown(gallery.querySelector('.gal__stage'), { key: 'ArrowRight' })
    expect(text(counter)).toBe('01 / 03')
  })

  // Without motion (jsdom) a spread changes at once: one picture on show in
  // each half, the spread's own.
  it('shows the chosen spread in both halves, and only it', () => {
    const gallery = section('galeriya')
    const shown = () => [...gallery.querySelectorAll('.gal__img[data-shown]')].map((layer) => layer.dataset.spread)
    expect(shown()).toEqual(['0', '0'])
    fireEvent.click(within(gallery).getByRole('button', { name: 'Следващи' }))
    expect(shown()).toEqual(['1', '1'])
  })
})

describe('the garages and parking places (spec §6.18)', () => {
  it('counts the free places of each, from the live data, out of 113 and 68', async () => {
    const garages = section('park-g')
    const parking = section('park-p')
    expect(within(garages).getByRole('heading', { level: 3, name: 'Гаражи' })).toBeInTheDocument()
    expect(within(parking).getByRole('heading', { level: 3, name: 'Паркоместа' })).toBeInTheDocument()
    await waitFor(() => expect(text(garages.querySelector('.park__big'))).toMatch(/^\d+ свободни от 113$/))
    expect(text(parking.querySelector('.park__big'))).toMatch(/^\d+ свободни от 68$/)

    // The list of the free places holds as many as the count says.
    const free = Number(text(garages.querySelector('.park__big')).split(' ')[0])
    expect(text(garages.querySelector('summary'))).toBe(`Свободните гаражи (${free})`)
    expect(garages.querySelectorAll('.park__list li')).toHaveLength(free)
    expect(text(parking.querySelector('summary'))).toMatch(/^Свободните паркоместа \(\d+\)$/)
  })

  // Client feedback 2026-12 (B4): no squares. Under each half's free count,
  // the site's status bar, as a floor's row has it (FloorList.jsx): a part a
  // status, in proportion, in its status's pattern and hidden from assistive
  // technology; then the counts in words, which say them, as the row's do
  // (free always, „няма свободни“ where none is; reserved, sold and blocked
  // where there are any). The data built into the site has free and sold
  // places alone: the garages part free, part sold; the parking places all
  // free, so their bar is one part and their words one status.
  it('shows the garages as a bar and words, without squares', async () => {
    const garages = section('park-g')
    await waitFor(() => expect(text(garages.querySelector('.park__big'))).toMatch(/^\d+ свободни от 113$/))
    expect(section('garazhi').querySelectorAll('.park__cells, i[title]')).toHaveLength(0)
    const looks = []
    for (const [half, total] of [[garages, 113], [section('park-p'), 68]]) {
      const free = parseInt(text(half.querySelector('.park__big')), 10)
      const sold = total - free
      const shown = [['s-free', free], ['s-sold', sold]].filter(([, count]) => count > 0)
      const bar = half.querySelector('.park__bar')
      expect(bar).toHaveClass('flr__bar')
      expect(bar).toHaveAttribute('aria-hidden', 'true')
      const parts = [...bar.querySelectorAll('i')]
      expect(parts.map((part) => part.className)).toEqual(shown.map(([look]) => look))
      expect(parts.map((part) => Number(part.style.flexGrow))).toEqual(shown.map(([, count]) => count))
      expect(text(half.querySelector('.park__words'))).toBe(sold ? `${free} свободни · ${sold} продадени` : `${free} свободни`)
      looks.push(parts.length)
      // The bar comes before the words, and both before the list.
      expect(bar.compareDocumentPosition(half.querySelector('.park__words')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(half.querySelector('.park__words').compareDocumentPosition(half.querySelector('details')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
    // The garages' bar has both parts, the parking places' one.
    expect(looks).toEqual([2, 1])
  })

  // Spec §6.18, §5.3: both actions choose the garage option, which glides
  // the page to the form; the browser's jump is taken.
  it.each(['Запитване за гараж', 'Запитване за паркомясто'])('„%s“ presets the garage option', (name) => {
    const link = within(section('garazhi')).getByRole('link', { name })
    expect(link).toHaveAttribute('href', '#zapitvane')
    expect(fireEvent.click(link)).toBe(false)
    expect(screen.getByLabelText('Интересувам се от')).toHaveValue('garage')
  })

  // Gr minor 4: a click that opens a tab or a window, a modifier key's or a
  // button other than the main one, stays the browser's: it follows the link
  // to #zapitvane, and the form's subject stays as it was.
  it.each([
    ['Ctrl', { ctrlKey: true }],
    ['⌘', { metaKey: true }],
    ['Shift', { shiftKey: true }],
    ['Alt', { altKey: true }],
    ['the middle button', { button: 1 }],
  ])('leaves a click with %s to the browser', (_, click) => {
    const link = within(section('garazhi')).getByRole('link', { name: 'Запитване за гараж' })
    const subject = screen.getByLabelText('Интересувам се от')
    expect(subject).toHaveValue('golden-residence')

    expect(fireEvent.click(link, click)).toBe(true)
    expect(subject).toHaveValue('golden-residence')
  })
})

describe('the inquiry (spec §6.12, decision A1)', () => {
  it('closes with the Golden Residence inquiry, which КСМ Строй takes, on the page’s four subjects', () => {
    const inquiry = section('kontakti')
    expect(inquiry).toHaveAccessibleName('Запитване за Golden Residence')
    expect(within(inquiry).getByText('Запитванията за Golden Residence приема КСМ Строй. Обадете се или изпратете запитване и ще се свържем с вас.'))
      .toBeInTheDocument()
    expect([...screen.getByLabelText('Интересувам се от').options].map(({ value }) => value))
      .toEqual(['golden-residence', 'garage', 'mnogofamilna', 'other'])
    expect(within(inquiry).getByRole('link', { name: 'ksm_str@abv.bg' })).toHaveAttribute('href', 'mailto:ksm_str@abv.bg')
  })
})

// Spec §8.2's order.
it('runs the hero, the explorer, the story, the gallery, parking and the inquiry, in that order', () => {
  expect([...document.querySelectorAll('main section[id]')].map(({ id }) => id))
    .toEqual(['top', 'explorer', 'sgradata', 'galeriya', 'garazhi', 'kontakti'])
})

// Client feedback 2026-12, ask 3: the squares confused the client, so the
// floor list replaces them.
it('has no grid of squares, and still names both blocks', () => {
  expect(document.querySelectorAll('.bgrid, .blk__grid')).toHaveLength(0)
  expect(mainText()).not.toMatch(/Два блока|квадрат/)
  expect(mainText()).toMatch(BLOCK_A)
  expect(mainText()).toMatch(BLOCK_B)
})

// The route module (spec §8.2): a page of the project, with an inquiry of its
// own. Its preloads (the availability API and both display faces) go out with
// the prerendered document only (ruling C5.4, gr.prerender.test.jsx), so a
// render in the browser adds none.
it('is a page of Golden Residence with an inquiry of its own, and adds no preload in the browser', () => {
  expect(grModule.handle).toEqual({ project: 'golden-residence', inquiry: true })
  expect('links' in grModule).toBe(false)
  expect(document.head.querySelectorAll('link[rel="preload"]')).toHaveLength(0)
})

it('keeps the head M1 gave the page', () => {
  const head = grModule.meta()
  expect(head).toContainEqual({ title: 'Golden Residence - KSM Stroy' })
  expect(head).toContainEqual({ tagName: 'link', rel: 'canonical', href: 'https://www.ksmstroy.com/projects/golden-residence' })
  expect(head).toContainEqual({
    name: 'description',
    content: 'Golden Residence в жк Левски Г, ул. Ген. Климент Бояджиев, гр. София: блок А и блок Б, по 96 апартамента на 8 етажа.',
  })
  // Spec M3/M4 §11: the building at dusk is its share image.
  expect(head).toContainEqual({ property: 'og:image', content: 'https://www.ksmstroy.com/img/gr-dusk-og.jpg' })
})
