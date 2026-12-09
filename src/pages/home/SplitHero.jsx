import { Fragment } from 'react'
import { Link } from 'react-router'
import RollingNumber from '../../components/ui/RollingNumber'
import ThemePicture from '../../components/ui/ThemePicture'
import { GR_FACTS, MNOGO_DATED } from '../../config/facts'
import { grFree } from '../../data/availability/select'
import { useAvailability } from '../../data/availability/useAvailability'
import buildings from '../../data/images/buildings.json'
import grImages from '../../data/images/golden-residence.json'
import mnNight from '../../data/images/mn-night.json'
import { plural } from '../../utils/format'

// Home's opening (client feedback, 2026-12): the split hero the owner liked
// (spec §6.7, commit acecc2c), its two buildings following the theme, on a
// light sky in the light theme and at night in the dark one (ThemePicture).
// Each half is one link to its building's page, through the doors as any
// page changes, laid across the whole opening and clipped at the seam:
// pointing at one, or focusing it, widens it (home.css). At the foot of each
// half its words: the name, the free count beside how many there are of all
// and the place, and the action, „Изберете апартамент“, on a phone „Вижте“.
// Those words are the link's accessible name, as they show (WCAG 2.5.3): CSS
// shows one of the action's two words, and the other is display: none.
//
// The page's one H1 is for assistive technology and search, unseen.
//
// The Golden Residence count is live: `—` in the prerendered HTML and until
// the data arrives (RollingNumber), then the free apartments, rolling once.
// Многофамилна's is dated (MNOGO_DATED) and prerendered, drawn the same way,
// so the two blocks of words are as tall and their names stand on one line.
// A place keeps its words together (spec §3.3), and „от“ its number, where
// a narrow phone breaks the count's line. A place comes in parts, each one
// whole: Многофамилна's address and its date, „·“ between them. Where the
// two do not fit on one line, the date takes a line of its own, and its „·“
// is gone (home.css), as the floor list sets its statuses (FloorList.jsx).
//
// On a phone held upright each half shows its building's phone crop, which
// frames the roof and the floors larger (UPRIGHT; home.css frames it).
// Everything else is home.css's, all CSS: nothing here reads the pointer,
// the motion setting, the theme or the screen.

const UPRIGHT = '(max-width: 900px) and (max-aspect-ratio: 4/5)'
// Upright, a crop covers its half: as wide as the screen, or 1.3 times the
// half's height, half the screen under the 64 px header, whichever is more.
// Otherwise the wide picture spans the opening.
const SIZES = `${UPRIGHT} max(100vw, 65vh - 42px), 100vw`

const PICTURES = {
  gr: {
    light: { image: buildings['gr-light'], art: { media: UPRIGHT, image: buildings['gr-light-m'] } },
    dark: { image: grImages['gr-dusk'], art: { media: UPRIGHT, image: buildings['gr-dusk-m'] } },
  },
  mn: {
    light: { image: buildings['mn-light'], art: { media: UPRIGHT, image: buildings['mn-light-m'] } },
    dark: { image: mnNight['mn-dusk'], art: { media: UPRIGHT, image: buildings['mn-dusk-m'] } },
  },
}

// One building: its pictures, in a box of their own that settles as the page
// comes in, whichever picture the theme shows; the shade the other half's
// widening lays over it; and its words, on their wash.
function Half({ side, to, name, free, total, place, picture }) {
  return (
    <Link to={to} prefetch="intent" className={`half half--${side}`}>
      <div className="half__media">
        <div className="half__settle">
          <ThemePicture {...PICTURES[side]} alt="" sizes={SIZES} {...picture} />
        </div>
      </div>
      <div className="half__shade" />
      <div className="half__foot">
        <div className="half__info">
          <h2 className="half__name">{name}</h2>{' '}
          <p className="half__count">
            <RollingNumber value={free} className="num" />{' '}
            <span className="half__words">
              <span className="half__of">
                <i>{plural(free, 'свободен', 'свободни')}</i> от&nbsp;{total}
              </span>{' '}
              <span className="half__place">
                {place.map((part, i) => (
                  <Fragment key={part}>
                    {i > 0 ? ' ' : null}
                    <span>
                      {i > 0 ? <span className="half__dot">·</span> : null}
                      {i > 0 ? ' ' : null}
                      {part}
                    </span>
                  </Fragment>
                ))}
              </span>
            </span>
          </p>{' '}
          <span className="btn btn--solid half__cta">
            <span className="half__long">Изберете апартамент</span>{' '}
            <span className="half__short">Вижте</span>
            <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" focusable="false">
              <path d="M2 9h13M10 4l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function SplitHero() {
  const free = grFree(useAvailability())
  return (
    <section className="hero" id="proekti" aria-label="Нашите сгради">
      <h1 className="sr-only">КСМ Строй: апартаменти в две нови сгради в София</h1>
      <Half
        side="gr"
        to="/projects/golden-residence"
        name="Golden Residence"
        free={free}
        total={GR_FACTS.apartments}
        place={['жк\u00a0Левски\u00a0Г, София']}
        picture={{ priority: true }}
      />
      <Half
        side="mn"
        to="/projects/mnogofamilna-sgrada"
        name="Многофамилна сграда"
        free={MNOGO_DATED.free}
        total={MNOGO_DATED.total}
        place={['ж.к.\u00a0Връбница-1', `към\u00a0${MNOGO_DATED.date}`]}
        picture={{ eager: true, fetchPriority: 'low' }}
      />
      <div className="hero__seam" aria-hidden="true" />
    </section>
  )
}
