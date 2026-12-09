import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import ResponsivePicture from '../components/ui/ResponsivePicture'
import useMotion from '../motion/useMotion'
import useMotionNow from '../motion/useMotionNow'
import FacadeRails from './FacadeRails'
import { facadeOf } from './geometry'
import { loadedSurfaces, loadSurfaces } from './loadSurfaces'
import { floorKey } from './model'
import useHotFloor, { isPhone, useLastPress } from './useHotFloor'
import './explorer.css'

// The facade (spec §7.2; M3 §6.3; extract §4.20; the concept's
// explorer.js:215-555): the building cut out of its sky, a brass seam between
// the blocks, and on each block's outer edge the free apartments of every
// floor, as real buttons, the rails. A floor turns hot when the mouse points
// at it (its floor or its rail), when the keyboard focuses its rail, or on a
// first tap: the lens moves to it, the rest of the building dims, its count
// turns brass-l, and in full mode its block's edge panel (desktop) or the
// sheet (phones) shows it. Leaving the facade and its panel clears it after
// 320 ms. A mouse click, Enter or Space opens the floor (`onOpenFloor(block,
// floor, unitLabel?, { fromRect, opener })`); a touch or pen tap on a floor
// that is not hot only previews it, and the second tap opens it. Compact
// mode (Home) has no panel and no sheet, and neither has block mode, a block
// page's facade of one block (blockFacade.jsx), whose rows show its floors;
// only compact mode takes Home's look (fx--compact). The caption under the
// facade is its page's (`caption(floor)`, of the hot floor or null): the
// floor picker's (FloorPicker.jsx), Многофамилна's opening's, or Home's
// teaser's, a live region in compact mode; so each page's words stay out of
// the code the others load. A block page sets its own words under its
// facade, and leaves the caption out (mn-block.css).
//
// Picker mode, the building beside the floor list, is a component of its own
// (PickerFacade, below): it has none of the rails, the lens and the panels.
//
// `project` is the building's (projects/gr.js, projects/mn.js; useExplorer.js
// gives its shape), a prop because Home's teaser has no explorer around its
// facade: its building map's floors, its picture (its page's first, fetched
// first, where `priority` says so), its name, its seam, its floors' range
// for the keys and the steppers, the class its geometry hangs on, its
// `Lights`, a layer over the picture (Многофамилна's lit floors,
// FacadeLights.jsx), where it has one, and `namesApart`, where its block
// names are to stay apart in the page's text, not run together
// (Многофамилна's; Golden Residence's markup has them side by side, as it
// always had).
//
// The layout is CSS only (explorer.css, and a project's own stylesheet under
// its facade's class): a wrapper is the container the root's sizes measure,
// and a phone shows one block, cropped by the root's data-block. `model` is
// buildModel()'s, or null until the data arrives: every count reads `—`
// then, never a zero, and the facade works all the same. React renders the
// final state; GSAP (useMotionNow) only moves the lens, and the intro
// (useMotion) brings the picture, the seam and the counts in once, as the
// facade comes up from below. The hot floor's state is useHotFloor's, the
// rails FacadeRails'; the pointer and the keys are handled here, on the stage
// around them. `hotState`, where a page hands one over, is a hot floor of the
// page's own (its useHotFloor(), in the same shape): the facade shows and sets
// that one instead, and so does whatever else the page lights it from (a
// block page's rows, MnBlockPage.jsx).
//
// The edge panels and the sheet, and their wiring to the hot floor
// (FacadeSurfaces.jsx, which the facade hands its state and handlers, `fx`),
// are a chunk of their own (surfaces.js), which the full facade loads with
// the project's plans as it nears the screen, or when it is first pointed
// at, focused or touched, if that comes first; a floor that turns hot before
// then shows as they arrive. They are not in the prerendered HTML: nothing
// shows them until a floor is hot.
//
// `focusRail` ({ block, floor }) is a floor whose rail is to take the focus
// back: a stage that closed with no opener to give it to (spec §7.6, §7.10;
// ExplorerDialogs.jsx). A phone shows one block, and the other block's rails
// are off screen, so the facade turns to that floor's block first. A rail
// that still takes no focus leaves it on the block switch, never on the
// page's body. onRailFocused() says it is done.

