import { useCallback, useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { statusWord } from '../components/ui/status'
import { PROJECT_BLOCKS } from '../config/blocks'
import FloorList from './FloorList'
import { facadeOf } from './geometry'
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
// (`onOpenFloor(block, floor, unitLabel?, meta?)`, the row handing on itself
// as the opener). Before the data every count is `—`, never a zero.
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
//   not `project`: one narrowed to a block (blockFacade.jsx), whose picture
//   has sizes of its own, and no other half for the caption to name.
// - `onWarm`, where given, loads what opening a floor needs: as the picker
//   nears the screen, or as a pointer or the focus first comes into it. Home
//   gives none: its floors open on Golden Residence's page, which loads them
//   from the click.

// How far below the screen the picker starts to warm.
const NEAR = '0px 0px 600px 0px'
// The picture's width by the window's (floorPicker.css): a box with one
// block's half shows it at nearly twice the box. On a phone it loads as the
// page lands, beside the hero's picture: there the width is given as 144vw,
// not its 176vw, so that up to a 2x screen the 1200 px file does (43 KB, not
// 106), enlarged by 22 % at most.
const SIZES = '(max-width: 559px) 144vw, (max-width: 999px) 861px, (max-width: 1249px) 74vw, 44vw'

const caption = () => (
  <>
    Посочете етаж в&nbsp;списъка или на сградата. Блок&nbsp;А е&nbsp;лявата половина, Блок&nbsp;Б&nbsp;дясната.
  </>
)

export default function FloorPickerView({ project, model, block, onBlock, routeBlock = null, facadeProject = null, onOpenFloor, onWarm = null }) {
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
        </p>
      </div>
      <div className="fp__grid">
        <PickerFacade
          project={facadeProject ?? project}
          model={model}
          block={block}
          caption={facadeProject ? undefined : caption}
          sizes={facadeProject ? undefined : SIZES}
          hotState={hotState}
          onOpenFloor={onOpenFloor}
          onOtherBlock={() => otherTab.current.click()}
        />
        <FloorList project={project} model={model} block={block} onOpen={onOpenFloor} hotState={hotState} />
      </div>
    </div>
  )
}
