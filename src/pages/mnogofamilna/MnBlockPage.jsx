import InquirySection from '../../components/inquiry/InquirySection'
import Button from '../../components/ui/Button'
import Seam from '../../components/ui/Seam'
import { STATUS_ORDER } from '../../components/ui/status'
import StatusCount from '../../components/ui/StatusCount'
import { availabilityPreload } from '../../data/availability/useAvailability'
import { MN_FACTS } from '../../data/mnogofamilna/facts'
import { ExplorerProvider } from '../../explorer/ExplorerContext'
import FloorPicker from '../../explorer/FloorPicker'
import { MN_PROJECT } from '../../explorer/projects/mn'
import useExplorer from '../../explorer/useExplorer'
import { preloadWithDocument } from '../../utils/documentPreloads'
import { DISPLAY_FONT_PRELOADS } from '../../utils/fontLinks'
import { MN_INQUIRY } from './inquiry'
import './mn-block.css'

// A Многофамилна block page, /projects/mnogofamilna-sgrada/block-a and
// block-b (spec M3 §6.5; client feedback 2026-12, §5.3): one template for
// both blocks.
// - The head, a hinge (Golden Residence's block page head, .bp, M3 §4.1):
//   the way back „Към Многофамилна сграда“ and the H1 „Многофамилна сграда,
//   блок *А*“ against the seam; the block's facts, its counts by status and
//   the date they are from after it.
// - Then #explorer, the floor picker of the building's own page
//   (FloorPicker.jsx), on this block: its floors as rows, from 10 down to 2,
//   beside its own half of the building by day, and the other block a link to
//   its page. There is no list here: the building's page has it.
// - Then the inquiry (#kontakti, #zapitvane), in Многофамилна's words and
//   with its subjects, Многофамилна first and chosen (MN_INQUIRY).
// Its numbers are the dated snapshot of 01.12.2025 until Многофамилна's
// sheets are live (projects/mn.js), so the prerendered page shows them. The
// explorer's provider, Многофамилна's, writes the block's own floors bare in
// the address (?floor=7) and reads a deep link once the page has hydrated:
// it jumps to #explorer, and opens the floor view and the unit panel.
//
// The two dialogs are a chunk of their own (surfaces.js), with
// Многофамилна's plans. The floors stand in the first screen, so the picker
// does not load it as it nears the screen, beside the page's first picture,
// only as a pointer comes over it, presses in it, or the focus comes into it
// (spec M3 §10, Diptych §12: preloaded on the first hover or focus).
//
// The availability API and both display faces, which the title sets in the
// first viewport, are preloaded with the document the page is first loaded
// as, never again on a client-side visit (ruling C5.4).

const PRELOADS = [availabilityPreload, ...DISPLAY_FONT_PRELOADS]
const { perBlock, residentialFloors, perFloor, floors } = MN_FACTS
// A no-break space binds each count to its noun (M3 §4.5).
const FACTS = `${perBlock}\u00A0апартамента · ${residentialFloors}\u00A0етажа (${floors.min}–${floors.max}) · ${perFloor}\u00A0на етаж`
// The project the building is drawn from: Многофамилна's, showing one half at
// every width (fx--block, mn-facade.css), so its picture is twice as wide as
// its box from 1360 px too. Both blocks' floors stay in it: a deep link may
// open one of the other block's, and the picker turns to it.
const FACADE_PROJECT = Object.freeze({
  ...MN_PROJECT,
  facade: Object.freeze({
    ...MN_PROJECT.facade,
    className: `${MN_PROJECT.facade.className} fx--block`,
    sizes: '(max-width: 559px) 144vw, (max-width: 999px) 861px, (max-width: 1359px) 74vw, 86vw',
  }),
})

// The way back's arrow, drawn as the actions' arrow is (Button), pointing back.
const BACK = (
  <svg className="arr" viewBox="0 0 18 10" width="18" height="10" aria-hidden="true" focusable="false">
    <path d="M18 5H2M6 1L2 5l4 4" fill="none" stroke="currentColor" strokeWidth="1.2" />
  </svg>
)

// Words of the title that keep together: their mask, and the words that rise
// inside it with their line (mn-block.css).
function Words({ children }) {
  return (
    <span className="line-mask">
      <span className="split-line">{children}</span>
    </span>
  )
}

// The head. The H1's words stand in masks of their own, side by side, where
// the title may break (after „Многофамилна“ and after „сграда,“), so it
// breaks as its words alone would, and rises line by line (the concept's
// js/mnogofamilna-block-a.js:101-102).
function Head({ block }) {
  const { model, dated } = useExplorer()
  const counts = model?.blocks[block].counts
  return (
    <div className="bp hinge">
      <div className="bp__id">
        <Button to="/projects/mnogofamilna-sgrada" prefetch="intent" variant="link" className="bp__back">
          {BACK}
          Към Многофамилна сграда
        </Button>
        <h1 className="bp__title">
          <Words>Многофамилна</Words> <Words>сграда,</Words> <Words>блок&nbsp;<em>{block}</em></Words>
        </h1>
      </div>
      <div className="mbh">
        <p className="bp__facts">{FACTS}</p>
        <div className="legend">
          {STATUS_ORDER.map((status) => (
            <StatusCount key={status} status={status} count={counts ? counts[status] : null} />
          ))}
        </div>
        {dated ? <p className="small mbh__date">По данни към {dated}.</p> : null}
      </div>
      <Seam />
    </div>
  )
}

export default function MnBlockPage({ block }) {
  preloadWithDocument(PRELOADS)
  return (
    <ExplorerProvider project={MN_PROJECT} routeBlock={block}>
      <div className="mbp">
        <Head block={block} />
        <section className="explorer" id="explorer" aria-labelledby="mbl-h">
          <h2 className="sr-only" id="mbl-h">
            Етажи и&nbsp;апартаменти
          </h2>
          <FloorPicker routeBlock={block} facadeProject={FACADE_PROJECT} warmNear={false} />
        </section>
        <InquirySection page="mnogofamilna" {...MN_INQUIRY} />
      </div>
    </ExplorerProvider>
  )
}
