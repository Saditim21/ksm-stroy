import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useAvailability } from '../data/availability/useAvailability'
import useHydrated from '../hooks/useHydrated'
import { Arrival } from '../shell/arrival'
import { euRowHeld, holdEuRow, releaseOnFirstMove, useFreshArrival } from '../shell/landingHold'
import { jumpToId } from '../utils/scroll'
import { viewTransitionDone, viewTransitionRunning } from '../utils/viewTransition'
import { loadedSurfaces, loadSurfaces } from './loadSurfaces'
import { buildModel, findUnit } from './model'
import { ExplorerContext } from './useExplorer'
import useExplorerState from './useExplorerState'

// The explorer of a page (spec §7.6–7.10; M3 §6.4): a project's page wraps
// its sections in it, from the hero to the inquiry, and each block page its
// own (BlockPage.jsx, `routeBlock` its letter). `project` is the page's
// building (projects/gr.js, projects/mn.js; its shape is useExplorer.js's):
// the model is built from the data it reads from the availability store
// (project.modelData), dated where it says so (project.dated), the address's
// floors are its own (useExplorerState), and its plans load with the
// dialogs. The provider renders the page's two dialogs, the plan stage and
// the unit panel, while the address opens them (ExplorerDialogs.jsx, which
// also gives the focus back as each goes). Sections read it through
// useExplorer() (useExplorer.js).
//
// - The opening's { opener } (ruling F5), the row a floor was opened from,
//   stays here, never in the address: it says the floor was opened in place,
//   so closing the stage gives the focus back to the floor's row
//   (ExplorerDialogs.jsx).
// - openUnit keeps the element that opened the unit panel, for its close:
//   the one it is given (a list's row: Safari and Firefox on a Mac do not
//   focus a button they click), else the focused element.
// - A deep link: when the address opens a dialog as the page arrives, the
//   page first jumps to #explorer, with no glide (jumpToId), so closing the
//   stage leaves the reader at the facade; the dialogs mount after the jump.
//   Not on a page the app brings (next): there the page jumps under them.
//   On a page whose list is a section of its own (#spisak, Многофамилна's,
//   M3 §6.2 #3), an address that shows the list (?view=list) lands on the
//   list instead, its dialogs, if any, over it.
// - Its landing keeps the EU line in view (spec §1.9, §14.1): the jump would
//   slide the header's EU row away (§6.2), and the dialogs cover the page.
//   From just before the jump until the landing's dialogs have gone, the
//   site's landing hold (src/shell/landingHold.js) holds the header's EU row
//   where it is, and the dialogs leave it its 36 px. The landing ends once
//   the address asks for no dialog the page can show: a close, an inquiry, a
//   unit the sheets do not have, or dialogs whose chunk did not load. A floor
//   opened in place is no landing.
// - A landing on the list with no dialog over it holds the row the same way,
//   from just before its jump until the visitor first moves the page, by the
//   wheel, a touch, a key or a pointer's press, 400 ms on (M3 §8, as
//   Контакти's landing lets go; no scroll does, neither the jump's own nor
//   the ScrollTrigger refresh that follows it: src/shell/landingHold.js), or
//   opens a dialog over the list, in place. So does an address that names
//   the explorer, #explorer (Home's teaser, Продажби), where the browser
//   jumps itself: the page jumps there again, with room for the whole header
//   the landing holds (ruling T4b). Golden Residence's list is a tab of its
//   explorer, so ?view=list alone shows it where it is, with no landing.
// - A page the app brings (a link, Back) with a dialog that can show at once,
//   its chunk in and its apartment known, has it from its first commit
//   (`withPage`): the page's change takes it as a layer of its own
//   (src/styles/motion.css), and the doors open on the floor. Mounted during
//   the change it would lie beneath the page's own layer, the page's words
//   over the floor's plan, so a dialog that cannot come with the page waits
//   until the change is over. One that comes with the page has no way in of
//   its own (`arriving`: how the page came, for the mount alone). The floor
//   view's other block, on that block's page (arrive 'cut'), is the same
//   floor view going on: the EU row stays as it was.
// - Only an arrival afresh lands: a link followed or an address typed
//   (useFreshArrival, src/shell/landingHold.js). Back, Forward and a reload
//   bring the reader back to the place they left, which React Router has
//   restored: the page stays there and holds nothing, and the dialogs the
//   address asks for open over it, as a floor opened in place does.
// - The dialogs are the surfaces' chunk (surfaces.js), loaded with the
//   project's plans when the address asks for one; the floor picker has
//   usually loaded both before (FloorPicker.jsx). Until they are in, nothing
//   shows.

