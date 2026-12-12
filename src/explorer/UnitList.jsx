import { useEffect, useId, useMemo, useRef, useState } from 'react'
import StatusChip from '../components/ui/StatusChip'
import { statusWord } from '../components/ui/status'
import { formatArea } from '../utils/format'
import { typeName } from '../utils/roomTypes'
import { filterUnits, sortUnitsBy } from './filterUnits'
import { findUnit } from './model'

// „Всички апартаменти“ (spec §7.8; M3 §6.2 #3; extract §4.26; the concept's
// gr.js:106-183): all of a project's apartments in one table, with its
// filters in a bar above it and the live meta „**N** от 192 · K свободни“ at
// the bar's end, out of the project's total.
// - Filters: Блок, Вид and Статус as pills (aria-pressed), Етаж, Площ and
//   Изложение as selects; each starts at its „all“, but Блок at `block`
//   when given: a block page's list starts on its own block (spec §7.11).
//   Вид offers the project's types, in words („Двустаен“), Етаж its floors.
// - The table: Имот, Етаж, Вид, Обща площ, Изложение and Статус; Имот, Етаж
//   and Обща площ sort (aria-sort), a second click turning the order. Rows
//   are in the tab order, named by their unit first; a click, Enter or Space
//   opens the unit (onUnit, with its label, ruling F10). Sold rows are
//   dimmed.
// - From 810 px it scrolls in a box of its own, and at the box's ends the
//   page scrolls on: no data-lenis-prevent, which would keep the wheel
//   there.
// - Up to 809 px each row takes two lines (explorer.css), under the three
//   sort buttons, and the rows run on the page, a few at a time (client
//   feedback 2026-12, Task B5: in a box of their own, five showed, and it
//   looked as if there were no more). The first 12 show, then „Покажете
//   още 24“ (fewer when fewer are left) adds the next ones and keeps the
//   focus, or, with the last ones in, gives it to the first of them; a
//   screen reader is told how many are on show, for they come in over the
//   button. A filter or another order starts at 12 again. Every row is in
//   the markup, those not yet on show marked (data-later), which only a
//   phone reads;
//   the button shows on a phone alone. The row of the unit open in its
//   panel (`unitId`, the address's ?unit as written) is on show, for the
//   focus to come back to as the panel closes (ExplorerDialogs.jsx), and
//   stays so. The table's roles are its elements' own: Safari drops them
//   where the rows are no longer laid out as a table's.
// - An empty list says so. Where the project has a word on its exposures
//   (Golden Residence's), the footnote explains the sold rows and the
//   exposures; Многофамилна's list has none, its section's lead saying the
//   first (the concept's mnogofamilna.html:105).
// `project` is the explorer's (useExplorer.js), `model` buildModel()'s, or
// null until the data arrives: the meta reads `—` then, never a zero, and the
// table has no rows. `onChange`, if given, hears each change the visitor
// makes to the list: a filter, an order, „Покажете още“ (Многофамилна's
// section lets the room it keeps for the list go on the first, MnList.jsx).
// The list is a lazy chunk of its own (loadUnitList.js, ruling C8.5).

const ALL = null
const BLOCKS = [[ALL, 'Всички'], ['А', 'А'], ['Б', 'Б']]
const STATUSES = [[ALL, 'Всички'], ['available', 'Свободни'], ['reserved', 'Резервирани'], ['sold', 'Продадени'], ['blocked', 'Блокирани']]
// A no-break space keeps each area's number with its „м²“ (spec §3.3). The
// values are AREA_RANGES' keys (filterUnits.js).
const AREAS = [['', 'Всяка'], ['do-70', 'до 70\u00a0м²'], ['70-100', '70–100\u00a0м²'], ['nad-100', 'над 100\u00a0м²']]
const EXPOSURES = [['', 'Всяко'], ['юг', 'юг'], ['изток', 'изток'], ['запад', 'запад'], ['север', 'север']]
const NO_FILTERS = Object.freeze({ block: ALL, floor: ALL, type: ALL, area: ALL, exposure: ALL, status: ALL })
// On a phone: the rows on show at first, and how many more a press adds.
const FIRST = 12
const MORE = 24

function Pills({ label, options, value, onChange }) {
  const id = useId()
  return (
    <div className="lv__f">
      <span id={id}>{label}</span>
      <div className="pills" role="group" aria-labelledby={id}>
        {options.map(([option, words]) => (
          <button key={option ?? 'all'} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>
            {words}
          </button>
        ))}
      </div>
    </div>
  )
}

function Select({ label, options, value, onChange }) {
  const id = useId()
  return (
    <div className="lv__f lv__f--sel">
      <label htmlFor={id}>{label}</label>
      <select className="lv__sel" id={id} value={value ?? ''} onChange={(event) => onChange(event.target.value || ALL)}>
        {options.map(([option, words]) => (
          <option key={option} value={option}>
            {words}
          </option>
        ))}
      </select>
    </div>
  )
}

// A sortable column's head: its button turns the order, and the head says
// how the table is sorted by it.
function SortHead({ by, label, sort, onSort }) {
  const on = sort.key === by
  return (
    <th scope="col" role="columnheader" className="c-sort" aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
      <button type="button" data-dir={on ? sort.dir : undefined} onClick={() => onSort(by)}>
        {label}
      </button>
    </th>
  )
}

