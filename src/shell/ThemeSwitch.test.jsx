import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { THEME_KEY } from '../utils/theme'
import ThemeSwitch from './ThemeSwitch'

// Polish spec §5: the switch before „Меню“ and in the menu. It names what it
// switches to, „Тъмна тема“ on the light site and „Светла тема“ on the dark
// one, and flips the theme at once where there is no View Transitions API
// (jsdom has none).

afterEach(() => {
  document.documentElement.removeAttribute('data-theme')
  localStorage.clear()
  vi.restoreAllMocks()
})

it('offers the dark theme on the light site, and switches to it', async () => {
  render(<ThemeSwitch />)
  const button = screen.getByRole('button', { name: 'Тъмна тема' })

  await userEvent.click(button)

  expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  expect(localStorage.getItem(THEME_KEY)).toBe('dark')
  expect(screen.getByRole('button', { name: 'Светла тема' })).toBe(button)
})

it('switches back to light', async () => {
  render(<ThemeSwitch />)
  await userEvent.click(screen.getByRole('button', { name: 'Тъмна тема' }))
  await userEvent.click(screen.getByRole('button', { name: 'Светла тема' }))

  expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
  expect(localStorage.getItem(THEME_KEY)).toBe('light')
})

it('follows a switch made elsewhere on the page (the menu’s, the header’s)', async () => {
  render(<><ThemeSwitch /><ThemeSwitch variant="menu" /></>)
  const [first] = screen.getAllByRole('button', { name: 'Тъмна тема' })

  await userEvent.click(first)

  expect(screen.getAllByRole('button', { name: 'Светла тема' })).toHaveLength(2)
})

// The prerendered page is light; a visitor who chose dark has data-theme set
// by the head script before React hydrates. The first client render must
// still match the HTML, then the label follows the page.
it('hydrates over a dark page with no mismatch, then names the light theme', async () => {
  const html = renderToString(<ThemeSwitch />)
  document.documentElement.setAttribute('data-theme', 'dark')
  const container = document.createElement('div')
  container.innerHTML = html
  document.body.appendChild(container)
  const errors = []
  const logged = vi.spyOn(console, 'error')
  let root
  await act(async () => {
    root = hydrateRoot(container, <ThemeSwitch />, { onRecoverableError: (error) => errors.push(error) })
  })

  expect(errors).toEqual([])
  expect(logged.mock.calls).toEqual([])
  expect(container.querySelector('button').getAttribute('aria-label')).toBe('Светла тема')
  act(() => root.unmount())
  container.remove()
})
