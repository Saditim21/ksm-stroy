import { useLayoutEffect, useRef } from 'react'
import { presetInquiry } from '../components/inquiry/inquiryStore'
import { getLenis } from '../utils/lenis'
import { floorHref } from './floorParam'
import { findUnit, floorKey } from './model'
import { plansOf } from './plans'
import PlanStage from './PlanStage'
import { stepUnit } from './surfaceModel'
import UnitPanel from './UnitPanel'

// The explorer's two dialogs, the plan stage and the unit panel, as the
// address opens them (spec §7.6, §7.7, §7.10), for ExplorerProvider
// (ExplorerContext.jsx): in the surfaces' chunk, since only an opened floor
// needs them (ruling C7.7). Mounted once the page has arrived, it stays, so
// it sees each dialog go.
//
// - The stage shows while ?floor names a floor; the unit panel while ?unit
//   names a unit the model has (an unknown unit opens its floor only). The
//   stage under the panel is covered: inert and hidden.
// - The focus once a dialog has gone (focusFloor, below):
//   - The stage's goes to the row of the floor it showed last, in the floor
//     picker (FloorPicker.jsx), which has turned to that block behind the
//     stage, whatever opened it. Where the page has no picker (Многофамилна's,
//     until it takes one), to the stage's opener, else (a deep link, or an
//     opener gone inert, such as the sheet's button) to its floor's rail. A
//     rail off screen, of the block a phone's facade does not show, takes no
//     focus: the facade shows that block first, then focuses it (focusRail,
//     the provider's; Facade.jsx).
//   - The unit panel's goes to the element that opened it, else into the
//     stage under it, else (a panel the address or a block's square opened
//     alone, ruling C8.1) to its unit's floor, as the stage's.
//   - While the list is on show, the picker's panel is hidden
//     (ExplorerSection.jsx): the unit's row in the list takes the focus
//     then, else (a stage's floor, or a row the filters leave out) the
//     selected tab.
//   - A page whose list is a section of its own (#spisak, Многофамилна's, M3
//     §6.2 #3) shows its rails and its list at once. There, while the address
//     shows the list (?view=list, which lands the page on it), a unit's row
//     takes the focus before its rail, far up the page (ruling PF11, M3
//     §6.4), and a stage's floor, or a row the filters leave out, gives it to
//     the list's first control, on the screen the page shows; a stage opened
//     in place, from the facade's panel, has had an opener, and goes back to
//     its rail (ruling FW5), its opener having gone with the panel.
//   - A row that takes it is brought onto the screen (showRow).
//   - An inquiry's close gives it to nothing: the inquiry focuses the form's
//     first field once its glide ends (spec §7.7).
// - An inquiry closes both dialogs in one replace (closeStage drops ?floor
//   and ?unit), then presets the form (presetInquiry) with the project's
//   option and the unit as a pick of the project's (M3 §8), whose glide
//   waits for the first frame with no scroll lock held: after this close's
//   commit.
// - On a block's page (`routeBlock`, its letter) the stage's switch to the
//   other block is a link to that block's own page, the same floor open; the
//   page's own block opens in place, as both do on a project's page.
//
// `state` is useExplorerState()'s; `opening` the stage's { fromRect, opener }
// (ruling F5), which setOpening(null) spends; `unitOpener` the element that
// opened the unit panel; openUnit, closeStage, setFloor, setBlock, callOff and
// focusRail the provider's (its setFloor and setBlock call off a unit still
// to open, ruling C8.2, and callOff does only that); `project` and `dated`
// the provider's too, the project's plans having loaded with this chunk
// (loadSurfaces.js).

// Gives `element` the focus if it can take it: in the page, neither inert nor
// hidden, and focusable. Whether it did. (No browser focuses an element under
// [hidden]; jsdom would, so the check is spelled out.)
function focusInto(element) {
  if (!element?.isConnected || element.closest('[inert], [hidden]')) return false
  element.focus({ preventScroll: true })
  return document.activeElement === element
}

// A floor's row in the floor picker (FloorList.jsx), and its rail.
const floorRowOf = ({ block, floor }) => document.querySelector(`#explorer .flr[data-k="${floorKey(block, floor)}"]`)
const railOf = ({ block, floor }) => document.querySelector(`#explorer .fx__cnt[data-k="${floorKey(block, floor)}"]`)
// A unit's row in the list (UnitList.jsx), in the explorer's own panel or in
// a section of its own (#spisak): the row whose first cell reads its label.
const rowOf = (label) => [...document.querySelectorAll('#explorer .lv tr.row, #spisak .lv tr.row')].find((row) => row.querySelector('.uid')?.textContent === label)
const selectedTab = () => document.querySelector('#explorer [role="tab"][aria-selected="true"]')

