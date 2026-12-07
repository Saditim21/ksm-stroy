// The site's two themes (client feedback 2026-12): light, the default, and
// dark, the visitor's choice, kept in localStorage under `ksm-theme-2` (the
// older `ksm-theme` held a dark default and is never read) and written on
// <html> as data-theme="dark". src/index.css holds the values.
//
// - THEME_SCRIPT runs in <head> while the HTML is parsed (src/root.jsx, after
//   the motion gate), so a visitor who chose dark never sees the light page
//   first. Plain ES5 in one try block, as the other head scripts are: it
//   writes the attribute only, never the theme-color meta, which React owns
//   until it has hydrated; ThemeSwitch puts that right once it mounts.
// - applyTheme() is the switch's: the attribute, the stored choice, the
//   browser bar's colour, and a `ksm-theme` event for every switch on the
//   page (the header's and the menu's).

export const THEME_KEY = 'ksm-theme-2'

// The browser bar's colour for each theme: the onyx of each, as
// public/site.webmanifest has the light one.
export const BAR_COLOUR = { light: '#F6F2EA', dark: '#0E0D0B' }

export const THEME_SCRIPT = `(function(){try{if(window.localStorage.getItem('${THEME_KEY}')==='dark')document.documentElement.setAttribute('data-theme','dark')}catch(e){}})()`

/** The theme on the page now: 'light' or 'dark'. */
export function readTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

/** Sets the browser bar to `theme`'s colour. */
export function syncBar(theme = readTheme()) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOUR[theme])
}

/** Puts `theme` ('light' or 'dark') on the page, remembers it, and tells the switches. */
export function applyTheme(theme) {
  const root = document.documentElement
  if (theme === 'dark') root.setAttribute('data-theme', 'dark')
  else root.removeAttribute('data-theme')
  try {
    window.localStorage.setItem(THEME_KEY, theme === 'dark' ? 'dark' : 'light')
  } catch {
    // Storage blocked: the theme holds for this page only.
  }
  syncBar(theme)
  window.dispatchEvent(new Event('ksm-theme'))
}

/** Calls `listener` on every theme change; returns the unsubscribe. */
export function onTheme(listener) {
  window.addEventListener('ksm-theme', listener)
  return () => window.removeEventListener('ksm-theme', listener)
}
