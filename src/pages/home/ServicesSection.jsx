import { useRef } from 'react'
import ResponsivePicture from '../../components/ui/ResponsivePicture'
import Seam from '../../components/ui/Seam'
import homeImages from '../../data/images/home.json'
import useMotion from '../../motion/useMotion'
import useReveals from '../../motion/useReveals'

// „Нашите услуги“ as Diptych shows it (spec §6.9; extract §4.11): the
// user-approved heading „Строим, ремонтираме, завършваме.“ against the seam,
// production's lead after it (Home.jsx:72), then three columns on umber,
// each an article: an outlined numeral, a photograph in its frame, the title
// and production's sentence (Home.jsx:16–27, sentence case).
//
// The section is light (client feedback 2026-12, §5.8): the photographs stand
// by day, in full and at all times, and no word lies on one. Where a fine
// pointer hovers, from 901 px, the column pointed at widens, so its frame
// shows more of the photograph, its numeral brightens and a brass-l underline
// draws; a phone stacks the columns. All CSS (home.css). Nothing waits behind
// the pointer, so a column is no stop for the keyboard. The numerals and
// titles rise in once, when the row comes into view (home.js:211-217); the
// headings and seams reveal as everywhere (useReveals). The markup is the
// final state.

// The second and third photographs are the works' own (WorksSection.jsx): one
// picture, one set of files.
const SERVICES = [
  {
    id: 'svc-t1',
    numeral: '01',
    title: 'Жилищно строителство',
    text: <>Строителство на къщи, апартаменти и&nbsp;жилищни комплекси с&nbsp;висок стандарт.</>,
    image: homeImages['svc-residential'],
  },
  {
    id: 'svc-t2',
    numeral: '02',
    title: <>Ремонти и&nbsp;реновация</>,
    text: <>Цялостни ремонти и&nbsp;модернизация на съществуващи сгради.</>,
    image: homeImages['work-chitalishte'],
    photo: 'svc__photo--renovation',
  },
  {
    id: 'svc-t3',
    numeral: '03',
    title: 'Комерсиално строителство',
    text: <>Офисни сгради, складове и&nbsp;индустриални обекти.</>,
    image: homeImages['work-hotel-paradise'],
    photo: 'svc__photo--commercial',
  },
]

// A frame is as wide as its column less the padding, and .36 of the screen
// tall, which a landscape photograph fills by its height: up to .4 of the
// screen wide in all. On a tablet held upright the frame is beside the words.
const PHOTO_SIZES = '(max-width: 599px) calc(100vw - 40px), (max-width: 900px) 46vw, 40vw'

export default function ServicesSection() {
  const ref = useRef(null)
  useReveals(ref)

  // The numerals rise 36 % and the titles 22 px into place, column after
  // column, once the row reaches 84 % of the screen; a row already on screen
  // stays as it is. The numeral's own fade (its hover) is off while it
  // rises, so it follows the rise exactly.
  useMotion(ref, ({ gsap }) => {
    const row = ref.current?.querySelector('.svc__cols')
    if (!row || row.getBoundingClientRect().top < window.innerHeight) return
    const numerals = row.querySelectorAll('.svc__n')
    gsap.set(numerals, { transition: 'none' })
    gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 84%', once: true } })
      .from(numerals, { yPercent: 36, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12, clearProps: 'transform,opacity,transition' }, 0)
      .from(row.querySelectorAll('.svc__t'), { y: 22, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.12, clearProps: 'transform,opacity' }, 0.18)
  })

  return (
    <section ref={ref} className="sec svc" id="uslugi" aria-labelledby="svc-h">
      <div className="hinge">
        <h2 className="h2" id="svc-h" data-split="">
          Строим, ремонтираме, <em>завършваме</em>.
        </h2>
        <p className="lead" data-fade="">
          Предлагаме пълен спектър от строителни услуги за жилищни и&nbsp;комерсиални проекти.
        </p>
        <Seam draw />
      </div>
      <div className="svc__cols">
        {SERVICES.map(({ id, numeral, title, text, image, photo }, i) => (
          <article key={id} className="svc__col" aria-labelledby={id}>
            {i > 0 ? <Seam draw /> : null}
            <span className="svc__n" aria-hidden="true">
              {numeral}
            </span>
            <div className="svc__img" aria-hidden="true">
              <ResponsivePicture image={image} alt="" sizes={PHOTO_SIZES} imgClassName={photo} />
            </div>
            <div className="svc__body">
              <h3 className="svc__t" id={id}>
                {title}
              </h3>
              <p className="svc__d">{text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
