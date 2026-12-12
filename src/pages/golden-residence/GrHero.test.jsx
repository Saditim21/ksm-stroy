import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import GrHero from './GrHero'

// The hero's status bar and its words (client feedback, 2026-12): one piece
// and one phrase for each status that has apartments, in the statuses' order.

const store = vi.hoisted(() => ({ snapshot: null }))
vi.mock('../../data/availability/useAvailability', () => ({ useAvailability: () => store.snapshot }))

const rows = (letter, ...statuses) => statuses.map((status, i) => ({ unit: `${letter} 10${i + 1}`, floor: '1', type: '', area: {}, exposure: '', status, price: '' }))
const ready = (a, b) => ({ status: 'ready', data: { 'golden-residence': { 'block-a': rows('А', ...a), 'block-b': rows('Б', ...b) } } })

function heroWith(snapshot) {
  store.snapshot = snapshot
  const { container } = render(<MemoryRouter><GrHero /></MemoryRouter>)
  return {
    words: [...container.querySelectorAll('.grhero__words > span')].map((word) => word.textContent.replace(/\s+/g, ' ')),
    bar: [...container.querySelectorAll('.grhero__bar i')].map((piece) => [piece.className, piece.style.flexGrow]),
    free: container.querySelector('.fact--free').textContent.replace(/\s+/g, ' ').trim(),
  }
}

it('shows all four statuses, each by its count, in the singular for one', () => {
  const { words, bar } = heroWith(ready(['Свободен', 'Свободен', 'Резервиран'], ['Продаден', 'Продаден', 'Блокиран']))
  expect(words).toEqual(['2 свободни', '1 резервиран', '2 продадени', '1 блокиран'])
  expect(bar).toEqual([['s-free', '2'], ['s-reserved', '1'], ['s-sold', '2'], ['s-blocked', '1']])
})

it('gives a status with no apartments neither a piece nor words', () => {
  const { words, bar, free } = heroWith(ready(['Продаден'], ['Продаден', 'Резервиран']))
  expect(words).toEqual(['1 резервиран', '2 продадени'])
  expect(bar.map(([look]) => look)).toEqual(['s-reserved', 's-sold'])
  expect(free).toBe('0 свободни в момента')
})

// The rows built into the site, which a block has when its sheet did not load
// (src/data/availability/store.js), are not of this moment: the explorer's
// notice says so (StaleNotice.jsx), and the hero must not say otherwise.
it('says „в момента“ of live rows alone', () => {
  const rowsIn = ready(['Свободен', 'Свободен'], ['Свободен'])
  const from = (a, b, rest = 'live') => ({ ...rowsIn, origin: { 'golden-residence': { 'block-a': a, 'block-b': b, garages: rest, parking: rest } } })
  expect(heroWith(from('live', 'live')).free).toBe('3 свободни в момента')
  expect(heroWith(from('live', 'built-in')).free).toBe('3 свободни')
  expect(heroWith(from('built-in', 'built-in', 'built-in')).free).toBe('3 свободни')
  // The garages' rows are none of the hero's.
  expect(heroWith(from('live', 'live', 'built-in')).free).toBe('3 свободни в момента')
})

it('shows — and an empty bar until the data arrives', () => {
  expect(heroWith({ status: 'loading', data: null })).toEqual({ words: [], bar: [], free: '— свободни в момента' })
})
