import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import ThemePicture from '../components/ui/ThemePicture'
import { mockMatchMedia } from '../test/media'
import { THEME_KEY } from '../utils/theme'
import { PageChanges } from './pageChanges'
import ThemeSwitch from './ThemeSwitch'

// Polish spec §5: the switch before „Меню“ and in the menu. It names what it
// switches to, „Тъмна тема“ on the light site and „Светла тема“ on the dark
// one, and flips the theme without the circle where there is no View
// Transitions API (jsdom has none): at once on a page without pictures that
// follow the theme, and on one with them once the other theme's are ready
// (src/utils/themePictures.js), 900 ms at most.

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

// A page with a picture that follows the theme (ThemePicture), on screen.
// jsdom lays nothing out and decodes nothing: the test places the pictures
// and settles each decode() itself.
const image = (path) => ({ path, w: 2400, h: 1380, widths: [800, 1600], color: '#888888' })
const onScreen = { top: 0, bottom: 600, left: 0, right: 900, width: 900, height: 600, x: 0, y: 0 }

const picture = <ThemePicture light={{ image: image('/img/house-light') }} dark={{ image: image('/img/house-dusk') }} alt="" sizes="100vw" />

// Renders `tree` (made of the switches to show) with its pictures on screen,
// each decode() left for the test to settle. `rerender` shows other switches
// beside the same picture.
function onPage(tree, switches) {
  const decodes = new Map()
  HTMLImageElement.prototype.decode = function decode() {
    return new Promise((resolve) => decodes.set(this, resolve))
  }
  const view = render(tree(switches))
  for (const shown of view.container.querySelectorAll('picture')) shown.getBoundingClientRect = () => onScreen
  const img = (theme) => view.container.querySelector(`picture.only-${theme} img`)
  return {
    img,
    decoded: (theme) => decodes.get(img(theme)),
    decoding: (theme) => decodes.has(img(theme)),
    rerender: (others) => view.rerender(tree(others)),
  }
}

function pageWithPicture(switches = <ThemeSwitch />) {
  return onPage((shown) => <>{shown}{picture}</>, switches)
}

// The same page in a router, its switch in the shell as the header's is,
// counting the page changes as the site does (App, root.jsx): Начало shown,
// За нас shown at once, Контакти loading for good.
function routedPageWithPicture() {
  const router = createMemoryRouter([
    {
      path: '/',
      element: (
        <>
          <PageChanges />
          <ThemeSwitch />
          {picture}
          <Outlet />
        </>
      ),
      children: [
        { index: true, element: <p>Начало</p> },
        { path: 'about', element: <p>За нас</p> },
        { path: 'contact', loader: () => new Promise(() => {}), element: <p>Контакти</p> },
      ],
    },
  ])
  return { router, ...onPage(() => <RouterProvider router={router} />) }
}

// A browser with the View Transitions API, each transition's change made at
// once: what it is asked to start.
function viewTransitions() {
  const started = vi.fn((change) => {
    change()
    return { ready: Promise.resolve(), finished: Promise.resolve(), updateCallbackDone: Promise.resolve(), skipTransition() {} }
  })
  document.startViewTransition = started
  return started
}

const theme = () => document.documentElement.getAttribute('data-theme') ?? 'light'

// Lets every pending promise run, and React render what they changed.
const settle = () => act(async () => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve()
})

it('waits for the other theme’s pictures before it switches, 900 ms at most', async () => {
  vi.useFakeTimers()
  try {
    const page = pageWithPicture()

    fireEvent.click(screen.getByRole('button', { name: 'Тъмна тема' }))
    await settle()
    // The dark picture loads, and the theme waits for it.
    expect(page.img('dark')).toHaveAttribute('loading', 'eager')
    expect(theme()).toBe('light')
    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(theme()).toBe('light')

    page.decoded('dark')()
    await settle()
    expect(theme()).toBe('dark')
    expect(screen.getByRole('button', { name: 'Светла тема' })).toBeInTheDocument()

    // Back to light: a picture that is not ready by 900 ms waits no longer.
    fireEvent.click(screen.getByRole('button', { name: 'Светла тема' }))
    await settle()
    expect(page.decoding('light')).toBe(true)
    await act(() => vi.advanceTimersByTimeAsync(899))
    expect(theme()).toBe('dark')
    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(theme()).toBe('light')
  } finally {
    vi.useRealTimers()
    delete HTMLImageElement.prototype.decode
  }
})

it('starts nothing more on a second click while it waits', async () => {
  vi.useFakeTimers()
  const changes = vi.fn()
  window.addEventListener('ksm-theme', changes)
  try {
    const page = pageWithPicture(<><ThemeSwitch /><ThemeSwitch variant="menu" /></>)
    const [bar, menu] = screen.getAllByRole('button', { name: 'Тъмна тема' })

    fireEvent.click(bar)
    await settle()
    fireEvent.click(bar)
    fireEvent.click(menu)
    await settle()
    page.decoded('dark')()
    await settle()
    await act(() => vi.advanceTimersByTimeAsync(2000))

    expect(theme()).toBe('dark')
    expect(changes).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
  } finally {
    window.removeEventListener('ksm-theme', changes)
    vi.useRealTimers()
    delete HTMLImageElement.prototype.decode
  }
})

