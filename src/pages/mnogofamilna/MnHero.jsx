import { presetInquiry } from '../../components/inquiry/inquiryStore'
import Button from '../../components/ui/Button'
import RollingNumber from '../../components/ui/RollingNumber'
import ThemePicture from '../../components/ui/ThemePicture'
import buildings from '../../data/images/buildings.json'
import mnDay from '../../data/images/mn-day.json'
import mnNight from '../../data/images/mn-night.json'
import { MN_FACTS } from '../../data/mnogofamilna/facts'
import useExplorer from '../../explorer/useExplorer'
import { bindAddress, plural } from '../../utils/format'

// The Многофамилна hero, #top (client feedback, 2026-12): Golden Residence's
// (GrHero.jsx), for this building. The picture is under a wash of the ground
// at the left, where the text stands: the УПИ address; the page's one H1, on
// two lines, „Многофамилна“ and „жилищна *сграда*“; two counts, the 144
// apartments in 2 blocks and the free ones; and the two actions, the free
// apartments, in the explorer, and the inquiry on this page. On a phone the
// text is under the picture.
//
// The free ones are the model's, from the dated snapshot, so they are in the
// prerendered HTML: never `—`, never a zero, and with the date they are from.
// The date goes only with live rows, whose count then rolls in (M3 §5).
//
// The picture follows the theme (ThemePicture): the building by day in the
// light theme, at night in the dark one, on a phone the night's crop of its
// nearer tower (mn-dusk-m). mn.css frames each. The entrance is mn.css's, all
// CSS from the first paint; the pictures settle in a box of their own, so the
// one the theme switch brings in never replays it.

// A no-break space binds what an address keeps together (bindAddress).
const ADDRESS = bindAddress('УПИ V-1344, кв. 33, ж.к. Връбница-1, гр. София')

// Day and night.
const PICTURES = {
  light: { image: mnDay['mn-day'] },
  dark: { image: mnNight['mn-dusk'], art: { media: '(max-width: 900px)', image: buildings['mn-dusk-m'] }, imgClassName: 'mnhero__night' },
}

// One line of the title: its mask, and the words that rise inside it.
function Line({ children }) {
  return (
    <span className="line-mask">
      <span className="split-line">{children}</span>
    </span>
  )
}

// „Запитване“ (spec §5.3): a plain left click presets the inquiry with the
// building, which glides the page there (inquiryStore.js), and takes the
// jump from the browser and the router, so the address stays as it was. A
// click that opens a tab or a window, and the page without its script,
// follow the link to #zapitvane.
function toInquiry(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  presetInquiry({ option: 'mnogofamilna' })
}

export default function MnHero() {
  const { project, model, dated } = useExplorer()
  const free = model ? model.totals.available : null

  return (
    <section className="mnhero" id="top" aria-labelledby="mn-h">
      <div className="mnhero__media">
        <div className="mnhero__settle">
          <ThemePicture {...PICTURES} alt="Многофамилна жилищна сграда, визуализация" sizes="100vw" priority />
        </div>
      </div>
      <div className="mnhero__in">
        <p className="mnhero__addr">{ADDRESS}</p>
        <h1 className="mnhero__title" id="mn-h">
          <Line>Многофамилна</Line>{' '}
          <Line>
            жилищна <em>сграда</em>
          </Line>
        </h1>
        <div className="mnhero__facts">
          <p className="mnhero__fact">
            <span className="num">{project.total}</span>{' '}
            <span>
              апартамента в&nbsp;{MN_FACTS.blocks}&nbsp;блока
            </span>
          </p>
          <p className="mnhero__fact mnhero__fact--free">
            <RollingNumber value={free} className="num" />{' '}
            <span>
              {plural(free, 'свободен', 'свободни')} {dated ? `по данни към ${dated}` : 'в момента'}
            </span>
          </p>
        </div>
        <div className="mnhero__actions">
          <Button href="#explorer" variant="solid">
            Вижте свободните апартаменти
            <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" focusable="false">
              <path d="M9 3v12M4 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </Button>
          <Button href="#zapitvane" onClick={toInquiry}>
            Запитване
          </Button>
        </div>
      </div>
    </section>
  )
}
