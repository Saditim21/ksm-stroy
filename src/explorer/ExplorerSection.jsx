import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import StatusLegend from '../components/ui/StatusLegend'
import useMotionNow from '../motion/useMotionNow'
import useReveals from '../motion/useReveals'
import FloorPicker from './FloorPicker'
import { loadSurfaces } from './loadSurfaces'
import { loadedUnitList, loadUnitList } from './loadUnitList'
import StaleNotice from './StaleNotice'
import useExplorer from './useExplorer'
import ViewTabs from './ViewTabs'

// The explorer's section, #explorer (spec §7, §8.2 #3; client feedback
// 2026-12, §5.3): the head, „Изберете *етаж*“ with a line of help and the
// key to the statuses, the stale-data notice where spec §9 calls for it, then
// the two ways in, „По етажи“ and „Всички апартаменти“ (ViewTabs), and their
// views: the floor picker (FloorPicker.jsx) or the list (UnitList). The
// heading rises line by line and the copy fades in as the section comes into
// view (useReveals); the markup is the final state.
//
// The head follows the view (client feedback 2026-12, Task B5): the list's
// reads „Изберете *апартамент*“, with a line of its own. Each view's heading
// is an element of its own, so a switch never changes one the reveal has
// split into lines: the new one stands as it is.
//
// It sits inside the page's ExplorerProvider (ExplorerContext.jsx), whose
// project and model it shows: the picker opens its floors in place
// (openFloor), the list's rows their unit (openUnit).
//
// - The view is the address's ?view (useExplorerState), read once the page
//   has hydrated: the prerendered HTML is „По етажи“'s.
// - Both panels are in the page, the picker's first, so the list's „етаж 3“
//   comes after the picker's own (the availability contract clicks the
//   first). The panel not on show is hidden, and keeps its state.
// - `routeBlock` is a block page's letter (spec §7.11): its picker and its
//   list start on that block. On the Golden Residence page there is none:
//   the picker starts on А, the list on both.
// - The list is a lazy chunk (loadUnitList.js, ruling C8.5): it loads on the
//   first switch to it, or on a ?view=list landing, and usually before
//   either, as the surfaces' chunk preloads it (surfaces.js, ruling C8.6). It
//   stays once shown. If it fails on a landing, the explorer goes back to
//   „По етажи“, never an empty panel, and a later switch tries again (ruling
//   C8.7).
// - The switch (spec §5.7, §7.8; the concept's gr.js:79-93): Flip (a lazy
//   chunk of its own, whose loader the surfaces' chunk hands over, with the
//   list's, surfaces.js) records the views and the tabs' underline before
//   it, then plays them from there, both in the list's chunk (recordSwitch,
//   viewMotion.js), out of the first-load JS: 0.7 s expo.inOut for the views
//   and the underline's own 0.25 s, while the panel coming in rises 26 px
//   over 0.7 s expo.out, 0.12 s late; ScrollTrigger measures the page again
//   once the views have settled. Without motion it switches at once; without
//   Flip (its load failed) too.

// The tabs' and the panels' ids (ViewTabs.jsx): a page has one explorer, as
// it has one #explorer.
const ID = 'ex'

