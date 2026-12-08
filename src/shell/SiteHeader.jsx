import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import Logo from '../components/brand/Logo'
import Button from '../components/ui/Button'
import { PRIMARY_PHONE } from '../config/site'
import { normalizePathname } from '../utils/pathname'
import SiteMenu from './SiteMenu'
import ThemeSwitch from './ThemeSwitch'
import { NAV, currentFor } from './nav'
import { inquiryTarget, useRouteHandle } from './handle'

// The site's header (spec §6.2; extract §4.2): one fixed element holding the
// bar, with the logo, the five page links (from 1150 px; below it „Меню“ opens
// them), the theme switch, and from 901 px the phone and „Запитване“. The look
// is src/styles/shell.css's.
//
// It carries no EU row: the owner's call (2026-11-19). The footer, the menu
// and /eu-proekt carry the EU line (EuLine). To bring the row back, render
// <div className="hdr__eu"><EuLine /></div> above the bar and set --eu-h to
// 36px (src/index.css): its styles and the deep link's landing hold remain.
//
// - It is solid on every page, from the first paint: onyx (paper in the light
//   theme) at 96 % with a blur and a hairline: less let a photograph
//   scrolling under it grey the paper. Every page starts below it.
// - Once the page has scrolled 40 px (data-scrolled) it moves up by the EU
//   row, which slides away; the bar stays. It never hides.
// - It is a view-transition group of its own: the doors leave it out, and it
//   takes the new page's look at once, under an open menu as it lies live
//   (src/styles/motion.css).
// - „Запитване“ goes to the page's own inquiry where it has one, else to the
//   contact page with the page's project (inquiryTarget).
//
// The prerender and the first client render show the top-of-page state; the
// scroll position is read only after hydration.

const SOLID_AFTER = 40
const MENU_ID = 'site-menu'

// Whether the page has scrolled past `y`: false until hydration has
// happened, then the window's answer, kept up to date.
function useScrolledPast(y) {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const update = () => setPast(window.scrollY > y)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [y])
  return past
}

export default function SiteHeader() {
  const handle = useRouteHandle()
  const pathname = normalizePathname(useLocation().pathname)
  const scrolled = useScrolledPast(SOLID_AFTER)
  // The page the menu was opened on (spec §6.4). The menu is mounted only
  // while that page is current, so a page link unmounts it in the commit that
  // shows the new page, and only the old snapshot holds it, which the doors
  // close; Back and Forward close it the same way.
  const [menuFor, setMenuFor] = useState(null)
  const menuButton = useRef(null)

  if (menuFor !== null && menuFor !== pathname) setMenuFor(null)
  const menuOpen = menuFor === pathname

  const closeMenu = useCallback(() => {
    setMenuFor(null)
    menuButton.current?.focus()
  }, [])

  const inquiry = inquiryTarget(handle)

  return (
    <>
      <a href="#main" className="skip">
        Към съдържанието
      </a>
      <header className="hdr" data-scrolled={scrolled ? '' : undefined}>
        <div className="hdr__bar">
          <Link to="/" aria-label="КСМ Строй, начална страница" className="hdr__logo">
            <Logo markClassName="text-brass" />
          </Link>
          <nav className="hdr__nav" aria-label="Основна навигация">
            {NAV.map(({ label, href }) => (
              <Link key={href} to={href} prefetch="intent" aria-current={currentFor(href, pathname)} className="hit">
                <span>{label}</span>
              </Link>
            ))}
          </nav>
          <div className="hdr__right">
            <ThemeSwitch />
            <button
              ref={menuButton}
              type="button"
              className="hdr__menu"
              aria-label="Меню"
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? MENU_ID : undefined}
              onClick={() => setMenuFor(pathname)}
            >
              <i aria-hidden="true" />
              Меню
            </button>
            <a href={`tel:${PRIMARY_PHONE.tel}`} className="hdr__tel tab hit">
              <span>{PRIMARY_PHONE.label}</span>
            </a>
            <Button {...(inquiry.startsWith('#') ? { href: inquiry } : { to: inquiry })} size="sm" className="hdr__cta">
              Запитване
            </Button>
          </div>
        </div>
      </header>
      {menuOpen ? <SiteMenu id={MENU_ID} pathname={pathname} onClose={closeMenu} /> : null}
    </>
  )
}
