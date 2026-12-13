import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { statusWord } from '../../components/ui/status'
import useReveals from '../../motion/useReveals'
import { formatArea } from '../../utils/format'
import { typeName } from '../../utils/roomTypes'
import { BANDS, countFree, freeUnits, TYPES } from './freeUnits'

// „Свободни апартаменти“, #svobodni (polish spec §3): the free apartments of
// one building at a time, Golden Residence's first, filtered by rooms and
// floor. There is no list of both: a visitor looks for an apartment in one
// building or in the other (the user's answer at Gate C, 2026-12-13). Each
// choice is a toggle with the count it would show, „—“ while its building has
// no data yet; the list shows ten, then „Покажете още N“, which goes as the rest
// come in and hands the focus on to the first of them; a row is a link to
// the apartment on its building's page: its number, its building, its type
// as the explorer's list names it (typeName: „Двустаен“), its area, its
// floor and its exposure (two lines on a phone). A pointer or the focus on a
// row starts loading what the apartment opens in (the building's warm(),
// buildings.js). An empty list says what to do. The filter lives with the page, so a building's „Само свободните“
// above sets it (`filter`, `onFilter`).

const SHOWN = 10
const NAMES = { gr: 'Golden Residence', mn: 'Многофамилна' }
const BUILDING_CHOICES = Object.entries(NAMES).map(([key, label]) => ({ key, label }))
// The building in the count line's words, after its „в“.
const WITHIN = { gr: 'Golden Residence', mn: 'многофамилната сграда' }

function Choices({ label, field, choices, buildings, filter, onFilter }) {
  const id = `fl-${field}`
  return (
    <div className="fl__g">
      <p className="fl__k" id={id}>{label}</p>
      <div className="fl__chips" role="group" aria-labelledby={id}>
        {choices.map(({ key, label: text }) => {
          const n = countFree(buildings, filter, field, key)
          return (
            <button key={text} type="button" aria-pressed={filter[field] === key} onClick={() => onFilter({ ...filter, [field]: key })}>
              {text} <b>{n ?? '—'}</b>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Row({ entry: { unit, label }, building }) {
  const type = typeName(unit.type) || '—'
  const area = unit.totalArea != null ? formatArea(unit.totalArea) : '—'
  const exposure = unit.exposure || '—'
  return (
    <Link className="fl__row" to={building.unitHref(label)} prefetch="intent" onPointerEnter={building.warm} onPointerDown={building.warm} onFocus={building.warm}>
      <span className="fl__id">{label}</span>
      <span className="fl__b">{NAMES[building.key]}</span>
      <span className="fl__c">{type}</span>
      <span className="fl__c fl__n">{area}</span>
      <span className="fl__c">етаж&nbsp;{unit.floor}</span>
      <span className="fl__c">{exposure}</span>
      <span className="fl__meta">
        {[type, area, `етаж\u00a0${unit.floor}`, unit.exposure?.replaceAll('/', '/\u2060')].filter(Boolean).join(', ')}
      </span>
      <span className="fl__go" aria-hidden="true">
        Вижте
        <svg className="arr" viewBox="0 0 18 10" width="18" height="10" focusable="false">
          <path d="M0 5h16M12 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </span>
    </Link>
  )
}

export default function FreeList({ buildings, filter, onFilter }) {
  const ref = useRef(null)
  useReveals(ref)
  const [all, setAll] = useState(false)
  const rows = useRef(null)
  const handOn = useRef(false)
  useLayoutEffect(() => {
    if (!handOn.current) return
    handOn.current = false
    rows.current?.children[SHOWN]?.focus({ preventScroll: true })
  })
  const { building } = buildings.find((each) => each.building.key === filter.building)
  const counted = buildings.map(({ building: each, model }) => ({ key: each.key, project: each.project, model }))
  const found = freeUnits(counted, filter)
  const ready = found !== null
  const list = found ?? []
  const total = countFree(counted, {}, 'building', building.key)
  const shown = all ? list : list.slice(0, SHOWN)
  const showAll = (event) => {
    handOn.current = event.currentTarget === document.activeElement
    setAll(true)
  }
  const change = (next) => {
    setAll(false)
    onFilter(next)
  }

  return (
    <section ref={ref} className="fl" id="svobodni" aria-labelledby="fl-h">
      <div className="fl__head">
        <h2 className="h2" id="fl-h" data-split="">
          Свободни <em>апартаменти</em>
        </h2>
        <p className="fl__sum" aria-live="polite">
          {ready ? (
            <>
              <b>{list.length}</b> {list.length < total ? `от ${total} ` : ''}
              {statusWord('available', total)} в&nbsp;{WITHIN[building.key]}
            </>
          ) : (
            'Зареждаме свободните апартаменти…'
          )}
        </p>
      </div>
      <div className="fl__filters">
        <Choices label="Сграда" field="building" choices={BUILDING_CHOICES} buildings={counted} filter={filter} onFilter={change} />
        <Choices label="Стаи" field="type" choices={TYPES} buildings={counted} filter={filter} onFilter={change} />
        <Choices label="Етаж" field="band" choices={BANDS} buildings={counted} filter={filter} onFilter={change} />
      </div>
      <div className="fl__list">
        {!ready ? null : list.length === 0 ? (
          <p className="fl__empty">Няма свободни апартаменти с&nbsp;тези условия. Махнете едно от тях или ни попитайте за следващите&nbsp;етапи.</p>
        ) : (
          <div ref={rows} className="fl__rows">
            {shown.map((entry) => (
              <Row key={entry.label} entry={entry} building={building} />
            ))}
          </div>
        )}
        {ready && list.length > shown.length ? (
          <div className="fl__more">
            <button type="button" className="btn" onClick={showAll}>
              Покажете още {list.length - shown.length}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  )
}