const BLOCKS = ['А', 'Б']
// How far below the screen the facade starts to load its surfaces.
const NEAR = '0px 0px 600px 0px'
const NO_LENS = { x: 0, y: 0, width: 0, height: 0 }
const lensOf = (facade, key) => {
  const box = facade.shape.get(key)?.bbox
  return box ? { x: box.x, y: box.y, width: box.w, height: box.h } : NO_LENS
}
// Where the lens is now; nothing once the facade has gone, as a lens still
// moving then can be (the engine's ticker outlives the page).
const readLens = (node) => node && Object.fromEntries(['x', 'y', 'width', 'height'].map((name) => [name, Number(node.getAttribute(name))]))

// A floor of the model, or its placeholder until the data reaches it.
const floorOf = (model, facade, key) => model?.floors.get(key) ?? facade.placeholders.get(key)

// The floor a pointer is on: the nearest element that names one.
const keyOf = (event) => event.target.closest?.('[data-k]')?.dataset.k

// A block comes on show: the stage comes back up from .4 over 0.4 s.
const showBlock = (motion, stage) => motion?.gsap.fromTo(stage, { opacity: 0.4 }, { opacity: 1, duration: 0.4, ease: 'power2.out', clearProps: 'opacity' })

// The building beside the floor list (FloorPicker.jsx; client feedback
// 2026-12, §5.3): `block`'s floors, numbered beside it, the other block under
// a veil. It is the pointer's alone, hidden from assistive technology and out
// of the tab order, for the list says and opens every floor. A hovering mouse
// makes a floor hot (`hotState`, the picker's useHotFloor()), a click or a
// tap opens it at once, and one on the veil asks for the other block
// (`onOtherBlock`). A floor answers from the picture's outer edge, its
// number included, to the seam; the top floor with the sky over it, the
// first, the lowest band, with the ground under it. The box, its crops and
// what a narrow screen leaves out are floorPicker.css's.
function PickerFacade({ project, model, block, caption, sizes, hotState, onOpenFloor, onOtherBlock }) {
  const { map, picture, className, seam } = project.facade
  const { imageWidth: width, imageHeight: height } = map
  const facade = facadeOf(map)
  const floors = facade.rails[block]
  const { hot, setHot, scheduleClose } = hotState
  const hotClass = (key, base) => [base, hot?.key === key && 'is-hot'].filter(Boolean).join(' ') || undefined
  // A floor lights in its own colour (client feedback 2026-12, Gate B):
  // the model's, „unknown“ before the data (floorPicker.css).
  const colourOf = (key) => floorOf(model, facade, key)?.colour ?? 'unknown'

  const stageRef = useRef(null)
  const motionNow = useMotionNow()
  const shown = useRef(block)
  useLayoutEffect(() => {
    if (shown.current === block) return
    shown.current = block
    showBlock(motionNow(), stageRef.current)
  }, [block, motionNow])

  // The veil is no floor: the mouse leaves the last one there too.
  const onPointerOver = (event) => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') return
    const key = keyOf(event)
    if (key) setHot(key, 'mouse')
    else scheduleClose()
  }
  const onPointerLeave = (event) => {
    if (event.pointerType === 'mouse') scheduleClose()
  }
  // Not for the second click of a double one: on the veil, the first has
  // turned the building to this block.
  const onClick = (event) => {
    const floor = facade.shape.get(keyOf(event))
    if (floor && event.detail < 2) onOpenFloor(floor.block, floor.floor)
  }

  return (
    <div className={['fx fx--picker', className].filter(Boolean).join(' ')} data-block={block} style={{ '--seam': seam.x }} aria-hidden="true">
      <div ref={stageRef} className="fx__stage" onPointerOver={onPointerOver} onPointerLeave={onPointerLeave} onClick={onClick}>
        <div className="fx__clip">
          <div className="fx__frame">
            <ResponsivePicture image={picture} alt="" sizes={sizes ?? project.facade.sizes} className="fx__pic" />
            <svg className="fx__svg" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" focusable="false">
              {floors.map(({ key, d, bbox }, i) => {
                const top = i > 0 ? bbox.y : 0
                const foot = i < floors.length - 1 ? bbox.y + bbox.h : height
                return (
                  <g key={key} data-k={key} data-colour={colourOf(key)} className={hotClass(key)}>
                    <rect className="fx__hit" x={block === 'А' ? -width : seam.x} y={top} width={block === 'А' ? width + seam.x : width} height={foot - top} />
                    <path className="fx__floor" d={d} />
                  </g>
                )
              })}
            </svg>
          </div>
          <div className="fx__veil" data-block={block === 'А' ? 'Б' : 'А'} onClick={onOtherBlock} />
        </div>
        {floors.map(({ key, floor, bbox }) => (
          <span key={key} className={hotClass(key, 'fx__no')} data-colour={colourOf(key)} style={{ '--cy': bbox.y + bbox.h / 2 }}>
            {floor}
          </span>
        ))}
      </div>
      {caption ? <p className="fx__cap">{caption()}</p> : null}
    </div>
  )
}

