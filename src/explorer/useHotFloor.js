import { useCallback, useEffect, useRef, useState } from 'react'

// The floor picker's hot floor (client feedback 2026-12, §5.3): the one the
// building (PickerFacade.jsx) and the list (FloorList.jsx) light together,
// { key: 'А-5', source: 'mouse' | 'kbd' }, or null. setHot(key, source) lights
// a floor at once; scheduleClose() lets it go after 320 ms, unless another
// lights before then, so the light passes from floor to floor without going
// out between them.

const CLOSE_MS = 320

export default function useHotFloor() {
  const [hot, show] = useState(null)
  const closeTimer = useRef(0)

  const setHot = useCallback((key, source) => {
    clearTimeout(closeTimer.current)
    show({ key, source })
  }, [])

  const scheduleClose = useCallback(() => {
    clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => show(null), CLOSE_MS)
  }, [])

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  return { hot, setHot, scheduleClose }
}

// The page's latest press: a key's, or a pointer's and the element it landed
// on. A key without Ctrl, Alt or ⌘ makes the next focus the keyboard's, and a
// pointer's press, wherever it lands, a pointer's: the rule :focus-visible
// follows. It watches the whole page, because Tab reaches a row from
// anywhere, and in the capture phase, so it is set before any handler moves
// the focus. (jsdom matches :focus-visible on every focus, so the tests could
// not tell the selector's two cases apart.)
export function useLastPress() {
  const last = useRef({ keyboard: true, target: null })
  useEffect(() => {
    const onKey = (event) => {
      if (!event.ctrlKey && !event.altKey && !event.metaKey) last.current = { keyboard: true, target: null }
    }
    const onPointer = (event) => {
      last.current = { keyboard: false, target: event.target }
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer, true)
    }
  }, [])
  return last
}