export function ExplorerProvider({ project, routeBlock = null, children }) {
  const snapshot = useAvailability()
  const data = project.modelData(snapshot)
  const model = useMemo(() => buildModel(data, project), [data, project])
  const dated = project.dated(snapshot)
  const state = useExplorerState({ routeBlock, floors: project.floors })
  const { stage, unitId, view, openFloor: showFloor, openUnit: showUnit } = state
  const hydrated = useHydrated()
  const fresh = useFreshArrival()
  const arrival = useContext(Arrival)

  // Whether the page has its dialog from its first commit, and how the page
  // came, for a dialog mounting in that commit: this provider's own layout
  // effect runs after the dialogs'.
  const [withPage] = useState(() => arrival !== undefined && Boolean(loadedSurfaces(project)) && Boolean(stage || findUnit(model, unitId)))
  const arriving = useRef(withPage ? arrival : null)
  useLayoutEffect(() => {
    arriving.current = null
  }, [])

  // The page's arrival: a deep link's jump comes first, then the dialogs
  // (`arrived`), unless they came with the page. The EU row is held before
  // the jump's scroll can reach the header. The landing is 'dialog', a deep
  // link's dialogs over the page, or 'list', a list of its own section or the
  // explorer the address names, with none over it; false once it has ended,
  // and from the start where the reader came back (`fresh`).
  const [landed, setLanded] = useState(false)
  const [arrived, setArrived] = useState(withPage)
  const [landing, setLanding] = useState(() => (withPage && fresh && (arrival !== 'cut' || euRowHeld()) ? 'dialog' : false))
  useEffect(() => {
    if (!hydrated || landed) return
    const list = view === 'list' && Boolean(document.getElementById('spisak'))
    if (fresh && (stage || unitId || list || window.location.hash === '#explorer')) {
      if (!withPage) {
        holdEuRow(true)
        setLanding(stage || unitId ? 'dialog' : 'list')
      }
      jumpToId(list ? 'spisak' : 'explorer')
    }
    setLanded(true)
    if (!viewTransitionRunning()) setArrived(true)
  }, [hydrated, landed, fresh, stage, unitId, view, withPage])
  // The page's change was still under way then.
  useEffect(() => {
    if (!landed || arrived) return undefined
    let live = true
    viewTransitionDone().then(() => {
      if (live) setArrived(true)
    })
    return () => {
      live = false
    }
  }, [landed, arrived])

  // A dialog's landing lasts while the address asks for a dialog the page can
  // show: the stage, or a unit the model has (or may have, until the data is
  // in); a list's, until a dialog opens over it, in place, or the visitor
  // first moves the page (below). The hold follows the landing at every
  // commit (a link that turns out to open nothing ends it before it ever
  // commits), and goes with the page.
  const asksForDialog = Boolean(stage) || (Boolean(unitId) && (!model || Boolean(findUnit(model, unitId))))
  if (landing && asksForDialog !== (landing === 'dialog')) setLanding(false)
  useLayoutEffect(() => {
    holdEuRow(Boolean(landing))
  })
  useLayoutEffect(() => () => holdEuRow(false), [])
  useEffect(() => {
    if (landing !== 'list') return undefined
    return releaseOnFirstMove(() => setLanding(false))
  }, [landing])

  // The opening: what opened the stage, a new object at every floor opened,
  // with or without one, and at every unit opened, as it was; and what opened
  // the unit panel.
  const [opening, setOpening] = useState(null)
  const unitOpener = useRef(null)

  // The dialogs' chunk, once the address asks for a dialog, and again at each
  // floor or unit opened while it is not in: a failed load may be tried again
  // (loadSurfaces.js), so the next one opened after one failed still opens.
  // Each floor or unit opened is a new opening, the same one again included,
  // whose address stays as it was (FR9), so one open asks once. While the
  // chunk is not in, only openFloor can change the floor, and only openUnit
  // the unit: the stage's and the panel's own controls are in the chunk, and
  // the explorer never adds to the history (useExplorerState.js). One load in
  // flight is shared.
  const [surfaces, setSurfaces] = useState(() => loadedSurfaces(project))
  const wanted = landed && Boolean(stage || unitId)
  useEffect(() => {
    if (!wanted || surfaces) return undefined
    let live = true
    loadSurfaces(project).then(
      (module) => {
        if (live) setSurfaces(module)
      },
      (error) => {
        console.error('[explorer] the plan stage did not load:', error)
        if (live) setLanding(false)
      },
    )
    return () => {
      live = false
    }
  }, [wanted, surfaces, project, opening])

  const openFloor = useCallback((block, floor, unitLabel, meta) => {
    setOpening({ ...meta })
    unitOpener.current = null
    showFloor(block, floor, unitLabel)
  }, [showFloor])

  const openUnit = useCallback((label, opener) => {
    // A new opening, the stage's own kept, for the chunk's load to follow.
    setOpening((current) => ({ ...current }))
    const focused = document.activeElement === document.body ? null : document.activeElement
    unitOpener.current = opener ?? focused
    showUnit(label)
  }, [showUnit])

  const value = useMemo(
    () => ({ ...state, model, snapshot, project, dated, openFloor, openUnit }),
    [state, model, snapshot, project, dated, openFloor, openUnit],
  )

  return (
    <ExplorerContext.Provider value={value}>
      {children}
      {surfaces && arrived ? (
        <surfaces.ExplorerDialogs
          project={project}
          routeBlock={routeBlock}
          dated={dated}
          model={model}
          state={state}
          arriving={arriving}
          opening={opening}
          setOpening={setOpening}
          unitOpener={unitOpener}
          openUnit={openUnit}
        />
      ) : null}
    </ExplorerContext.Provider>
  )
}