export default function Facade(props) {
  return props.mode === 'picker' ? <PickerFacade {...props} /> : <RailFacade {...props} />
}

function RailFacade({ project, model, mode = 'full', caption, initialBlock = 'А', focusRail = null, hotState, onOpenFloor, onRailFocused }) {
  // The panels and the sheet are full mode's alone; Home's look and its live
  // caption, compact mode's.
  const bare = mode !== 'full'
  const compact = mode === 'compact'
  const { map, picture, art, priority, sizes, alt, className, seam, Lights, namesApart } = project.facade
  const { min, max } = project.floors
  const facade = facadeOf(map)
  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const railRefs = useRef(new Map())
  const holeRef = useRef(null)
  const tintRef = useRef(null)
  const hlRef = useRef(null)
  const maskId = `fx${useId().replace(/[^\w-]/g, '')}`
  const motionNow = useMotionNow()
  const [phoneBlock, setPhoneBlock] = useState(initialBlock === 'Б' ? 'Б' : 'А')
  const isFloor = useCallback((key) => facade.shape.has(key), [facade])
  const own = useHotFloor({ compact: bare, isFloor })
  const { hot, lens, setHot, clearHot, scheduleClose, cancelClose, giveWay } = hotState ?? own

  // A rail asked to take the focus back: its block on show, in this render,
  // so the rail is on screen by the time the focus moves.
  const [railAsked, setRailAsked] = useState(null)
  if (focusRail !== railAsked) {
    setRailAsked(focusRail)
    if (focusRail) setPhoneBlock(focusRail.block)
  }
  useLayoutEffect(() => {
    if (!focusRail) return
    const rail = railRefs.current.get(floorKey(focusRail.block, focusRail.floor))
    rail?.focus({ preventScroll: true })
    if (document.activeElement !== rail) rootRef.current?.querySelector('.fxm [aria-pressed="true"]')?.focus({ preventScroll: true })
    onRailFocused?.()
  }, [focusRail, onRailFocused])

  // The press a click comes from (the stage's pointerdown): its pointer, and
  // the floor that was hot as it began. A touch or pen tap on any other floor
  // only previews it. The click spends it, so a click with no press of its
  // own (an assistive technology's) opens the floor, as Enter does.
  const stagePress = useRef(null)
  const lastPress = useLastPress()
  // A rail Space opened: the click a browser may still send it on Space's
  // keyup is not a second opening. Enter's own click never comes (its keydown
  // is prevented). Any blur ends it: the plan stage takes the focus before the
  // keyup, which then never reaches the facade, and the next click on a floor
  // is a click of its own (ruling C7.1).
  const keyed = useRef(false)
  const overPanel = useRef(false)
  // The panels and the sheet, once their chunk and the project's plans are
  // in. Never at the first render of the prerendered page: nothing has
  // loaded them before it hydrates.
  const [surfaces, setSurfaces] = useState(() => (bare ? null : loadedSurfaces(project)))
  const mounted = useRef(true)
  const needSurfaces = useCallback(() => {
    if (bare || surfaces) return
    loadSurfaces(project).then((module) => {
      if (mounted.current) setSurfaces(module)
    }, (error) => {
      // Offline, a new deploy replaced the chunk, or the chunk itself failed:
      // the facade still opens its floors, without the panel or the sheet,
      // and the console says why (ruling C7.6).
      console.error('[explorer] the facade’s panels did not load:', error)
    })
  }, [bare, surfaces, project])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  // The surfaces load as the facade nears the screen.
  useEffect(() => {
    if (bare || surfaces) return undefined
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) needSurfaces()
    }, { rootMargin: NEAR })
    observer.observe(rootRef.current)
    return () => observer.disconnect()
  }, [bare, surfaces, needSurfaces])

  // The lens: from floor to floor over 0.25 s power2.out, from where it is,
  // and at once onto the first hot floor; its tint fades over 0.2 s.
  const lensShown = useRef({ key: null, hot: false })
  const lensMoving = useRef(null)
  useLayoutEffect(() => {
    const was = lensShown.current
    const now = { key: lens, hot: hot !== null }
    lensShown.current = now
    const motion = motionNow()
    if (!motion) return
    const { gsap } = motion
    if (now.key !== was.key && was.key && was.hot) {
      const nodes = [holeRef.current, tintRef.current, hlRef.current]
      gsap.fromTo(nodes, { attr: lensMoving.current ?? lensOf(facade, was.key) }, {
        attr: lensOf(facade, now.key),
        duration: 0.25,
        ease: 'power2.out',
        // Only the box: the tint's fade, on one of these, carries on.
        overwrite: 'auto',
        onUpdate: () => { lensMoving.current = readLens(holeRef.current) },
        onComplete: () => { lensMoving.current = null },
      })
    }
    if (now.hot !== was.hot) {
      gsap.fromTo(tintRef.current, { attr: { 'fill-opacity': was.hot ? 0.2 : 0 } }, { attr: { 'fill-opacity': now.hot ? 0.2 : 0 }, duration: 0.2, ease: 'power2.out', overwrite: 'auto' })
    }
  }, [lens, hot, motionNow, facade])

  // The intro, once, as the facade comes up from below (extract §4.20): the
  // picture fades in, the seam draws down, the counts rise floor by floor. A
  // facade already on screen stays as it is.
  useMotion(rootRef, ({ gsap }) => {
    const root = rootRef.current
    if (!root || root.getBoundingClientRect().top < window.innerHeight) return
    const counts = [...root.querySelectorAll('.fx__cnt')].sort((a, b) => {
      const [first, second] = [facade.shape.get(a.dataset.k), facade.shape.get(b.dataset.k)]
      return first.floor - second.floor || first.block.localeCompare(second.block)
    })
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 70%', once: true } })
      .from(root.querySelector('.fx__pic'), { opacity: 0, duration: 1.2, ease: 'power2.out', clearProps: 'opacity' }, 0)
      .from(root.querySelector('.fx__seam'), { attr: { y2: seam.top }, duration: 1.2, ease: 'expo.out' }, 0.2)
      .from(counts, { opacity: 0, y: 10, duration: 0.6, ease: 'expo.out', stagger: 0.03, clearProps: 'opacity,transform' }, 0.3)
  })

  // Opens a floor; the sheet, if it shows it, gives way.
  const open = (key, unitLabel, meta) => {
    const { block, floor } = facade.shape.get(key)
    giveWay()
    onOpenFloor?.(block, floor, unitLabel, meta)
  }

  // What a floor opened from a rail or from the building hands on (ruling
  // F5): the plan of the panel or the sheet on show, and the floor's rail.
  const openFromFacade = (key) => {
    const plan = (hot?.on === 'sheet' ? document.querySelector('.sheet[data-open]') : rootRef.current?.querySelector('.fxp[data-open]'))
      ?.querySelector('svg.plan')
    open(key, undefined, { fromRect: plan?.getBoundingClientRect() ?? null, opener: railRefs.current.get(key) })
  }

  const onPointerDown = (event) => {
    stagePress.current = { pointer: event.pointerType || 'mouse', hot: hot?.key ?? null }
    needSurfaces()
  }
  // A press the browser takes for a scroll ends in no click.
  const onPointerCancel = () => {
    stagePress.current = null
  }
  // A mouse (or a pointer that hovers) makes a floor hot; a finger or a pen
  // never does by passing over it.
  const onPointerOver = (event) => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') return
    const key = keyOf(event)
    if (key) setHot(key, 'mouse')
  }
  const onPointerLeave = (event) => {
    if (event.pointerType === 'mouse') scheduleClose()
  }
  const onClick = (event) => {
    const pressed = stagePress.current
    stagePress.current = null
    const key = keyOf(event)
    if (!key) return
    if (keyed.current) {
      keyed.current = false
      return
    }
    if ((pressed?.pointer === 'touch' || pressed?.pointer === 'pen') && pressed.hot !== key) {
      setHot(key, 'tap')
      return
    }
    openFromFacade(key)
  }
  // The keyboard's focus on a rail makes its floor hot. A pointer's press
  // focuses the rail too, a mouse's before its pointerup and a finger's after
  // it: that leaves the floor to the click.
  const onFocus = (event) => {
    needSurfaces()
    const key = event.target.closest?.('.fx__cnt')?.dataset.k
    if (key && lastPress.current.keyboard) setHot(key, 'kbd')
  }
  // Focus leaving the facade and its panels clears the floor, as the mouse
  // leaving does (not on a phone, whose sheet stays until it is closed). A
  // pointer's press on the building or in a panel takes the focus off a rail
  // without leaving them: a finger has already left the panel when its press
  // moves the focus.
  const onBlur = (event) => {
    keyed.current = false
    if (rootRef.current?.contains(event.relatedTarget) || overPanel.current || isPhone()) return
    const area = lastPress.current.target?.closest?.('.fx__stage, .fxp')
    if (area && rootRef.current?.contains(area)) return
    scheduleClose()
  }
  const onKeyDown = (event) => {
    const rail = event.target.closest?.('.fx__cnt')
    if (!rail) return
    const { block, floor } = facade.shape.get(rail.dataset.k)
    let next = null
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      keyed.current = event.key === ' '
      openFromFacade(rail.dataset.k)
      return
    }
    if (event.key === 'Escape') {
      clearHot()
      return
    }
    if (event.key === 'ArrowUp') next = floorKey(block, Math.min(max, floor + 1))
    if (event.key === 'ArrowDown') next = floorKey(block, Math.max(min, floor - 1))
    if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !isPhone()) next = floorKey(event.key === 'ArrowLeft' ? 'А' : 'Б', floor)
    if (next && next !== rail.dataset.k) {
      event.preventDefault()
      railRefs.current.get(next)?.focus()
    }
  }
  const onKeyUp = () => {
    // After any click the key sent.
    setTimeout(() => {
      keyed.current = false
    })
  }

  // A phone shows one block: the switch keeps the floor that was hot, in the
  // other block.
  const switchBlock = (block) => {
    if (block === phoneBlock) return
    const keep = hot ? facade.shape.get(hot.key).floor : null
    setPhoneBlock(block)
    clearHot()
    showBlock(motionNow(), stageRef.current)
    if (keep && isPhone()) setHot(floorKey(block, keep), 'tap')
  }

  const hotFloor = hot ? floorOf(model, facade, hot.key) : null
  const lensRect = lensOf(facade, lens)
  const lensColour = lens ? floorOf(model, facade, lens).colour : 'unknown'
  const rootClass = ['fx', className, compact && 'fx--compact', hot && 'is-hot', hot?.source === 'kbd' && 'is-kbd'].filter(Boolean).join(' ')
  const { imageWidth: width, imageHeight: height } = map
  // What the edge panels and the sheet read, once their chunk is in
  // (FacadeSurfaces.jsx).
  const fx = surfaces && { project, shape: facade.shape, hot, floor: hotFloor, lens, block: phoneBlock, anchor: stageRef, rails: railRefs, open, setHot, clearHot, keep: cancelClose, leave: scheduleClose, over: overPanel }

  return (
    <div className="fx-wrap">
      <div ref={rootRef} className={rootClass} data-block={phoneBlock} onPointerEnter={needSurfaces} onFocus={onFocus} onBlur={onBlur}>
        <div className="fxm">
          <div className="seg" role="group" aria-label="Блок">
            {BLOCKS.map((block) => (
              <button key={block} type="button" aria-pressed={phoneBlock === block} onClick={() => switchBlock(block)}>
                Блок&nbsp;{block}
              </button>
            ))}
          </div>
          <span className="small">Докоснете етаж</span>
        </div>
        <div
          ref={stageRef}
          className="fx__stage"
          role="group"
          aria-label={`${alt}. Изберете етаж.`}
          onPointerDown={onPointerDown}
          onPointerCancel={onPointerCancel}
          onPointerOver={onPointerOver}
          onPointerLeave={onPointerLeave}
          onClick={onClick}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
        >
          <p className="fx__bname fx__bname--a">Блок&nbsp;А</p>
          {/* Apart in the page's text too, where the project asks (projects/mn.js). */}
          {namesApart ? ' ' : null}
          <p className="fx__bname fx__bname--b">Блок&nbsp;Б</p>
          <div className="fx__clip" aria-hidden="true">
            <div className="fx__frame">
              <ResponsivePicture image={picture} art={art} alt="" sizes={sizes} className="fx__pic" priority={priority} />
              {Lights && <Lights model={model} project={project} />}
              <svg className="fx__svg" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" focusable="false">
                <defs>
                  <mask id={maskId} maskUnits="userSpaceOnUse" x="-10" y="-10" width={width + 20} height={height + 20}>
                    <rect x="-10" y="-10" width={width + 20} height={height + 20} fill="#fff" />
                    <rect ref={holeRef} className="fx__hole" {...lensRect} fill="#000" />
                  </mask>
                </defs>
                <rect className="fx__dim" x="-10" y="-10" width={width + 20} height={height + 20} mask={`url(#${maskId})`} />
                <rect ref={tintRef} className="fx__tint" data-colour={lensColour} {...lensRect} fillOpacity={hot ? 0.2 : 0} />
                <rect ref={hlRef} className="fx__hl" {...lensRect} />
                <line className="fx__seam" x1={seam.x} y1={seam.top} x2={seam.x} y2={seam.bottom} />
                <g className="fx__floors">
                  {facade.shapes.map(({ key, block, d }) => (
                    <path key={key} className="fx__floor" d={d} data-k={key} data-block={block} />
                  ))}
                </g>
              </svg>
            </div>
          </div>
          <FacadeRails rails={facade.rails} model={model} hotKey={hot?.key ?? null} railRefs={railRefs} />
        </div>
        <p className="fx__cap" aria-live={compact ? 'polite' : undefined}>
          {caption?.(hotFloor)}
        </p>
        {fx ? <surfaces.FacadePanels fx={fx} /> : null}
      </div>
      {fx ? <surfaces.FacadeSheet fx={fx} /> : null}
    </div>
  )
}