export default function ExplorerSection({ headingLevel = 2, routeBlock }) {
  const ref = useRef(null)
  useReveals(ref)
  const { project, model, view, unitId, setView, openUnit } = useExplorer()
  const motionNow = useMotionNow()
  const Heading = `h${headingLevel}`

  // The list's module once it is in, and whether the list has been on show:
  // from then on it stays in its panel, filters and all.
  const [list, setList] = useState(loadedUnitList)
  const [listShown, setListShown] = useState(false)
  if (view === 'list' && !listShown) setListShown(true)
  const listWanted = view === 'list'
  useEffect(() => {
    if (!listWanted || list) return undefined
    let live = true
    loadUnitList().then(
      (module) => {
        if (live) setList(module)
      },
      (error) => {
        console.error('[explorer] the list did not load:', error)
        if (live) setView('visual')
      },
    )
    return () => {
      live = false
    }
  }, [listWanted, list, setView])

  // What the views showed at the last commit, and what plays a switch's
  // Flip, recorded before its commit (recordSwitch) and played after it.
  const layout = useRef({ view, list: Boolean(list) })
  const flip = useRef(null)

  // A switch waits for what it shows (the list, and Flip where motion plays),
  // then records the views and the underline and changes the address. A
  // later switch overtakes one still waiting, a click on the tab still
  // selected or an arrow back to it too (ViewTabs passes them on, ruling
  // C8.8); with no switch waiting, that tab asks for nothing.
  const waiting = useRef(null)
  const switchTo = (next) => {
    if (next === view && !waiting.current) return
    waiting.current = next
    const motion = motionNow()
    Promise.all([
      motion ? loadSurfaces().then((surfaces) => surfaces.loadFlip()).catch(() => null) : null,
      next === 'list' ? loadUnitList() : null,
    ]).then(
      ([Flip, module]) => {
        if (waiting.current !== next) return
        waiting.current = null
        if (module) setList(module)
        if (next === layout.current.view) return
        if (Flip && motionNow()) flip.current = loadedUnitList()?.recordSwitch(Flip, ref.current, next)
        setView(next)
      },
      (error) => {
        if (waiting.current === next) waiting.current = null
        console.error('[explorer] the list did not load:', error)
      },
    )
  }

  // After a commit that changed what the views show: the switch's Flip, or
  // (no Flip recorded, or the list arriving after its view) ScrollTrigger
  // measuring the page again. Nothing without motion.
  useLayoutEffect(() => {
    const was = layout.current
    const now = { view, list: Boolean(list) }
    layout.current = now
    const switched = was.view !== now.view
    if (!switched && (was.list === now.list || now.view !== 'list')) return
    const play = switched ? flip.current : null
    if (switched) flip.current = null
    const motion = motionNow()
    if (!motion) return
    const refresh = () => motion.ScrollTrigger.refresh()
    if (play) play(motion.gsap, refresh)
    else refresh()
  }, [view, list, motionNow])

  const UnitList = listShown ? list?.default : null

  return (
    <section ref={ref} className="explorer" id="explorer" aria-labelledby="ex-h">
      <div className="explorer__head">
        {view === 'list' ? (
          <Heading key="list" className="h2" id="ex-h" data-split="">
            Изберете <em>апартамент</em>
          </Heading>
        ) : (
          <Heading key="visual" className="h2" id="ex-h" data-split="">
            Изберете <em>етаж</em>
          </Heading>
        )}
        <div data-fade="">
          {view === 'list' ? (
            <p className="lead">Филтрирайте по блок, етаж, вид и&nbsp;площ. Изберете ред, за да отворите апартамента.</p>
          ) : (
            <p className="lead">
              Изберете блок, после етаж: ще видите плана на етажа с&nbsp;всеки апартамент и&nbsp;площите на стаите.
              Наличността е&nbsp;от таблиците на КСМ&nbsp;Строй.
            </p>
          )}
          <StatusLegend />
        </div>
      </div>
      <StaleNotice project={project} />
      <ViewTabs value={view} onChange={switchTo} idBase={ID} />
      <div className="views">
        <div id={`${ID}-visual`} role="tabpanel" aria-labelledby={`${ID}-tab-visual`} data-view="visual" hidden={view !== 'visual'}>
          <FloorPicker routeBlock={routeBlock} />
        </div>
        <div id={`${ID}-list`} role="tabpanel" aria-labelledby={`${ID}-tab-list`} data-view="list" hidden={view !== 'list'}>
          {UnitList ? <UnitList project={project} model={model} block={routeBlock ?? undefined} unitId={view === 'list' ? unitId : null} onUnit={openUnit} /> : null}
        </div>
      </div>
    </section>
  )
}
