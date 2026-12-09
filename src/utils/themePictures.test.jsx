import { render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ThemePicture from '../components/ui/ThemePicture'
import { warmThemePictures } from './themePictures'

// The theme switch's warm-up (client feedback 2026-12): the other theme's
// pictures near the screen load, and the promise resolves once they can be
// painted. jsdom lays nothing out and decodes nothing: the test places the
// pictures (getBoundingClientRect) and settles each decode() itself.

const image = (path) => ({ path, w: 2400, h: 1380, widths: [800, 1600], color: '#888888' })
const Pair = ({ name }) => (
  <div data-pair={name}>
    <ThemePicture light={{ image: image(`/img/${name}-light`) }} dark={{ image: image(`/img/${name}-dusk`) }} alt="" sizes="100vw" />
  </div>
)

const SCREEN = 800
const pictureOf = (container, name, theme) => container.querySelector(`[data-pair="${name}"] picture.only-${theme}`)
const imgOf = (container, name, theme) => pictureOf(container, name, theme).querySelector('img')

// The picture on show lies `top` px from the top of the screen.
function placeAt(picture, top, height = 400) {
  picture.getBoundingClientRect = () => ({ top, bottom: top + height, left: 0, right: 900, width: 900, height, x: 0, y: top })
}

// Each <img>'s decode(), to settle by hand.
let decodes
let innerHeight
beforeEach(() => {
  decodes = new Map()
  HTMLImageElement.prototype.decode = function decode() {
    return new Promise((resolve, reject) => decodes.set(this, { resolve, reject }))
  }
  innerHeight = window.innerHeight
  window.innerHeight = SCREEN
})

afterEach(() => {
  delete HTMLImageElement.prototype.decode
  window.innerHeight = innerHeight
  document.documentElement.removeAttribute('data-theme')
})

// Whether `promise` has settled once every pending microtask has run.
async function settled(promise) {
  let done = false
  promise.then(() => { done = true }, () => { done = true })
  for (let i = 0; i < 10; i += 1) await Promise.resolve()
  return done
}

it('loads the hidden pictures near the screen and resolves when they decode', async () => {
  const { container } = render(<><Pair name="here" /><Pair name="next" /><Pair name="far" /><Pair name="above" /><Pair name="off" /></>)
  placeAt(pictureOf(container, 'here', 'light'), 120)
  placeAt(pictureOf(container, 'next', 'light'), 1500)
  placeAt(pictureOf(container, 'far', 'light'), 1700)
  placeAt(pictureOf(container, 'above', 'light'), -1300)
  // `off` is not laid out (display: none at this width, say): no box.

  const warm = warmThemePictures()

  // The two within a screen of the viewport load now, painted in the frame
  // that shows them; the others wait, lazy, as they were.
  for (const name of ['here', 'next']) {
    expect(imgOf(container, name, 'dark')).toHaveAttribute('loading', 'eager')
    expect(imgOf(container, name, 'dark')).toHaveAttribute('decoding', 'sync')
  }
  for (const name of ['far', 'above', 'off']) {
    expect(imgOf(container, name, 'dark')).toHaveAttribute('loading', 'lazy')
    expect(decodes.has(imgOf(container, name, 'dark'))).toBe(false)
  }
  // The pictures on show are left alone.
  expect(decodes.has(imgOf(container, 'here', 'light'))).toBe(false)

  expect(await settled(warm)).toBe(false)
  decodes.get(imgOf(container, 'here', 'dark')).resolve()
  expect(await settled(warm)).toBe(false)
  // A picture that fails to load holds nothing up.
  decodes.get(imgOf(container, 'next', 'dark')).reject(new DOMException('The source image cannot be decoded.', 'EncodingError'))
  expect(await settled(warm)).toBe(true)
  await expect(warm).resolves.toBeUndefined()
})

it('warms the light pictures on the dark site', async () => {
  document.documentElement.setAttribute('data-theme', 'dark')
  const { container } = render(<Pair name="here" />)
  placeAt(pictureOf(container, 'here', 'dark'), 0)

  const warm = warmThemePictures()

  expect(decodes.has(imgOf(container, 'here', 'light'))).toBe(true)
  expect(decodes.has(imgOf(container, 'here', 'dark'))).toBe(false)
  decodes.get(imgOf(container, 'here', 'light')).resolve()
  await expect(warm).resolves.toBeUndefined()
})

it('resolves at once on a page without any', async () => {
  vi.useFakeTimers()
  try {
    expect(await settled(warmThemePictures())).toBe(true)

    // Nor does a page wait for pictures far from the screen.
    const { container } = render(<Pair name="far" />)
    placeAt(pictureOf(container, 'far', 'light'), 5000)
    expect(await settled(warmThemePictures())).toBe(true)
  } finally {
    vi.useRealTimers()
  }
})
