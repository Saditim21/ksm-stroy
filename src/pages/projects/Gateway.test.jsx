import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import { MN_SNAPSHOT_DATA } from '../../data/mnogofamilna/snapshot'
import { buildModel } from '../../explorer/model'
import { BUILDINGS } from './buildings'
import Gateway from './Gateway'

// Продажби's opening, rendered by itself: what its lines hold before the
// data, and as the data changes, so that nothing in it moves (B3's review;
// projects.css keeps each part's room, and smoke's still opening measures
// it). The page's own tests (projects.test.jsx) read it with the data in;
// the store they share keeps it, so this sets the numbers itself.

const textOf = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const half = (key) => document.querySelector(`.gw__half--${key}`)
const parts = (key, line) => [...half(key).querySelector(line).children]
const [GR, MN] = BUILDINGS
const MN_MODEL = buildModel(MN_SNAPSHOT_DATA, MN.project)

// Golden Residence before its data; Многофамилна from its snapshot, dated
// `dated`, or live (null).
const opening = (dated) => (
  <MemoryRouter>
    <Gateway
      buildings={[
        { building: GR, model: null, dated: null, total: 192 },
        { building: MN, model: MN_MODEL, dated, total: 144 },
      ]}
      onOnly={() => {}}
    />
  </MemoryRouter>
)

// Многофамилна's numbers are its dated snapshot's until its sheets are
// live; then its date goes, and its part stays, empty, so the line keeps
// its room and nothing under it moves. Golden Residence's are never dated.
it('keeps the room of Многофамилна’s date when its numbers come live', () => {
  const { rerender } = render(opening('01.12.2025'))
  expect(parts('mn', '.gw__rest').map(textOf)).toEqual(['6 резервирани, 122 продадени', '· по данни към 01.12.2025'])
  expect(parts('mn', '.gw__rest').map((part) => part.className)).toEqual(['gw__tally', 'gw__dated'])
  expect(parts('mn', '.gw__rest')[1]).not.toHaveAttribute('data-gone')

  rerender(opening(null))
  const [tally, date] = parts('mn', '.gw__rest')
  expect(textOf(tally)).toBe('6 резервирани, 122 продадени')
  expect(date).toHaveClass('gw__dated')
  expect(date).toHaveAttribute('data-gone')
  expect(textOf(date)).toBe('')

  expect(parts('gr', '.gw__rest').map((part) => part.className)).toEqual(['gw__tally'])
  expect(textOf(half('gr').querySelector('.gw__rest'))).toBe('')
})

// Each type's part names its type, by which projects.css keeps the room of
// its widest count.
it('names each type’s part, the room of its count, „—“ until the data', () => {
  render(opening('01.12.2025'))
  expect(parts('gr', '.gw__types').map((part) => part.dataset.type ?? part.className)).toEqual(['Ателие', '2-стаен', '3-стаен', 'gw__area'])
  expect(parts('gr', '.gw__types').map(textOf)).toEqual(['— ателиета', '· — двустайни', '· — тристайни', '· от — до — м²'])
  expect(parts('mn', '.gw__types').map((part) => part.dataset.type ?? part.className)).toEqual(['2-стаен', '3-стаен', 'gw__area'])
  expect(parts('mn', '.gw__types').map(textOf)).toEqual(['6 двустайни', '· 10 тристайни', '· от 63,84 до 100,75 м²'])
})