// Brings a row into view: a row of the list first in its table, which
// scrolls in a box of its own under a sticky head (explorer.css), the row
// just under the head; then, if the row is still off the screen (a floor's
// row, any row on a phone, or one of the table's last), the page, by the
// least that shows the row and its ring, which lies inside a list's row
// (ruling T8b) and in a floor's row's scroll margin (floorPicker.css). At
// once, with no glide, and through Lenis where it runs: Lenis, stopped by
// the dialog's lock until the passive effects, takes the scroll forced and
// keeps it (as jumpToId does, src/utils/scroll.js). The page moves for no
// other focus given back: each keeps it still (focusInto's preventScroll).
function showRow(row) {
  const box = row.closest('.lv__table')
  if (box) {
    const head = box.querySelector('thead')?.getBoundingClientRect().height ?? 0
    const view = box.getBoundingClientRect()
    const at = row.getBoundingClientRect()
    if (at.top < view.top + head || at.bottom > view.bottom) box.scrollTop += at.top - view.top - head
  }
  // The fixed bar covers the top of the screen (scroll-padding-top,
  // src/index.css).
  const bar = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
  const ring = Number.parseFloat(getComputedStyle(row).scrollMarginTop) || 0
  const at = row.getBoundingClientRect()
  const top = at.top - ring
  const bottom = at.bottom + ring
  const by = bottom > window.innerHeight ? Math.ceil(bottom - window.innerHeight) : top < bar ? Math.floor(top - bar) : 0
  if (!by) return
  const y = window.scrollY + by
  window.scrollTo(0, y)
  const lenis = getLenis()
  if (!lenis) return
  lenis.dimensions?.resize()
  lenis.scrollTo(y, { immediate: true, force: true })
}

// Gives the focus to the floor a dialog showed (`at`, with a unit panel's
// `label`), in the order above: with `list`, the address showing the list, a
// list of its own section; the floor's row; `opener`; its rail, or the facade
// showing it first. While the list is on show in their place, the picker's
// rows (then of any block) or the rails under [hidden]: the unit's row, else
// the selected tab.
function focusFloor(at, { list, opener, focusRail }) {
  const listed = list && at.label ? rowOf(at.label) : null
  if (listed?.closest('#spisak') && focusInto(listed)) {
    showRow(listed)
    return
  }
  if (list && focusInto(document.querySelector('#spisak .lv button'))) return
  const floorRow = floorRowOf(at)
  if (focusInto(floorRow)) {
    showRow(floorRow)
    return
  }
  const rail = railOf(at)
  if (focusInto(opener) || focusInto(rail)) return
  if (!(rail ?? document.querySelector('#explorer .flr'))?.closest('[hidden]')) {
    focusRail(at)
    return
  }
  const row = at.label ? rowOf(at.label) : null
  if (focusInto(row)) showRow(row)
  else focusInto(selectedTab())
}

export default function ExplorerDialogs({ project, routeBlock = null, dated, model, state, opening, setOpening, unitOpener, openUnit, closeStage, setFloor, setBlock, callOff, focusRail }) {
  const plans = plansOf(project)
  const { stage, unitId } = state
  const list = state.view === 'list'
  const unit = findUnit(model, unitId)
  const showStage = Boolean(stage)
  const showUnit = Boolean(unit)
  const quiet = useRef(false)

  // What was on show: the dialogs, the stage's floor, and the unit's floor
  // with its label.
  const shown = useRef({ stage: false, unit: false, at: null, unitAt: null })
  useLayoutEffect(() => {
    const was = shown.current
    shown.current = {
      stage: showStage,
      unit: showUnit,
      at: stage ?? was.at,
      unitAt: unit ? { block: unit.block, floor: unit.floor, label: unit.label } : was.unitAt,
    }
    // An inquiry's close: the focus goes nowhere, and the opening goes with
    // the dialogs, so a stage the address opens later has none (ruling C8.3).
    if (quiet.current) {
      if (!showStage && !showUnit) {
        quiet.current = false
        setOpening(null)
        unitOpener.current = null
      }
      return
    }
    if (was.unit && !showUnit && !focusInto(unitOpener.current)) {
      if (showStage) focusInto(document.querySelector('.ps__close'))
      else if (was.unitAt) focusFloor(was.unitAt, { list, focusRail })
    }
    if (was.unit && !showUnit) unitOpener.current = null
    if (was.stage && !showStage) {
      const opener = opening?.opener
      focusFloor(was.at, { list: list && !opener, opener, focusRail })
      setOpening(null)
    }
  }, [showStage, showUnit, stage, unit, opening, setOpening, unitOpener, focusRail, list])

  const inquire = (target) => {
    quiet.current = true
    closeStage()
    presetInquiry({ option: project.option, pick: { project: project.id, label: target.label } })
  }

  const blockHref = (letter, floor) => (letter === routeBlock ? null : floorHref(project.id, letter, floor))

  return (
    <>
      {showStage ? (
        <PlanStage
          project={project}
          plans={plans}
          dated={dated}
          model={model}
          block={stage.block}
          floor={stage.floor}
          fromRect={opening?.fromRect ?? null}
          covered={showUnit}
          blockHref={routeBlock ? blockHref : null}
          onClose={closeStage}
          onFloor={setFloor}
          onBlock={setBlock}
          onLeave={callOff}
          onUnit={openUnit}
        />
      ) : null}
      {showUnit ? (
        <UnitPanel
          plans={plans}
          dated={dated}
          model={model}
          unitId={unitId}
          onClose={state.closeUnit}
          onStep={(delta) => state.openUnit(stepUnit(model, unit, delta).label)}
          onInquire={inquire}
        />
      ) : null}
    </>
  )
}
