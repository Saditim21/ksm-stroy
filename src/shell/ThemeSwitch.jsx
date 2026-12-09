import { useEffect, useRef, useSyncExternalStore } from 'react'
import { normalizePathname } from '../utils/pathname'
import { applyTheme, onTheme, readTheme, syncBar } from '../utils/theme'
import { warmThemePictures } from '../utils/themePictures'
import { pageChangesBegun } from './pageChanges'

// The theme switch (polish spec §5, client feedback 2026-12): in the header before „Меню“ (variant
// 'bar') and in the menu ('menu'). It names the theme it switches to,
// „Тъмна тема“ on the light site and „Светла тема“ on the dark one; the bar
// shows only its disc below 1280 px (src/styles/shell.css), the name staying
// its accessible name.
//
// The prerender knows no visitor, so it renders the light site's switch, and
// so does the first client render, which hydrates that HTML
// (useSyncExternalStore's server snapshot); then it follows the page, which
// the head script may already have made dark (src/utils/theme.js). Every
// switch on the page follows every other through the `ksm-theme` event.
//
// The change: inside a circle that grows from the switch, where the browser
// has the View Transitions API and the visitor allows motion; at once
// otherwise. The page's own view-transition names and the doors' rules stand
// aside for it (:root.theme-vt, src/styles/motion.css).
//
// It waits for the pictures the other theme shows (ThemePicture,
// src/components/ui/ThemePicture.jsx), or the new theme would come in over
// their empty places. Pointing at the switch, focusing it or pressing it
// starts loading those near the screen (src/utils/themePictures.js), and a
// click changes the theme once they can be painted, after WAIT_MS at the
// latest; on a page without them, at once. A click while it waits, on either
// switch, starts nothing more. A switch that left the page during the wait,
// or a page change begun in it, changes the theme without the circle
// (changeTheme).

const LABEL = { light: 'Тъмна тема', dark: 'Светла тема' }
const serverTheme = () => 'light'
const WAIT_MS = 900

// One change at a time, the header's switch's or the menu's.
let waiting = false

const warm = () => {
  warmThemePictures()
}

// The page the address bar shows. The router moves it as it finishes a page
// change, before React applies the new page: inside the doors' view
// transition, React applies it a frame after making it (root.jsx), and only
// then counts the change (src/shell/pageChanges.js).
const addressPage = () => normalizePathname(window.location.pathname)

// The circle grows from the switch only where the page is still the one it
// was clicked on. Not from a switch that left it during the wait: the menu's,
// as the menu closed (SiteHeader.jsx), has no place to grow from. Nor after
// a page change that began during the wait, counted as the router set out
// for it (src/shell/pageChanges.js) or already in the address bar: a view
// transition begun after that change's doors would cut them short. Then the
// theme changes at once.
async function changeTheme(next, button) {
  if (waiting) return
  waiting = true
  const changes = pageChangesBegun()
  const page = addressPage()
  try {
    await Promise.race([warmThemePictures(), new Promise((resolve) => { setTimeout(resolve, WAIT_MS) })])
  } finally {
    waiting = false
  }
  const samePage = Boolean(button?.isConnected) && pageChangesBegun() === changes && addressPage() === page
  switchTheme(next, samePage ? button : null)
}

function switchTheme(next, button) {
  const root = document.documentElement
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true
  if (typeof document.startViewTransition !== 'function' || reduce || !button) {
    applyTheme(next)
    return
  }
  const r = button.getBoundingClientRect()
  const x = r.left + r.width / 2
  const y = r.top + r.height / 2
  const end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  root.classList.add('theme-vt')
  const transition = document.startViewTransition(() => applyTheme(next))
  transition.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
      { duration: 700, easing: 'cubic-bezier(.65, 0, .35, 1)', pseudoElement: '::view-transition-new(root)' },
    )
  }).catch(() => {})
  transition.finished.finally(() => root.classList.remove('theme-vt')).catch(() => {})
}

export default function ThemeSwitch({ variant = 'bar' }) {
  const theme = useSyncExternalStore(onTheme, readTheme, serverTheme)
  const button = useRef(null)

  // Once hydrated, the browser bar takes the page's theme.
  useEffect(() => {
    syncBar()
  }, [])

  const label = LABEL[theme]
  return (
    <button
      ref={button}
      type="button"
      className={variant === 'menu' ? 'theme theme--menu' : 'theme'}
      aria-label={label}
      onPointerEnter={warm}
      onPointerDown={warm}
      onFocus={warm}
      onClick={() => changeTheme(theme === 'dark' ? 'light' : 'dark', button.current)}
    >
      <i className="theme__disc" aria-hidden="true" />
      <span className="theme__label" aria-hidden="true">{label}</span>
    </button>
  )
}
