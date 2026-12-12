import { useCallback, useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { statusWord } from '../components/ui/status'
import { PROJECT_BLOCKS } from '../config/blocks'
import FloorList from './FloorList'
import { facadeOf } from './geometry'
import { floorKey } from './model'
import PickerFacade from './PickerFacade'
import TypeCounts from './TypeCounts'
import useHotFloor from './useHotFloor'
import './floorPicker.css'

// The floor picker (client feedback 2026-12, §5.3) without the explorer's
// context, so a page with no explorer has it too (Home's teaser, B4): the
// blocks as tabs, each with its free apartments, the selected block's room
// types, then the building (PickerFacade.jsx) beside that block's floors in
// words (FloorList.jsx). The two share one hot floor, so a row lights its
// floor on the building, and the reverse. Either opens the floor
// (`onOpenFloor(block, floor, unitLabel?, meta?)`) and hands on the floor's
// row as the opener, which the focus goes back to: the building is the
// pointer's alone. Before the data every count is `—`, never a zero.
//
// Its page holds what it shows: `project` and its `model` (buildModel()'s, or
// null until the data arrives), the selected `block` and `onBlock(letter)`,
// which a tab and the veiled half call. FloorPicker.jsx gives it the
// explorer's; Home its own, Golden Residence's.
// - `routeBlock` is a block page's letter: there the other block is a link to
//   its own page, as in the floor view's switch (PlanStage.jsx). The page is
//   the same but for its block, so the link keeps the scroll, with the tabs
//   under the pointer, and the page switches at once, without the doors
//   ('cut', src/root.jsx).
// - `facadeProject` is the project the building is drawn from where that is
//   not `project`: one narrowed to a block (blockFacade.js), whose picture
//   has sizes of its own, and no other half for the caption to name.
// - `dated` is the date of numbers that are not live („01.12.2025“), which
//   follows the room types, under the tabs.
// - `onWarm`, where given, loads what opening a floor needs: as the picker
//   nears the screen, or as a pointer or the focus first comes into it. Home
//   gives none: its floors open on Golden Residence's page, which loads them
//   from the click.

// How far below the screen the picker starts to warm.
const NEAR = '0px 0px 600px 0px'

const caption = () => (
  <>
    Посочете етаж в&nbsp;списъка или на сградата. Блок&nbsp;А е&nbsp;лявата половина, Блок&nbsp;Б&nbsp;дясната.
  </>
)

export default function FloorPickerView({ project, model, block, onBlock, routeBlock = null, facadeProject = null, dated = null, onOpenFloor, onWarm = null }) {
  const { shape } = facadeOf((facadeProject ?? project).facade.map)
  const isFloor = useCallback((key) => shape.has(key), [shape])
  const hotState = useHotFloor({ compact: true, isFloor })

  const ref = useRef(null)
  useEffect(() => {
    if (!onWarm) return undefined
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) onWarm()
    }, { rootMargin: NEAR })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [onWarm])

  const openFromBuilding = (letter, floor) =>
    onOpenFloor(letter, floor, null, { opener: ref.current.querySelector(`.flr[data-k="${floorKey(letter, floor)}"]`) })

  // The tab of the block not on show: the building's veiled half stands in
  // for it.
  const otherTab = useRef(null)
  const tabs = PROJECT_BLOCKS[project.id].map(({ id, letter }) => {
    const selected = letter === block
    const free = model ? model.blocks[letter].counts.available : null
    const label = (
      <>
        Блок&nbsp;{letter}{' '}
        <span className={free ? 'fp__free' : undefined}>{free === 0 ? 'няма свободни' : `${free ?? '—'} ${statusWord('available', free)}`}</span>
      </>
    )
    const props = { ref: selected ? undefined : otherTab, className: 'fp__tab' }
    return routeBlock && !selected && letter !== routeBlock ? (
      <Link key={letter} {...props} to={`/projects/${project.id}/${id}`} state={{ arrive: 'cut' }} prefetch="intent" preventScrollReset>
        {label}
      </Link>
    ) : (
      <button key={letter} {...props} type="button" aria-pressed={selected} onClick={() => onBlock(letter)}>
        {label}
      </button>
    )
  })

  return (
    <div ref={ref} className="fp" onPointerEnter={onWarm} onPointerDown={onWarm} onFocus={onWarm}>
      <div className="fp__bar">
        <div className="fp__tabs" role="group" aria-label="Блок">
          {tabs}
        </div>
        <p className="fp__types">
          <TypeCounts types={model ? model.blocks[block].types : Object.fromEntries(project.types.map((type) => [type, '—']))} />
          {dated ? ` · по данни към ${dated}` : null}
        </p>
      </div>
      <div className="fp__grid">
        <PickerFacade
          project={facadeProject ?? project}
          model={model}
          block={block}
          caption={facadeProject ? undefined : caption}
          hotState={hotState}
          onOpenFloor={openFromBuilding}
          onOtherBlock={() => otherTab.current.click()}
        />
        <FloorList project={project} model={model} block={block} onOpen={onOpenFloor} hotState={hotState} />
      </div>
    </div>
  )
}
