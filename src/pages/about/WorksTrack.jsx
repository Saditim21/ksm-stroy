import { useRef } from 'react'
import { Link } from 'react-router'
import Button from '../../components/ui/Button'
import ResponsivePicture from '../../components/ui/ResponsivePicture'
import useMediaQuery from '../../hooks/useMediaQuery'
import useMotion from '../../motion/useMotion'
import useReveals from '../../motion/useReveals'
import { jumpTo } from '../../utils/scroll'
import { WORKS } from './photos'

// What they built, #obekti (polish spec §4): Обекти's seven works, each a
// stack of three of its photographs, its name (a link to its record on
// Обекти, /blog#<id>) and its place and type, then „Всички обекти“.
//
// On a desktop tall enough, where motion runs, the section pins and its
// track slides sideways with the scroll; each stack fans out as it reaches
// the middle of the screen and gathers as it leaves. The row and the pin are
// laid out only while that runs (data-slide, about.css): on a phone, a short
// screen, or without motion, the works stand in a grid, each stack fanned a
// little, every one of them on the page. The stacks are decoration: the
// names carry the words. A name reached with Tab brings the page to where the
// slide has its work in the middle of the screen.

// Below this line the works stand still: a phone, or a screen too short for
// the heading, a work's photographs and its name in one pinned screen (a
// phone on its side, a low laptop window): from 680 px of height the
// photographs get 380 px of width or more. The slide follows the screen
// across it (a tablet turned, a window resized): the setup runs again, and
// undoes or makes the slide.
const STILL = '(max-width: 900px), (max-height: 679px)'
// The front photograph is as wide as its stack; the two behind it show only
// their edges on a phone, where the stack rests, so a phone asks for them at
// half the screen (a lighter first load). On a desktop all three fan out.
const FRONT_SIZES = '(max-width: 900px) 86vw, 39vw'
const BACK_SIZES = '(max-width: 900px) 50vw, 39vw'
// The three photographs at rest, back to front: [rotation, x %, y %].
const REST = [[-7, -9, 5], [5, 8, -3], [-2, 0, 0]]
const SPREAD = [[-8, -16, -7], [6, 14, 5], [-1, 0, 0]]

export default function WorksTrack() {
  const ref = useRef(null)
  useReveals(ref)
  const still = useMediaQuery(STILL)

  useMotion(ref, ({ gsap }) => {
    const root = ref.current
    const track = root?.querySelector('.trk__track')
    if (!track || still) return undefined
    // The row and its one pinned screen, before anything measures them.
    root.setAttribute('data-slide', '')
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth + 40)
    const slide = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: { trigger: root.querySelector('.trk__pin'), start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true },
    })
    for (const stack of root.querySelectorAll('.trk__stack')) {
      const photos = [...stack.children].reverse()
      gsap.timeline({ scrollTrigger: { trigger: stack, containerAnimation: slide, start: 'left 85%', end: 'right 15%', scrub: true } })
        .to(photos, { rotation: (k) => SPREAD[k][0], xPercent: (k) => SPREAD[k][1], yPercent: (k) => SPREAD[k][2], ease: 'sine.inOut', duration: 1 })
        .to(photos, { rotation: (k) => REST[k][0], xPercent: (k) => REST[k][1], yPercent: (k) => REST[k][2], ease: 'sine.inOut', duration: 1 })
    }
    // The slide moves the row as far as the page scrolls, from its pin's
    // start. Only for the keyboard: a press on a name focuses it too, and the
    // name would go from under the pointer.
    const show = ({ target }) => {
      const work = target.closest('li')
      if (!work || !target.matches(':focus-visible')) return
      const middle = work.offsetLeft + work.offsetWidth / 2 - window.innerWidth / 2
      jumpTo(Math.round(slide.scrollTrigger.start + Math.min(distance(), Math.max(0, middle))))
    }
    track.addEventListener('focusin', show)
    return () => {
      track.removeEventListener('focusin', show)
      root.removeAttribute('data-slide')
    }
  }, [still])

  return (
    <section ref={ref} className="trk" id="obekti" aria-labelledby="trk-h">
      <div className="trk__pin">
        <div className="trk__head">
          <h2 className="h2" id="trk-h" data-split="">
            Какво сме <em>построили</em>
          </h2>
          <p className="trk__sub" data-fade="">Седем обекта от Созопол до Огняново</p>
        </div>
        <ol className="trk__track">
          {WORKS.map(({ id, name, meta, rough, photos }) => (
            <li key={id} className="trk__p">
              <div className="trk__room" aria-hidden="true">
                <div className="trk__stack">
                  {[...photos].reverse().map((image, i) => (
                    <div key={image.path} className="trk__ph" data-n={2 - i}>
                      <ResponsivePicture image={image} alt="" sizes={i === 2 ? FRONT_SIZES : BACK_SIZES} />
                    </div>
                  ))}
                </div>
              </div>
              <h3 className="trk__n">
                <Link to={`/blog#${id}`} prefetch="intent">
                  {name}
                </Link>
                {rough ? (
                  <>
                    {' '}
                    <span className="trk__tag">груб строеж</span>
                  </>
                ) : null}
              </h3>
              <p className="trk__m">{meta}</p>
            </li>
          ))}
          <li className="trk__end">
            <p>И&nbsp;още обекти в&nbsp;портфолиото ни.</p>
            <Button to="/blog">Всички обекти</Button>
          </li>
        </ol>
      </div>
    </section>
  )
}
