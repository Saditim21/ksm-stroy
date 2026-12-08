import { fireEvent } from '@testing-library/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { guardDoubleClicks } from './doubleClick'

// A double click opens one thing: its second click, and the press before it,
// count only where the first one was (src/utils/doubleClick.js). `detail` is
// the browser's count of the quick clicks at one point.

const clicked = vi.fn()
const pressed = vi.fn()
const at = (id) => document.getElementById(id)
// One click of a series, as the browser sends it. Returns whether each event
// kept its default action.
const click = (id, detail = 1) => [fireEvent.mouseDown(at(id), { detail }), fireEvent.click(at(id), { detail })]
const KEPT = [true, true]
const DROPPED = [false, false]
const heard = () => [...clicked.mock.calls, ...pressed.mock.calls]

let remove
beforeEach(() => {
  document.body.innerHTML = `
    <button id="row">Вижте етажа</button>
    <a id="logo">КСМ Строй</a>
    <div role="dialog"><button id="unit">А 508</button><button id="plus">+</button></div>
    <dialog open><button id="close">Затворете</button></dialog>`
  // The page's own listeners, as React's: on the document.
  document.addEventListener('click', clicked)
  document.addEventListener('mousedown', pressed)
  remove = guardDoubleClicks()
})

afterEach(() => {
  remove()
  document.removeEventListener('click', clicked)
  document.removeEventListener('mousedown', pressed)
  vi.clearAllMocks()
  document.body.innerHTML = ''
  window.history.replaceState(null, '', '/')
})

describe('the second click of a double click', () => {
  it.each([
    ['in a dialog the first one opened', 'row', 'unit'],
    ['on the page behind a dialog it closed', 'unit', 'logo'],
    ['in a dialog over the first one’s', 'unit', 'close'],
  ])('does nothing %s', (_, first, second) => {
    expect(click(first)).toEqual(KEPT)
    expect(heard()).toHaveLength(2)
    expect(click(second, 2)).toEqual(DROPPED)
    expect(click(second, 3)).toEqual(DROPPED)
    expect(heard()).toHaveLength(2)

    // A new click there is the visitor's own.
    expect(click(second)).toEqual(KEPT)
    expect(heard()).toHaveLength(4)
  })

  it('does nothing on another page than the first one’s', () => {
    click('row')
    window.history.replaceState(null, '', '/about')
    expect(click('row', 2)).toEqual(DROPPED)
    expect(heard()).toHaveLength(2)
  })

  // A floor in the address is no other page.
  it('counts where only the address’s query or hash has changed', () => {
    click('row')
    window.history.replaceState(null, '', '/?floor=5#explorer')
    expect(click('row', 2)).toEqual(KEPT)
  })
})

it.each([
  ['inside one dialog', 'plus', 'unit'],
  ['on the page', 'row', 'logo'],
])('counts every quick click %s', (_, one, other) => {
  for (const [id, detail] of [[one, 1], [one, 2], [one, 3], [other, 4]]) expect(click(id, detail)).toEqual(KEPT)
  expect(clicked).toHaveBeenCalledTimes(4)
})

// Enter and Space click with no count, and so does a script.
it('counts a key’s click anywhere', () => {
  click('row')
  expect(fireEvent.click(at('unit'), { detail: 0 })).toBe(true)
  expect(clicked).toHaveBeenCalledTimes(2)
})

it('drops nothing once removed', () => {
  click('row')
  remove()
  expect(click('unit', 2)).toEqual(KEPT)
})
