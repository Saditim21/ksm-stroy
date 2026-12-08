import { Fragment } from 'react'
import Button from '../../components/ui/Button'
import ResponsivePicture from '../../components/ui/ResponsivePicture'
import RollingNumber from '../../components/ui/RollingNumber'
import { STATUS_ORDER, statusLook, statusWord } from '../../components/ui/status'
import { GR_FACTS } from '../../config/facts'
import { grCounts } from '../../data/availability/select'
import { useAvailability } from '../../data/availability/useAvailability'
import grDay from '../../data/images/gr-day.json'

// The Golden Residence hero, #top (client feedback, 2026-12): the building by
// day, under a light wash at the left, where the text stands: the address,
// the page's one H1, „Golden Residence“, on two lines, and two counts, the
// 192 apartments in 2 blocks and the free ones now. Under them the status
// bar, with its words, and the two actions: the free apartments, in the
// explorer, and the inquiry on this page. On a phone the text is under the
// picture.
//
// The counts are live. Until the data arrives the free one is `—`
// (RollingNumber), as in the prerendered HTML, and the bar is empty; its
// words keep their room (gr.css), so nothing moves. A status with no
// apartments has neither a piece of the bar nor words.
//
// The picture, its sizes and its framing are those of Home's Golden Residence
// half, so the hero move from Home (SplitHero.jsx) lands on this very frame.
// The entrance is gr.css's, all CSS from the first paint; after the hero move
// the picture is already in place, and the rest starts sooner.

// A non-breaking space inside „жк Левски Г“ and after a one-letter word
// (spec §3.3).
const ADDRESS = <>ул. Ген. Климент Бояджиев, жк&nbsp;Левски&nbsp;Г, София</>

// One word of the title: its mask, and the word that rises inside it.
function Word({ children }) {
  return (
    <span className="line-mask">
      <span className="split-line">{children}</span>
    </span>
  )
}

export default function GrHero() {
  const counts = grCounts(useAvailability())
  const free = counts?.available ?? null
  const statuses = counts ? STATUS_ORDER.filter((status) => counts[status] > 0) : []

  return (
    <section className="grhero" id="top" aria-labelledby="gr-h">
      <div className="grhero__media">
        <ResponsivePicture image={grDay['gr-day']} alt="Golden Residence, визуализация" sizes="100vw" priority />
      </div>
      <div className="grhero__in">
        <p className="grhero__addr">{ADDRESS}</p>
        <h1 className="grhero__title" id="gr-h">
          <Word>Golden</Word>{' '}
          <Word>
            <em>Residence</em>
          </Word>
        </h1>
        <div className="grhero__facts">
          <p className="fact">
            <span className="num">{GR_FACTS.apartments}</span>{' '}
            <span>
              апартамента в&nbsp;{GR_FACTS.blocks}&nbsp;блока
            </span>
          </p>
          <p className="fact fact--free">
            <RollingNumber value={free} className="num" />{' '}
            <span>{statusWord('available', free)} в&nbsp;момента</span>
          </p>
        </div>
        <div className="grhero__mix">
          <div className="grhero__bar" aria-hidden="true">
            {statuses.map((status) => (
              <i key={status} className={`s-${statusLook(status)}`} style={{ flexGrow: counts[status] }} />
            ))}
          </div>
          <p className="grhero__words">
            {statuses.map((status) => (
              <Fragment key={status}>
                <span className={`s-${statusLook(status)}`}>
                  {counts[status]} {statusWord(status, counts[status])}
                </span>{' '}
              </Fragment>
            ))}
          </p>
        </div>
        <div className="grhero__actions">
          <Button href="#explorer" variant="solid">
            Вижте свободните апартаменти
            <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" focusable="false">
              <path d="M9 3v12M4 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </Button>
          <Button href="#zapitvane">Запитване</Button>
        </div>
      </div>
    </section>
  )
}
