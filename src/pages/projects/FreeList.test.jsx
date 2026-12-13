import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import { buildModel } from '../../explorer/model'
import { MN_UNITS } from '../../explorer/projects/mn.units'
import { BUILDINGS } from './buildings'
import FreeList from './FreeList'

// „Свободни апартаменти“ (FreeList.jsx) with numbers the built-in data does
// not have; the page itself is projects.test.jsx's.

const MN = buildModel(MN_UNITS.modelData({ origin: null }), MN_UNITS)
const free = MN.units.filter((unit) => unit.status === 'available')
// Многофамилна with its first `left` free apartments still free.
const withFree = (left) => ({ ...MN, units: free.map((unit, i) => (i < left ? unit : { ...unit, status: 'sold' })) })
const show = (models, filter) =>
  render(
    <MemoryRouter>
      <FreeList
        buildings={BUILDINGS.map((building) => ({ building, model: models[building.key] }))}
        filter={{ building: 'mn', type: null, band: null, ...filter }}
        onFilter={() => {}}
      />
    </MemoryRouter>,
  )
const sum = () => document.querySelector('.fl__sum').textContent.replace(/\s+/g, ' ').trim()

it('counts the last free apartment in the singular', () => {
  show({ gr: null, mn: withFree(1) })
  expect(sum()).toBe('1 свободен в многофамилната сграда')
})

// Golden Residence's numbers come from the live sheets, Многофамилна's are
// built in: a visitor who chooses it never waits for the other building.
it('lists a building as soon as its own numbers are in', () => {
  show({ gr: null, mn: MN })
  expect(sum()).toBe('16 свободни в многофамилната сграда')
  expect(document.querySelectorAll('a.fl__row')).toHaveLength(10)
  expect(screen.getByRole('button', { name: 'Golden Residence —' })).toHaveAttribute('aria-pressed', 'false')
})

it('waits for the numbers of the building it lists', () => {
  show({ gr: null, mn: MN }, { building: 'gr' })
  expect(sum()).toBe('Зареждаме свободните апартаменти…')
  expect(document.querySelectorAll('a.fl__row')).toHaveLength(0)
})
