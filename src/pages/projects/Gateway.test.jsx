import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import { MN_SNAPSHOT_DATA } from '../../data/mnogofamilna/snapshot'
import { buildModel } from '../../explorer/model'
import { BUILDINGS } from './buildings'
import Gateway from './Gateway'

// Продажби's opening, rendered by itself. Under each picture: the name, the
// place and the free apartments of all, then the bar of the statuses and the
// two actions. The user (2026-12-14) took out the line of the reserved and
// the sold, Многофамилна's date with it, and the line of the free apartments
// by type with their areas, so the pictures take their room: "remove these
// … and bring the title, location and number of free apartments down close
// to the buttons, so the images are more visible". The page's own tests
// (projects.test.jsx) read it with the data in.

const textOf = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const half = (key) => document.querySelector(`.gw__half--${key}`)
const [GR, MN] = BUILDINGS
const MN_MODEL = buildModel(MN_SNAPSHOT_DATA, MN.project)

// Golden Residence before its data; Многофамилна from its dated snapshot.
const opening = () => (
  <MemoryRouter>
    <Gateway
      buildings={[
        { building: GR, model: null, dated: null, total: 192 },
        { building: MN, model: MN_MODEL, dated: '01.12.2025', total: 144 },
      ]}
      onOnly={() => {}}
    />
  </MemoryRouter>
)

it('holds each half’s name, place and free count, then its bar and its actions, and no more', () => {
  render(opening())
  for (const key of ['gr', 'mn']) {
    const body = half(key).querySelector('.gw__body')
    expect([...body.children].map((child) => child.className), key).toEqual(['gw__top', 'sbar', 'gw__act'])
    expect(half(key).querySelector('.gw__rest, .gw__types, .gw__tally, .gw__dated, .gw__area, .gw__dot'), key).toBeNull()
  }
  expect(textOf(half('mn').querySelector('.gw__count'))).toBe('16 свободни от 144')
  // Neither the reserved and the sold, nor the types and their areas, nor
  // Многофамилна's date, in words.
  for (const key of ['gr', 'mn']) expect(textOf(half(key)), key).not.toMatch(/резервиран|продаден|ателие|двустайн|тристайн|м²|по данни/)
  // The bar still tells the statuses, in words to a screen reader.
  expect(half('mn').querySelector('.sbar')).toHaveAttribute('aria-label', '16 свободни, 6 резервирани, 122 продадени')
})
