import { useLayoutEffect, useRef } from 'react'
import ResponsivePicture from '../components/ui/ResponsivePicture'
import useMotionNow from '../motion/useMotionNow'
import { facadeOf } from './geometry'
import './explorer.css'

// The building beside the floor list (FloorPickerView.jsx; client feedback
// 2026-12, §5.3): `block`'s floors, numbered beside it, the other block under
// a veil. It is the pointer's alone, hidden from assistive technology and out
// of the tab order, for the list says and opens every floor. A hovering mouse
// makes a floor hot (`hotState`, the picker's useHotFloor()), a click or a
// tap opens it at once, and one on the veil asks for the other block
// (`onOtherBlock`). A floor answers from the picture's outer edge, its
// number included, to the seam; the top floor with the sky over it, the
// first, the lowest band, with the ground under it. Each floor lights in its
// own colour, the model's (client feedback 2026-12, Gate B).
//
// A module of its own, apart from the facade with the rails (Facade.jsx), so
// a page with the picker alone (Home, Golden Residence's) never loads the
// rails, the lens and the panels' wiring. The box's base, its picture and its
// drawing, is explorer.css's, which it brings itself; its crops and what a
// narrow screen leaves out are floorPicker.css's.

// A floor of the model, or its placeholder until the data reaches it.
const floorOf = (model, facade, key) => model?.floors.get(key) ?? facade.placeholders.get(key)

// The floor a pointer is on: the nearest element that names one.
const keyOf = (event) => event.target.closest?.('[data-k]')?.dataset.k

// A block comes on show: the stage comes back up from .4 over 0.4 s.
const showBlock = (motion, stage) => motion?.gsap.fromTo(stage, { opacity: 0.4 }, { opacity: 1, duration: 0.4, ease: 'power2.out', clearProps: 'opacity' })

export default function PickerFacade({ project, model, block, caption, sizes, hotState, onOpenFloor, onOtherBlock }) {
  const { map, picture, className, seam } = project.facade
  const { imageWidth: width, imageHeight: height } = map
  const facade = facadeOf(map)
  const floors = facade.rails[block]
  const { hot, setHot, scheduleClose } = hotState
  const hotClass = (key, base) => [base, hot?.key === key && 'is-hot'].filter(Boolean).join(' ') || undefined
  // A floor lights in its own colour: the model's, „unknown“ before the data
  // (floorPicker.css).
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
