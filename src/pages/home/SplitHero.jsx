import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import ResponsivePicture from '../../components/ui/ResponsivePicture'
import RollingNumber from '../../components/ui/RollingNumber'
import { GR_FACTS, MNOGO_DATED } from '../../config/facts'
import { grFree } from '../../data/availability/select'
import { useAvailability } from '../../data/availability/useAvailability'
import grDay from '../../data/images/gr-day.json'
import mnDay from '../../data/images/mn-day.json'
import { plural } from '../../utils/format'
import { cutNextTransition } from '../../utils/viewTransition'

// Home's opening (client feedback, 2026-12): the two buildings by day, one
// seam. On the page's ground, across the seam, the slogan in one row, a part
// on each side; under it the two photographs, clear, and under each its
// building's name, free count and place and the action „Изберете
// апартамент“. Each half, photograph and words, is one link to its
// building's page: Golden Residence's, where on a desktop its photograph
// first grows over the whole opening (the hero move), and Многофамилна's,
// through the doors, as any page changes. The slogan comes first in the DOM;
// on a phone it takes two lines, and the halves stack.
//
// The Golden Residence count is live: `—` in the prerendered HTML and until
// the data arrives (RollingNumber), then the free apartments, rolling once;
// its half's name has no count until then. Многофамилна's counts are dated
// (MNOGO_DATED) and prerendered.
//
// The entrance, the framing and what answers a pointer are home.css's, all
// CSS: nothing here reads the pointer, the motion setting or the screen to
// render. Only a click on the Golden Residence half asks, for the hero move
// (below).

const LEVSKI = 'жк\u00a0Левски\u00a0Г'
const VRABNITSA = 'ж.к.\u00a0Връбница-1'

// Assistive technology hears each half's name in full (spec §6.7); its
// words are the half's text.
function grName(free) {
  const place = 'Golden Residence, жк Левски Г'
  if (free == null) return `${place}. Изберете апартамент.`
  return `${place}: ${free} ${plural(free, 'свободен апартамент', 'свободни апартамента')} от ${GR_FACTS.apartments}. Изберете апартамент.`
}

const MN_NAME = `Многофамилна сграда, ж.к. Връбница-1: ${MNOGO_DATED.free} ${plural(MNOGO_DATED.free, 'свободен апартамент', 'свободни апартамента')} от ${MNOGO_DATED.total} по данни към ${MNOGO_DATED.date}. Изберете апартамент.`

// The hero move: the Golden Residence photograph, which is that page's
// opening picture at .62 of its size, grows to its full size over the whole
// opening in 0.8 s (home.css, `data-moving`), and the page that follows
// lands on the same picture, framed the same (gr.css), with the doors cut
// and its words coming up.
const MOVE_MS = 800
const FINE_POINTER = '(hover: hover) and (pointer: fine)'
const SIDE_BY_SIDE = 901

// Whether a click on the Golden Residence half makes the move (ruling F12): a
// plain left click (a modifier opens a tab or a window), with a fine pointer
// that hovers, the halves side by side, under the motion gate's `js`, and the
// page at its very top: the next one lands there, and from a pixel further
// down the picture would jump by that pixel. And no reduced-motion
// preference now: the gate's class stays on <html> when the visitor switches
// reduced motion on after the page has loaded, and the move's CSS (inside
// no-preference, ruling F3) would then stand still for 0.8 s before the page
// changed. Any other click follows the link through the doors.
function makesTheMove(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false
  if (typeof window.matchMedia !== 'function') return false
  return window.matchMedia(FINE_POINTER).matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    && window.innerWidth >= SIDE_BY_SIDE
    && document.documentElement.classList.contains('js')
    && window.scrollY <= 0
}

// Where the photograph's frame stands in the opening, from its left, top,
// right and bottom edges: the rows follow the text, so CSS can't say.
function placeOf(half) {
  const frame = half.querySelector('.half__media').getBoundingClientRect()
  const hero = half.closest('.hero').getBoundingClientRect()
  return {
    '--x': `${frame.left - hero.left}px`,
    '--y': `${frame.top - hero.top}px`,
    '--r': `${hero.right - frame.right}px`,
    '--b': `${hero.bottom - frame.bottom}px`,
  }
}

