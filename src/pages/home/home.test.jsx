import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { goOffline, renderSiteAt } from '../../../tests/contracts/site'
import { resetInquiry } from '../../components/inquiry/inquiryStore'
import { mockMatchMedia } from '../../test/media'
import * as homeModule from '../Home'

// Home (spec §8.1): the split opening, the company, the services, the
// completed works, the floor-by-floor teaser, the closing inquiry and
// production's EU poster section, opened as a visitor opens it
// (tests/contracts/site.jsx), offline, so the counts come from the data built
// into the site. The teaser's own cases are teaser.test.jsx's.

// Where the browser, which follows the router here, says the page is.
const address = () => `${window.location.pathname}${window.location.search}${window.location.hash}`
// How the page on screen arrived, as its frame keeps it (src/root.jsx).
const arrival = () => document.querySelector('main#main > div').dataset.arrive
const setWindow = (prop, value) => Object.defineProperty(window, prop, { configurable: true, writable: true, value })

beforeEach(() => {
  goOffline()
  renderSiteAt('/')
})

afterEach(() => {
  resetInquiry()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

// The opening shows the two buildings and no slogan (client feedback,
// 2026-12). The page keeps one H1, for assistive technology and search, in
// the opening, unseen.
it('has no slogan, and one h1 for assistive technology', async () => {
  const h1 = await screen.findByRole('heading', { level: 1 })
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  expect(h1.textContent).toBe('КСМ Строй: апартаменти в две нови сгради в София')
  expect(h1).toHaveClass('sr-only')
  expect(h1.parentElement).toBe(document.querySelector('section.hero#proekti'))
  expect(document.body.textContent).not.toMatch(/Създаваме пространства|за мечтания живот/)
})

// WCAG 2.5.3: each half's name is its own text, the words it shows, with no
// aria-label: the name, the free count of all, the place and the action. CSS
// shows one of the action's two words, „Изберете апартамент“ or, on a phone,
// „Вижте“; jsdom applies no CSS, so both are here.
it('links Golden Residence to its page, named by the words it shows', async () => {
  const half = await screen.findByRole('link', { name: /^Golden Residence \d+ свободни от\s192 жк\sЛевски\sГ, София Изберете апартамент Вижте$/ })
  expect(half).toHaveAttribute('href', '/projects/golden-residence')
  expect(half).not.toHaveAttribute('aria-label')
  expect(within(half).getByRole('heading', { level: 2 })).toHaveTextContent('Golden Residence')
  // „от“ stays with its number where a narrow phone breaks the count's line.
  expect(half.querySelector('.half__of').textContent).toBe('свободни от 192')
  // A place of one part, with no „·“.
  expect([...half.querySelector('.half__place').children].map((part) => part.textContent)).toEqual(['жк Левски Г, София'])
  expect(half.querySelector('.half__dot')).toBeNull()
})

// Spec M3 §6.6: the Многофамилна half takes the Golden Residence half's
// action, „Изберете апартамент“, to its building's page, its dated count as
// it was, through the doors.
it('links the Многофамилна half to its page with „Изберете апартамент“, its dated count as it was', async () => {
  const half = screen.getByRole('link', { name: /^Многофамилна сграда 16 свободни от\s144 ж\.к\.\sВръбница-1\s· към\s01\.12\.2025 Изберете апартамент Вижте$/ })
  expect(half).toHaveAttribute('href', '/projects/mnogofamilna-sgrada')
  expect(half).not.toHaveAttribute('aria-label')
  expect(half.querySelector('.half__count').textContent.replace(/\s+/g, ' ').trim()).toBe('16 свободни от 144 ж.к. Връбница-1 · към 01.12.2025')
  expect(half.querySelector('.half__of').textContent).toBe('свободни от 144')
  // The place and its date, each whole. The „·“ between them stands in the
  // date's part, so a date that starts a line takes it out of sight with it
  // (home.css): no line starts or ends with it.
  const parts = [...half.querySelector('.half__place').children]
  expect(parts.map((part) => part.textContent.replace(/\s+/g, ' ').trim())).toEqual(['ж.к. Връбница-1', '· към 01.12.2025'])
  expect(parts[1].querySelector('.half__dot')).toHaveTextContent(/^·$/)

  fireEvent.click(half)
  await waitFor(() => expect(address()).toBe('/projects/mnogofamilna-sgrada'))
  expect(await screen.findByRole('heading', { level: 1, name: 'Многофамилна жилищна сграда' })).toBeInTheDocument()
})

// Home's picture is no longer the Golden Residence page's, so both halves
// open their pages as any link does: through the doors, at once, with no
// state of their own (src/root.jsx), even where the hero move used to grow
// the Golden Residence half (a fine pointer, motion, the halves side by side
// and the page at its top). No timer runs before the page changes.
it('opens both pages through the doors', async () => {
  const restore = mockMatchMedia({ fine: true })
  const html = document.documentElement
  const { innerWidth } = window
  html.classList.add('js')
  setWindow('innerWidth', 1440)
  setWindow('scrollY', 0)
  try {
    for (const [name, page] of [[/^Golden Residence/, '/projects/golden-residence'], [/^Многофамилна сграда/, '/projects/mnogofamilna-sgrada']]) {
      cleanup()
      renderSiteAt('/')
      const half = await screen.findByRole('link', { name })
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      try {
        fireEvent.click(half)
        expect(document.querySelector('section.hero')?.hasAttribute('data-moving') ?? false, page).toBe(false)
        await act(async () => {})
        expect(address(), page).toBe(page)
      } finally {
        vi.useRealTimers()
      }
      expect(arrival(), page).toBe('doors')
      expect(html, page).not.toHaveClass('vt-cut')
    }
  } finally {
    restore()
    html.classList.remove('js', 'vt-cut')
    setWindow('innerWidth', innerWidth)
  }
})

// Spec §6.2: on a page with an inquiry of its own, the header's „Запитване“
// goes there, gliding (glideToHash, src/utils/scroll.js), and the address
// stays as it was.
it('sends the header’s „Запитване“ to the inquiry on the page, gliding, with no new address', async () => {
  const inquiry = within(screen.getByRole('banner')).getByRole('link', { name: 'Запитване' })
  expect(inquiry).toHaveAttribute('href', '#zapitvane')
  expect(fireEvent.click(inquiry)).toBe(false)
  await new Promise((resolve) => { setTimeout(resolve, 0) })
  expect(address()).toBe('/')
  expect(document.activeElement).toBe(document.getElementById('zapitvane'))
})

it('tells the company story in production words', () => {
  const s = within(document.getElementById('za-nas'))
  expect(document.querySelector('#za-nas blockquote')).toHaveTextContent('„Добрата работа – реклама за майстора“')
  expect(s.getByRole('heading', { name: 'Традиция и\u00a0иновации от 2008' })).toBeInTheDocument()
  expect(s.getByText(/КСМ СТРОЙ ООД е\s+основана през септември 2008\s+г\. от двама братя – Кадри и\s+Сухат/)).toBeInTheDocument()
  for (const w of ['коректност', 'бързина', 'точност']) expect(s.getByText(w)).toBeInTheDocument()
  // Spec §3.3: each one-letter word bound to the word after it.
  expect(document.getElementById('za-nas').textContent).toContain('ООД е\u00a0основана')
})

// Spec §6.12, §8.1: production's contact heading and lead (Contact:506–509),
// the phones and the hours beside the form.
it('closes with the inquiry: production’s heading, the phones, the hours and the form', () => {
  const section = document.getElementById('kontakti')
  const s = within(section)
  expect(section).toHaveAccessibleName('Готови сте да започнете своя проект?')
  expect(s.getByText('Нашият екип е готов да ви помогне да реализирате мечтания проект с качество и професионализъм.')).toBeInTheDocument()
  expect(section.textContent).toContain('екип е\u00a0готов')
  expect(s.getByRole('link', { name: '+359 887 886 166' })).toHaveAttribute('href', 'tel:+359887886166')
  expect(s.getByRole('link', { name: '+359 885 762 224' })).toHaveAttribute('href', 'tel:+359885762224')
  expect(s.getByText('Пн–Пт 8:00–18:00, Сб 9:00–14:00, Нд почивен ден')).toBeInTheDocument()
  expect(section.querySelector('#zapitvane')).toContainElement(s.getByRole('heading', { level: 2 }))
  expect(s.getByRole('button', { name: 'Изпратете запитване' })).toBeInTheDocument()
})

it('keeps production’s EU poster section last', () => {
  const s = document.getElementById('es-proekt')
  expect([...document.querySelectorAll('main section[id]')].at(-1)).toBe(s)
  expect(s).toHaveTextContent('BG16RFPR001-1.012-1485-C01')
  expect(s.querySelectorAll('a[href="/eu/plakat-ksm-stroy-a3.pdf"]')).toHaveLength(3)
  expect(s.querySelector('a[download="Плакат A3 - КСМ Строй.pdf"]')).not.toBeNull()
  for (const t of ['Безвъзмездна финансова помощ', '24 724,03 евро', 'Цялата отговорност за съдържанието се носи от КСМ СТРОЙ ООД'])
    expect(s).toHaveTextContent(t)
})

// The sections in order (spec §8.1), the floor-by-floor teaser before the
// inquiry, and the opening as the next tasks find it: its H1 first, then
// the Golden Residence half, a link inside section.hero (spec §6.7).
it('runs the opening, the company, the services, the works, the teaser, the inquiry and the EU poster, in that order', () => {
  expect([...document.querySelectorAll('main section[id]')].map((section) => section.id))
    .toEqual(['proekti', 'za-nas', 'uslugi', 'obekti', 'etazhi', 'kontakti', 'es-proekt'])
  expect(document.querySelector('section.hero#proekti a.half.half--gr[href="/projects/golden-residence"]')).not.toBeNull()
  expect(document.querySelector('section.hero#proekti > h1:first-child')).not.toBeNull()
})

// Production's head, and its share image (spec M3/M4 §11): Golden Residence
// at dusk.
it('keeps production’s head and shares Golden Residence at dusk', () => {
  const head = homeModule.meta()
  expect(head).toContainEqual({ title: 'KSM Stroy - Строителна компания в София | Качествено строителство' })
  expect(head).toContainEqual({ property: 'og:image', content: 'https://www.ksmstroy.com/img/gr-dusk-og.jpg' })
})

// The route module (spec §8.1): a page with an inquiry of its own. Its
// preloads (the availability API and both display faces) go out with the
// prerendered document only (ruling C4.10, home.prerender.test.jsx): a route
// `links` export would put them in the head again on every client-side return
// to Home, where they only warn "preloaded but not used". So a render in the
// browser adds none.
it('is a page with an inquiry of its own, and adds no preload in the browser', () => {
  expect(homeModule.handle).toEqual({ inquiry: true })
  expect('links' in homeModule).toBe(false)
  expect(document.head.querySelectorAll('link[rel="preload"]')).toHaveLength(0)
})
