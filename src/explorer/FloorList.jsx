import { Link } from 'react-router'
import { STATUS_ORDER, statusLook, statusWord } from '../components/ui/status'
import { plural } from '../utils/format'
import { floorHref } from './floorParam'
import { floorKey } from './model'
import { useLastPress } from './useHotFloor'
import './floorList.css'

// The floor list (Task 11): a row a floor from the top floor down, a link to
// the floor itself, so it works without script and opens in a new tab. A row
// says its floor („Етаж 5“, the attic's „тавански“ small after it), its
// apartments, a bar of them by status and, in words, how many are free,
// reserved, sold and blocked: „4 свободни · 2 резервирани · 6 продадени“,
// „няма свободни“ where none is. The bar repeats the words in the statuses'
// patterns (blockGrid.css) and is hidden from assistive technology. Before
// the data the row reads „— свободни“ over an empty bar, never a zero.
//
// With `onOpen` (the explorer's openFloor, or Home's, which opens the floor
// on Golden Residence's page) a plain click opens the floor, handing on the
// row to give the focus back to; a click with a modifier is the browser's.
// With `hotState` (useHotFloor) a row is the hot floor while a hovering
// mouse is on it or the keyboard's focus is (a focus a tap or a click gives
// lights nothing, as Facade.jsx's rails), and takes the hot class while the
// facade's band is hot. Each row carries its floor's colour (`data-colour`,
// the model's: „unknown“ before the data), which floorList.css gives a lit
// row's mark (client feedback 2026-12, Gate B).

const plainClick = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey

// The statuses a floor shows, in words: „4 свободни“, and „няма свободни“
// where none is free (blocked only where there is one).
const statusParts = (counts) =>
  STATUS_ORDER.filter((status) => counts[status] > 0 || status === 'available').map((status) => ({
    status,
    count: counts[status],
    text: counts[status] ? `${counts[status]} ${statusWord(status, counts[status])}` : 'няма свободни',
  }))

/** `counts` ({ available, reserved, sold, blocked }, or null before the data)
 * in words, a floor's or the garages' (ParkingSection.jsx), inside a
 * `.flr__words` box: „4 свободни · 2 резервирани · 6 продадени“, „— свободни“
 * before the data. Each status is one unit that never breaks inside; where
 * the line has to break, it breaks before a status. The „·“ sits in the gap
 * before its status and is clipped when that status starts a line
 * (floorList.css). */
export function StatusWords({ counts }) {
  if (!counts) return <>— свободни</>
  return statusParts(counts).map(({ status, count }, i) => (
    <span key={status} className={status === 'available' && count ? 'flr__free' : undefined}>
      {i ? (
        <>
          {' '}
          <span className="flr__dot">·</span>{' '}
        </>
      ) : null}
      {count ? (
        <>
          <b>{count}</b> {statusWord(status, count)}
        </>
      ) : (
        'няма свободни'
      )}
    </span>
  ))
}

/** The status bar of `counts`, a floor's or the garages': a part a status
 * with any, in proportion, in its status's pattern (floorList.css), hidden
 * from assistive technology, for the words say it; empty before the data. */
export function StatusBar({ counts, className }) {
  return (
    <span className={className ? `flr__bar ${className}` : 'flr__bar'} aria-hidden="true">
      {counts
        ? STATUS_ORDER.filter((status) => counts[status] > 0).map((status) => (
            <i key={status} className={`s-${statusLook(status)}`} style={{ flexGrow: counts[status] }} />
          ))
        : null}
    </span>
  )
}

export default function FloorList({ project, model, block, onOpen = null, hotState = null }) {
  const lastPress = useLastPress()
  const { min, max } = project.floors
  const floors = Array.from({ length: max - min + 1 }, (_, i) => max - i)

  return (
    <div className="flr-list">
      {floors.map((floor) => {
        const key = floorKey(block, floor)
        const stats = model?.floors.get(key) ?? null
        const counts = stats?.counts ?? null
        const count = stats?.units.length || project.perFloor
        const attic = project.plans?.floorWord?.({ floor })
        const units = `${count} ${plural(count, 'апартамент', 'апартамента')}`
        // Every visible word, in one reading: the dot and the bar are not.
        const label = `Блок ${block}, етаж ${floor}${attic ? `, ${attic}` : ''}, ${units}${counts ? `: ${statusParts(counts).map(({ text }) => text).join(', ')}` : ''}. Вижте етажа`
        return (
          <Link
            key={key}
            to={floorHref(project.id, block, floor)}
            className={hotState?.hot?.key === key ? 'flr is-hot' : 'flr'}
            data-k={key}
            data-colour={stats?.colour ?? 'unknown'}
            aria-label={label}
            onClick={(event) => {
              if (!onOpen || !plainClick(event)) return
              event.preventDefault()
              onOpen(block, floor, null, { opener: event.currentTarget })
            }}
            onPointerEnter={(event) => {
              if (hotState && event.pointerType !== 'touch' && event.pointerType !== 'pen') hotState.setHot(key, 'mouse')
            }}
            onPointerLeave={(event) => {
              if (hotState && event.pointerType === 'mouse') hotState.scheduleClose()
            }}
            onFocus={() => {
              if (hotState && lastPress.current.keyboard) hotState.setHot(key, 'kbd')
            }}
            onBlur={() => hotState?.scheduleClose()}
          >
            <span className="flr__n">
              Етаж {floor}
              {attic ? (
                <>
                  {' '}
                  <small>{attic}</small>
                </>
              ) : null}
            </span>
            <span className="flr__units">{units}</span>
            <StatusBar counts={counts} />
            <span className="flr__words">
              <StatusWords counts={counts} />
            </span>
            <span className="flr__go">
              Вижте етажа
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            </span>
          </Link>
        )
      })}
    </div>
  )
}