// The project's Вид and Етаж options, each with its „all“ first; a type's
// value is the sheet's, which filterUnits compares.
function optionsOf({ types, floors: { min, max } }) {
  return {
    types: [[ALL, 'Всички'], ...types.map((type) => [type, typeName(type)])],
    floors: [['', 'Всички'], ...Array.from({ length: max - min + 1 }, (_, i) => [String(min + i), `етаж ${min + i}`])],
  }
}

export default function UnitList({ project, model, block = ALL, unitId = null, onUnit, onChange = () => {} }) {
  const { types, floors } = useMemo(() => optionsOf(project), [project])
  const [filters, setFilters] = useState(() => ({ ...NO_FILTERS, block }))
  const [sort, setSort] = useState({ key: 'id', dir: 'asc' })
  const [limit, setLimit] = useState(FIRST)
  // Whether the visitor has asked for more since the list last changed.
  const [more, setMore] = useState(false)
  const rows = useMemo(() => (model ? sortUnitsBy(filterUnits(model.units, filters), sort) : []), [model, filters, sort])
  const free = model ? rows.filter((unit) => unit.status === 'available').length : null

  // The open unit's row, and those before it, on show.
  const open = findUnit(model, unitId)
  const openAt = open ? rows.findIndex((unit) => unit.id === open.id) : -1
  if (openAt >= limit) setLimit(openAt + 1)
  const left = rows.length - limit

  // With the last ones in, the button goes: the focus it had goes on to the
  // first of them, once they are in the page.
  const body = useRef(null)
  const focusAt = useRef(null)
  useEffect(() => {
    if (focusAt.current === null) return
    body.current?.rows[focusAt.current]?.focus({ preventScroll: true })
    focusAt.current = null
  })
  const showMore = (event) => {
    if (left <= MORE && event.currentTarget === document.activeElement) focusAt.current = limit
    setLimit(limit + MORE)
    setMore(true)
    onChange()
  }
  const startAgain = () => {
    setLimit(FIRST)
    setMore(false)
  }

  const filter = (name) => (value) => {
    setFilters((current) => ({ ...current, [name]: value }))
    startAgain()
    // The pill already pressed changes nothing.
    if (value !== filters[name]) onChange()
  }
  const sortBy = (key) => {
    setSort((current) => ({ key, dir: current.key === key && current.dir === 'asc' ? 'desc' : 'asc' }))
    startAgain()
    onChange()
  }
  const rowKeys = (unit) => (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onUnit(unit.label)
  }

  return (
    <div className="lv">
      <div className="lv__bar">
        <Pills label="Блок" options={BLOCKS} value={filters.block} onChange={filter('block')} />
        <Select label="Етаж" options={floors} value={filters.floor} onChange={filter('floor')} />
        <Pills label="Вид" options={types} value={filters.type} onChange={filter('type')} />
        <Select label="Площ" options={AREAS} value={filters.area} onChange={filter('area')} />
        <Select label="Изложение" options={EXPOSURES} value={filters.exposure} onChange={filter('exposure')} />
        <Pills label="Статус" options={STATUSES} value={filters.status} onChange={filter('status')} />
        <p className="lv__meta" aria-live="polite">
          <b>{model ? rows.length : '—'}</b> от {project.total} · {free ?? '—'} {statusWord('available', free)}
        </p>
      </div>
      <div className="lv__table">
        <table className="utable" role="table">
          <thead role="rowgroup">
            <tr role="row">
              <SortHead by="id" label="Имот" sort={sort} onSort={sortBy} />
              <SortHead by="floor" label="Етаж" sort={sort} onSort={sortBy} />
              <th scope="col" role="columnheader">Вид</th>
              <SortHead by="total" label="Обща площ" sort={sort} onSort={sortBy} />
              <th scope="col" role="columnheader">Изложение</th>
              <th scope="col" role="columnheader">Статус</th>
            </tr>
          </thead>
          <tbody ref={body} role="rowgroup">
            {rows.map((unit, i) => (
              <tr
                key={unit.id}
                role="row"
                className={unit.status === 'sold' ? 'row is-sold' : 'row'}
                data-status={unit.status}
                data-later={i >= limit ? '' : undefined}
                tabIndex={0}
                onClick={() => onUnit(unit.label)}
                onKeyDown={rowKeys(unit)}
              >
                <td className="uid" role="cell">{unit.label}</td>
                <td className="c-floor" role="cell">{unit.floor}</td>
                <td className="c-type" role="cell">{typeName(unit.type)}</td>
                <td className="c-area" role="cell">{formatArea(unit.totalArea)}</td>
                <td className={unit.exposure ? 'c-expo' : 'c-expo is-none'} role="cell">{unit.exposure || '—'}</td>
                <td className="cst" role="cell">
                  <StatusChip status={unit.status} text={unit.statusText} />
                </td>
              </tr>
            ))}
            {model && rows.length === 0 ? (
              <tr role="row">
                <td colSpan={6} className="lv__empty" role="cell">
                  Няма апартаменти с&nbsp;тези условия. Махнете някой филтър.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <output className="sr-only" aria-live="polite">
        {more ? `Показани са ${Math.min(limit, rows.length)} от ${rows.length}.` : null}
      </output>
      {left > 0 ? (
        <div className="lv__more">
          <button type="button" className="btn" onClick={showMore}>
            Покажете още {Math.min(MORE, left)}
          </button>
        </div>
      ) : null}
      {project.exposureNote ? (
        <p className="small lv__note">
          Продадените остават в&nbsp;списъка. {project.exposureNote}
        </p>
      ) : null}
    </div>
  )
}