// One part of the slogan: its mask, and the line that rises inside it.
function Part({ side, children }) {
  return (
    <span data-part="" className={`line-mask sl__${side}`}>
      <span className="split-line">{children}</span>
    </span>
  )
}

// One building: its photograph (in a box of its own, which grows under the
// pointer), then its words: the name, the count and its neighbourhood (`at`),
// with a dot between the two while they share a line (home.css), and the
// place.
function Half({ side, name, picture, count, at, place, ...link }) {
  return (
    <Link prefetch="intent" className={`half half--${side}`} {...link}>
      <div className="half__media">
        <div className="half__zoom">{picture}</div>
      </div>
      <div className="half__info">
        <h2 className="half__name">{name}</h2>
        <p className="half__count">
          <span>{count}</span>
          <span className="half__at">
            <span className="half__dot"> · </span>
            {at}
          </span>
        </p>
        <p className="half__place">{place}</p>
        <span className="btn btn--solid half__cta">
          Изберете апартамент
          <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" focusable="false">
            <path d="M2 9h13M10 4l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </span>
      </div>
    </Link>
  )
}

export default function SplitHero() {
  const free = grFree(useAvailability())
  const navigate = useNavigate()
  // While the move plays, where it started from (placeOf); else null.
  const [moving, setMoving] = useState(null)
  const move = useRef(0)

  // A move given up (another page taken, or Back, before it lands) leaves no
  // navigation behind it. Back to another document (Home the tab's first
  // entry) may keep the page in the back/forward cache with the timer
  // pending, so pagehide, before the page is frozen, gives the move up too:
  // Forward then shows the halves as they were, and nothing fires late
  // (Review Focus 4, ruling C9.7).
  useEffect(() => {
    const giveUp = () => {
      clearTimeout(move.current)
      setMoving(null)
    }
    window.addEventListener('pagehide', giveUp)
    return () => {
      window.removeEventListener('pagehide', giveUp)
      clearTimeout(move.current)
    }
  }, [])

  // The click takes the link from the browser and the router while the
  // photograph grows (a second click starts nothing more), then changes the
  // page itself: the doors cut for this one change, the page arriving as the
  // hero (src/root.jsx: data-arrive="hero", which starts its entrance at
  // once).
  function toGoldenResidence(event) {
    if (moving) {
      event.preventDefault()
      return
    }
    if (!makesTheMove(event)) return
    event.preventDefault()
    setMoving(placeOf(event.currentTarget))
    move.current = setTimeout(() => {
      cutNextTransition()
      navigate('/projects/golden-residence', { state: { arrive: 'hero' } })
    }, MOVE_MS)
  }

  return (
    <section className="hero" id="proekti" aria-label="Нашите сгради" data-moving={moving ? '' : undefined} style={moving ?? undefined}>
      <h1 className="hero__title">
        <Part side="l">Създаваме пространства</Part>{' '}
        <Part side="r">
          за <em>мечтания</em> живот
        </Part>
      </h1>

      <Half
        side="gr"
        to="/projects/golden-residence"
        aria-label={grName(free)}
        onClick={toGoldenResidence}
        name="Golden Residence"
        picture={<ResponsivePicture image={grDay['gr-day']} alt="" sizes="100vw" priority />}
        count={
          <>
            <b>
              <RollingNumber value={free} /> {plural(free, 'свободен', 'свободни')}
            </b>{' '}
            от {GR_FACTS.apartments}
          </>
        }
        at={LEVSKI}
        place="ул. Ген. Климент Бояджиев, София"
      />
      <Half
        side="mn"
        to="/projects/mnogofamilna-sgrada"
        aria-label={MN_NAME}
        name="Многофамилна сграда"
        picture={<ResponsivePicture image={mnDay['mn-day']} alt="" sizes="(min-width: 901px) max(50vw, 92vh), 100vw" eager fetchPriority="low" />}
        count={
          <>
            <b>
              {MNOGO_DATED.free} {plural(MNOGO_DATED.free, 'свободен', 'свободни')}
            </b>{' '}
            от {MNOGO_DATED.total}
          </>
        }
        at={VRABNITSA}
        place={`По данни към ${MNOGO_DATED.date}`}
      />

      <div className="hero__seam" aria-hidden="true" />
    </section>
  )
}
