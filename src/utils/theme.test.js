import { afterEach, describe, expect, it, vi } from 'vitest'
import { THEME_KEY, THEME_SCRIPT, applyTheme, readTheme } from './theme'

// Client feedback 2026-12: the site is light by default; dark is the visitor's
// choice, remembered in localStorage under `ksm-theme-2` (the old `ksm-theme`
// is never read) and set on <html> as data-theme="dark" before the first paint
// by an inline script in <head>.

afterEach(() => {
  document.documentElement.removeAttribute('data-theme')
  localStorage.clear()
  document.head.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.remove())
  vi.restoreAllMocks()
})

const runScript = () => new Function(THEME_SCRIPT)()
const mockMatchMedia = (queries) => {
  window.matchMedia = vi.fn((query) => ({ matches: Boolean(queries[query]), media: query, addEventListener() {}, removeEventListener() {} }))
}

describe('THEME_SCRIPT', () => {
  it('sets data-theme="dark" for a dark choice under ksm-theme-2', () => {
    localStorage.setItem('ksm-theme-2', 'dark')
    runScript()
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })

  it('leaves <html> light for nothing stored, a light choice, an old „ksm-theme“ dark, blocked storage and a dark OS setting', () => {
    mockMatchMedia({ '(prefers-color-scheme: dark)': true })
    const stores = [{}, { 'ksm-theme-2': 'light' }, { 'ksm-theme': 'dark' }, { 'ksm-theme-2': 'sepia' }]
    for (const store of stores) {
      localStorage.clear()
      for (const [key, value] of Object.entries(store)) localStorage.setItem(key, value)
      runScript()
      expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
    }
    localStorage.clear()
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    expect(runScript).not.toThrow()
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
  })

  it('reads only ksm-theme-2', () => {
    expect(THEME_KEY).toBe('ksm-theme-2')
    expect(THEME_SCRIPT).toContain("'ksm-theme-2'")
    expect(THEME_SCRIPT).not.toMatch(/'ksm-theme'/)
  })

  it('is one plain statement with no import, for <head>', () => {
    expect(THEME_SCRIPT).not.toMatch(/\bimport\b|=>|\blet\b|\bconst\b/)
  })
})

describe('applyTheme and readTheme', () => {
  it('applies dark: the attribute, „dark“ under ksm-theme-2, #0E0D0B in the bar', () => {
    const meta = Object.assign(document.createElement('meta'), { name: 'theme-color', content: '#F6F2EA' })
    document.head.appendChild(meta)
    applyTheme('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(localStorage.getItem('ksm-theme-2')).toBe('dark')
    expect(meta.getAttribute('content')).toBe('#0E0D0B')
    expect(readTheme()).toBe('dark')
  })

  it('applies light: no attribute, „light“ stored, #F6F2EA in the bar', () => {
    const meta = Object.assign(document.createElement('meta'), { name: 'theme-color', content: '#0E0D0B' })
    document.head.appendChild(meta)
    applyTheme('dark')
    applyTheme('light')
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
    expect(localStorage.getItem('ksm-theme-2')).toBe('light')
    expect(meta.getAttribute('content')).toBe('#F6F2EA')
    expect(readTheme()).toBe('light')
  })

  it('reads a page with no attribute as light', () => {
    expect(readTheme()).toBe('light')
  })

  it('tells listeners of the change', () => {
    const heard = vi.fn()
    window.addEventListener('ksm-theme', heard)
    applyTheme('dark')
    window.removeEventListener('ksm-theme', heard)
    expect(heard).toHaveBeenCalledTimes(1)
  })

  it('still applies when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    applyTheme('dark')
    expect(readTheme()).toBe('dark')
  })
})
