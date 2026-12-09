import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import { BUILDINGS } from './buildings'
import FloorLedger from './FloorLedger'

// Golden Residence's numbers come from its API, which a cold start can hold up
// to 10 s (then the sheets, then the data built into the site). Before they
// are in, every floor is there, a link to its floor that works at once, its
// words „— свободни“ over an empty bar, never a zero (src/explorer/
// FloorList.jsx), and every count of the buildings and the blocks „—“. The
// page's own tests (projects.test.jsx) read the rows once the data is in; the
// store they share keeps it, so this renders the ledger itself, with no
// numbers yet.

const textOf = (element) => element.textContent.replace(/\s+/g, ' ').trim()

it('lists every floor before the numbers, each a link to its floor, every count „—“', () => {
  render(
    <MemoryRouter>
      <FloorLedger buildings={BUILDINGS.map((building) => ({ building, model: null }))} />
    </MemoryRouter>,
  )
  const rows = [...document.querySelectorAll('#etazhi a.flr')]
  expect(rows).toHaveLength(16)
  expect(rows[0]).toHaveAttribute('href', '/projects/golden-residence/block-a?floor=8')
  expect(rows[8]).toHaveAttribute('href', '/projects/golden-residence/block-b?floor=8')
  for (const row of rows) {
    expect(textOf(row.querySelector('.flr__words'))).toBe('— свободни')
    expect(row).toHaveAttribute('data-colour', 'unknown')
  }

  const group = (name) => within(screen.getByRole('group', { name }))
  expect(group('Сграда').getAllByRole('button').map(textOf)).toEqual(['Golden Residence · — свободни', 'Многофамилна сграда · — свободни'])
  expect(group('Блок').getAllByRole('button').map(textOf)).toEqual(['Блок А — свободни', 'Блок Б — свободни'])
  expect(screen.getAllByRole('heading', { level: 3 }).map(textOf)).toEqual(['Блок А — свободни', 'Блок Б — свободни'])
})
