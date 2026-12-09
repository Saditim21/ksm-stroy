import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { expect, it } from 'vitest'
import { ConsentField } from './InquiryFields'

// The consent (client feedback 2026-12, B5): the tick box and its words are
// one label, so a tap on either ticks it, and a second unticks it.
function Consent() {
  const [checked, setChecked] = useState(false)
  return <ConsentField checked={checked} onChange={(event) => setChecked(event.target.checked)} />
}

it('ticks the consent on a tap on its box or on its words', () => {
  render(<Consent />)
  const box = screen.getByRole('checkbox', { name: /Съгласен съм КСМ Строй да използва данните ми/ })
  expect(box).not.toBeChecked()
  fireEvent.click(screen.getByText(/Съгласен съм КСМ Строй/))
  expect(box).toBeChecked()
  fireEvent.click(box)
  expect(box).not.toBeChecked()
  // The box and its words share one label, the line's whole target.
  expect(box.closest('label')).toBe(screen.getByText(/Съгласен съм КСМ Строй/).closest('label'))
  expect(box.closest('label')).toHaveClass('consent')
})
