import { render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { rulesOf } from '../../test/css'
import ThemePicture from './ThemePicture'

// Two pictures in one place, the light theme's and the dark one's (client
// feedback 2026-12): the page's theme shows one of them, in CSS alone. jsdom
// applies a <style>, so the test puts the site's own rules for the two
// (src/index.css) on the page and asks what shows.

const image = (path, color) => ({ path, w: 2400, h: 1380, widths: [800, 1600, 2400], color })
const LIGHT = { image: image('/img/house-light', '#AAA8A2') }
const DARK = {
  image: image('/img/house-dusk', '#433C30'),
  art: { media: '(max-width: 900px)', image: image('/img/house-dusk-m', '#494034') },
  sizes: '(max-width: 900px) 60vh, 100vw',
}

let style
beforeEach(() => {
  const rules = rulesOf('src/index.css').filter(({ selectors }) => selectors.some((selector) => /\.only-(light|dark)\b/.test(selector)))
  style = document.createElement('style')
  style.textContent = rules
    .map(({ selector, declarations }) => `${selector} { ${declarations.map(({ prop, value }) => `${prop}: ${value}`).join('; ')} }`)
    .join('\n')
  document.head.append(style)
})

afterEach(() => {
  style.remove()
  document.documentElement.removeAttribute('data-theme')
})

const pictures = (container) => ({
  light: container.querySelector('picture.only-light'),
  dark: container.querySelector('picture.only-dark'),
})

it('shows the light picture, and the dark one only under data-theme="dark"', () => {
  const { container } = render(<ThemePicture light={LIGHT} dark={DARK} alt="Golden Residence" sizes="100vw" priority />)
  const { light, dark } = pictures(container)

  // Both are in the page, the light one first, each with its own files.
  expect([...container.querySelectorAll('picture')]).toEqual([light, dark])
  expect(light.querySelector('img')).toHaveAttribute('src', '/img/house-light-2400.webp')
  expect(dark.querySelector('img')).toHaveAttribute('src', '/img/house-dusk-2400.webp')
  expect(dark.querySelector('source[media="(max-width: 900px)"]')).toHaveAttribute('srcset', expect.stringContaining('/img/house-dusk-m-800.avif 800w'))
  // The shared alt, and each its sizes: the dark one's own, else the shared.
  expect(light.querySelector('img')).toHaveAttribute('alt', 'Golden Residence')
  expect(dark.querySelector('img')).toHaveAttribute('alt', 'Golden Residence')
  expect(light.querySelector('source').getAttribute('sizes')).toBe('100vw')
  expect(dark.querySelector('source').getAttribute('sizes')).toBe('(max-width: 900px) 60vh, 100vw')

  expect(light).toBeVisible()
  expect(dark).not.toBeVisible()

  document.documentElement.setAttribute('data-theme', 'dark')
  expect(light).not.toBeVisible()
  expect(dark).toBeVisible()

  // The site's own display for a picture (Tailwind's .block, a page's
  // `.half__media picture`) never shows the hidden one: the rules outweigh
  // a class and an element.
  for (const selector of ['.only-light', '.only-dark']) {
    const rule = rulesOf('src/index.css').find(({ selectors }) => selectors.some((each) => each.endsWith(selector)))
    expect(rule.selectors.every((each) => each.startsWith(':root'))).toBe(true)
  }
})

it('loads only the light one by itself', () => {
  const { container } = render(<ThemePicture light={LIGHT} dark={DARK} alt="" sizes="100vw" priority />)
  const { light, dark } = pictures(container)
  expect(light.querySelector('img')).toHaveAttribute('loading', 'eager')
  expect(light.querySelector('img')).toHaveAttribute('fetchpriority', 'high')
  expect(dark.querySelector('img')).toHaveAttribute('loading', 'lazy')
  expect(dark.querySelector('img')).not.toHaveAttribute('fetchpriority')

  const second = render(<ThemePicture light={LIGHT} dark={DARK} alt="" sizes="100vw" eager fetchPriority="low" />)
  const next = pictures(second.container)
  expect(next.light.querySelector('img')).toHaveAttribute('loading', 'eager')
  expect(next.light.querySelector('img')).toHaveAttribute('fetchpriority', 'low')
  expect(next.dark.querySelector('img')).toHaveAttribute('loading', 'lazy')
  expect(next.dark.querySelector('img')).not.toHaveAttribute('fetchpriority')
})

it('gives each picture its own framing class', () => {
  const { container } = render(
    <ThemePicture light={{ ...LIGHT, imgClassName: 'day' }} dark={{ ...DARK, imgClassName: 'night' }} alt="" sizes="100vw" />,
  )
  const { light, dark } = pictures(container)
  expect(light.querySelector('img')).toHaveClass('day')
  expect(dark.querySelector('img')).toHaveClass('night')
})
