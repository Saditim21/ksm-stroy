import Button from '../../components/ui/Button'
import RollingNumber from '../../components/ui/RollingNumber'
import Seam from '../../components/ui/Seam'
import ThemePicture from '../../components/ui/ThemePicture'
import { STATUS_ORDER, statusWord } from '../../components/ui/status'
import buildingImages from '../../data/images/buildings.json'
import grImages from '../../data/images/golden-residence.json'
import mnNight from '../../data/images/mn-night.json'
import { formatDecimal } from '../../utils/format'
import { typeWord } from '../../utils/roomTypes'

// Продажби's opening, #top, the page's one moment (polish spec §3; client
// feedback 2026-12, Gate B: the trial's gw2, design/2026-12-09-light-pictures/
// trial). The H1 „Продажби“ and its line in a strip of sky over the seam; the
// two buildings side by side under it (one under the other on a phone), each
// whole, on a light sky by day and at night in the dark theme (ThemePicture);
// under each picture, on the page's own ground, its words: its name and its
// place, its free apartments of all (Golden Residence's live, „—“ until the
// store has its rows; Многофамилна's from the dated snapshot, the date with
// the rest), a bar of its statuses and the rest in words, its free
// apartments by type with the range of their areas, its floors and its free
// apartments alone (`onOnly`, the list below filtered to it).
//
// Every line is there from the first paint, „—“ or empty, so nothing moves
// when the data comes. A line of parts („3 ателиета · 26 двустайни · …“)
// keeps each part whole, its „·“ in the gap before it, and hides the dot of
// a part that starts a line (projects.css), as the floor list sets its
// statuses (src/explorer/FloorList.jsx). Each part keeps the room of the most
// it can say (projects.css, by its class or its type), so no data moves a
// part, and Многофамилна's date, once its sheets are live, leaves its part
// empty in its place (B3's review). The entrance is projects.css's, CSS from
// the first paint; nothing here reads the pointer, the screen or the theme.

// A phone (up to 900 px) shows each building's crop of its render, so it
// never loads a desktop picture (B1's crops, src/data/images/buildings.json).
const PHONE = '(max-width: 900px)'
// A picture is its half's width, or up to a tenth wider where its box is
// taller than the picture by its width (projects.css: .gw__settle); a phone's
// is the screen's.
const SIZES = `${PHONE} 100vw, 55vw`

const LOOK = {
  gr: {
    pictures: {
      light: { image: buildingImages['gr-light'], art: { media: PHONE, image: buildingImages['gr-light-m'] } },
      dark: { image: grImages['gr-dusk'], art: { media: PHONE, image: buildingImages['gr-dusk-m'] } },
    },
    // The page's LCP image, fetched first.
    loading: { priority: true },
    alt: 'Golden Residence, визуализация',
    place: 'жк\u00a0Левски\u00a0Г, София',
    types: ['Ателие', '2-стаен', '3-стаен'],
  },
  mn: {
    pictures: {
      light: { image: buildingImages['mn-light'], art: { media: PHONE, image: buildingImages['mn-light-m'] } },
      dark: { image: mnNight['mn-dusk'], art: { media: PHONE, image: buildingImages['mn-dusk-m'] } },
    },
    // In the first viewport, but after the LCP image (spec M3/M4 §10, as
    // Home's Многофамилна half).
    loading: { eager: true, fetchPriority: 'low' },
    alt: 'Многофамилна сграда, визуализация',
    place: 'ж.к.\u00a0Връбница-1, София',
    types: ['2-стаен', '3-стаен'],
    // Its numbers are its snapshot's, dated, until its sheets are live.
    dated: true,
  },
}

