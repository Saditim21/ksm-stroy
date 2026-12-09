import { readTheme } from './theme'

// The theme switch's warm-up (client feedback 2026-12). A page's ThemePicture
// (src/components/ui/ThemePicture.jsx) shows the light theme's picture or the
// dark one's, and the other is display: none. The dark one is lazy, and a
// hidden lazy picture never loads by itself: the switch would change the
// theme over empty places. So, before it changes the theme, the switch calls
// warmThemePictures() (src/shell/ThemeSwitch.jsx), which loads the other
// theme's pictures within a screen of what shows now, and resolves once each
// can be painted, or has failed: a broken picture holds nothing up.
//
// A hidden picture has no box of its own: where it would stand is its twin's
// box, the picture on show beside it. One that is not laid out at all (its
// part of the page hidden at this width) is left alone. decoding="sync" asks
// the browser to paint the picture in the very frame that shows it, rather
// than a frame later.
const near = (box, screen) => box.width > 0 && box.height > 0 && box.bottom > -screen && box.top < 2 * screen

// The picture on show where `picture` would stand: the twin ThemePicture
// renders beside it.
const twinOf = (picture) => (picture.classList.contains('only-dark') ? picture.previousElementSibling : picture.nextElementSibling)

function warm(img) {
  img.setAttribute('loading', 'eager')
  img.setAttribute('decoding', 'sync')
  return img.decode().catch(() => {})
}

/** Loads the other theme's pictures near the screen; resolves when they can be painted. */
export function warmThemePictures() {
  const other = readTheme() === 'dark' ? 'light' : 'dark'
  const screen = window.innerHeight
  const pictures = [...document.querySelectorAll(`picture.only-${other}`)]
    .filter((picture) => {
      const twin = twinOf(picture)
      return twin !== null && near(twin.getBoundingClientRect(), screen)
    })
  return Promise.all(pictures.map((picture) => warm(picture.querySelector('img')))).then(() => {})
}