// The circle grows from the switch where the browser has view transitions
// and the visitor allows motion, once the pictures are ready.
it('changes the theme inside the circle, where the browser can and motion is allowed', async () => {
  vi.useFakeTimers()
  const restore = mockMatchMedia()
  const started = viewTransitions()
  try {
    const page = pageWithPicture()

    fireEvent.click(screen.getByRole('button', { name: 'Тъмна тема' }))
    await settle()
    expect(started).not.toHaveBeenCalled()
    page.decoded('dark')()
    await settle()

    expect(started).toHaveBeenCalledTimes(1)
    expect(theme()).toBe('dark')
  } finally {
    restore()
    delete document.startViewTransition
    vi.useRealTimers()
    delete HTMLImageElement.prototype.decode
  }
})

// The menu's switch leaves the page as the menu closes (SiteHeader.jsx),
// which may be over before the wait is. The circle would grow from where
// that switch is not: the theme changes at once.
it('changes the theme at once, without the circle, where its switch left the page during the wait', async () => {
  vi.useFakeTimers()
  const restore = mockMatchMedia()
  const started = viewTransitions()
  try {
    const page = pageWithPicture(<ThemeSwitch variant="menu" />)

    fireEvent.click(screen.getByRole('button', { name: 'Тъмна тема' }))
    await settle()
    page.rerender(null)
    expect(screen.queryByRole('button')).toBeNull()
    await act(() => vi.advanceTimersByTimeAsync(900))

    expect(started).not.toHaveBeenCalled()
    expect(theme()).toBe('dark')
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
  } finally {
    restore()
    delete document.startViewTransition
    vi.useRealTimers()
    delete HTMLImageElement.prototype.decode
  }
})

// A page change begun during the wait brings its doors, a view transition
// of React's (root.jsx). The circle's, begun after it, would cut the doors
// short: the theme changes at once, whether the new page is shown already or
// still loading.
it.each([
  ['shown at once', '/about'],
  ['still loading', '/contact'],
])('changes the theme at once, without the circle, where a page change began during the wait (%s)', async (_, path) => {
  vi.useFakeTimers()
  const restore = mockMatchMedia()
  const started = viewTransitions()
  try {
    const { router } = routedPageWithPicture()

    fireEvent.click(screen.getByRole('button', { name: 'Тъмна тема' }))
    await settle()
    act(() => {
      router.navigate(path)
    })
    await settle()
    expect(router.state.navigation.location?.pathname ?? router.state.location.pathname).toBe(path)
    await act(() => vi.advanceTimersByTimeAsync(900))

    expect(started).not.toHaveBeenCalled()
    expect(theme()).toBe('dark')
    expect(screen.getByRole('button', { name: 'Светла тема' })).toBeInTheDocument()
  } finally {
    restore()
    delete document.startViewTransition
    vi.useRealTimers()
    delete HTMLImageElement.prototype.decode
  }
})

// A page change with nothing to load moves the address bar at once, and
// React applies the new page, and counts the change, a frame later, inside
// its view transition (root.jsx). A wait that ends in that frame finds the
// address bar moved: the theme changes at once.
it('changes the theme at once, without the circle, where the address bar moved to another page during the wait', async () => {
  vi.useFakeTimers()
  const restore = mockMatchMedia()
  const started = viewTransitions()
  const address = window.location.href
  try {
    pageWithPicture()

    fireEvent.click(screen.getByRole('button', { name: 'Тъмна тема' }))
    await settle()
    window.history.pushState(null, '', '/about')
    await act(() => vi.advanceTimersByTimeAsync(900))

    expect(started).not.toHaveBeenCalled()
    expect(theme()).toBe('dark')
  } finally {
    window.history.replaceState(null, '', address)
    restore()
    delete document.startViewTransition
    vi.useRealTimers()
    delete HTMLImageElement.prototype.decode
  }
})

// A hash on the same page is no page change.
it('keeps the circle where only the hash moved during the wait', async () => {
  vi.useFakeTimers()
  const restore = mockMatchMedia()
  const started = viewTransitions()
  const address = window.location.href
  try {
    pageWithPicture()

    fireEvent.click(screen.getByRole('button', { name: 'Тъмна тема' }))
    await settle()
    window.history.pushState(null, '', '#ekip')
    await act(() => vi.advanceTimersByTimeAsync(900))

    expect(started).toHaveBeenCalledTimes(1)
    expect(theme()).toBe('dark')
  } finally {
    window.history.replaceState(null, '', address)
    restore()
    delete document.startViewTransition
    vi.useRealTimers()
    delete HTMLImageElement.prototype.decode
  }
})

it('warms the pictures when the pointer or the focus reaches it', async () => {
  try {
    for (const reach of [fireEvent.pointerEnter, fireEvent.pointerDown, fireEvent.focus]) {
      const page = pageWithPicture()
      expect(page.img('dark')).toHaveAttribute('loading', 'lazy')

      reach(screen.getByRole('button', { name: 'Тъмна тема' }))

      expect(page.img('dark')).toHaveAttribute('loading', 'eager')
      expect(page.decoding('dark')).toBe(true)
      expect(theme()).toBe('light')
      document.body.innerHTML = ''
    }
  } finally {
    delete HTMLImageElement.prototype.decode
  }
})