function Arrow() {
  return (
    <svg className="arr" viewBox="0 0 18 10" width="18" height="10" aria-hidden="true" focusable="false">
      <path d="M0 5h16M12 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

/** A building's statuses as segments of one bar, each its share; nothing
 * until the counts are known. */
export function StatusBar({ counts }) {
  if (!counts) return <div className="sbar" aria-hidden="true" />
  const shown = STATUS_ORDER.filter((status) => counts[status])
  const label = shown.map((status) => `${counts[status]} ${statusWord(status, counts[status])}`).join(', ')
  return (
    <div className="sbar" role="img" aria-label={label}>
      {shown.map((status) => (
        <i key={status} className={`sbar__${status}`} style={{ flexGrow: counts[status] }} />
      ))}
    </div>
  )
}

/** One part of a line of parts: after the first, its „·“ in the gap before
 * it, which projects.css hides where the part starts a line. Its class or
 * its type (`type`, a room type of the sheets') gives it its room. */
function Part({ first, className, type, children }) {
  return (
    <span className={className} data-type={type}>
      {first ? null : (
        <>
          {' '}
          <span className="gw__dot" aria-hidden="true">·</span>{' '}
        </>
      )}
      {children}
    </span>
  )
}

function Half({ building, model, dated, total, onOnly }) {
  const { key, name, page, explorer } = building
  const look = LOOK[key]
  const counts = model?.totals ?? null
  const free = counts ? counts.available : null
  const freeUnits = model ? model.units.filter((unit) => unit.status === 'available') : null
  const areas = freeUnits?.map((unit) => unit.totalArea).filter((area) => area != null) ?? []
  const rest = counts ? ['reserved', 'sold', 'blocked'].filter((s) => counts[s]).map((s) => `${counts[s]}\u00a0${statusWord(s, counts[s])}`).join(', ') : ''
  const [least, most] = areas.length ? [formatDecimal(Math.min(...areas)), formatDecimal(Math.max(...areas))] : ['—', '—']

  return (
    <article className={`gw__half gw__half--${key}`} aria-labelledby={`gw-${key}`}>
      <div className="gw__ph">
        <div className="gw__settle">
          <ThemePicture {...look.pictures} alt={look.alt} sizes={SIZES} {...look.loading} />
        </div>
      </div>
      <div className="gw__body">
        <div className="gw__top">
          <h2 className="gw__name" id={`gw-${key}`}>{name}</h2>
          <p className="gw__place">{look.place}</p>
          <p className="gw__count">
            <RollingNumber value={free} className="num" />{' '}
            <span className="gw__of">{statusWord('available', free)} от&nbsp;{total}</span>
          </p>
        </div>
        <StatusBar counts={counts} />
        <p className="gw__rest">
          <Part first className="gw__tally">{rest}</Part>
          {dated ? <Part className="gw__dated">по данни към {dated}</Part> : null}
          {look.dated && !dated ? <span className="gw__dated" data-gone="" /> : null}
        </p>
        <p className="gw__types">
          {look.types.map((type, i) => {
            const n = freeUnits ? freeUnits.filter((unit) => unit.type === type).length : null
            return (
              <Part key={type} first={i === 0} type={type}>
                <b>{n ?? '—'}</b>&nbsp;{typeWord(type, n ?? 0)}
              </Part>
            )
          })}
          <Part className="gw__area">от&nbsp;{least} до&nbsp;{most}&nbsp;м²</Part>
        </p>
        <div className="gw__act">
          <Button to={`${page}${explorer}`} variant="solid">Изберете етаж</Button>
          <a
            className="gw__only"
            href="#svobodni"
            onClick={(event) => {
              event.preventDefault()
              onOnly(key)
            }}
          >
            Само свободните <Arrow />
          </a>
        </div>
      </div>
    </article>
  )
}

export default function Gateway({ buildings, onOnly }) {
  return (
    <section className="gw" id="top" aria-labelledby="pz-h">
      <div className="gw__title">
        <h1 className="gw__h1" id="pz-h">Продажби</h1>
        <p className="gw__sub">Апартаменти в&nbsp;две нови сгради в&nbsp;София</p>
      </div>
      <Seam className="gw__seam" />
      {buildings.map((each) => (
        <Half key={each.building.key} {...each} onOnly={onOnly} />
      ))}
    </section>
  )
}
