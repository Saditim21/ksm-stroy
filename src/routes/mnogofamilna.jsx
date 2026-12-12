import InquirySection from '../components/inquiry/InquirySection'
import { availabilityPreload } from '../data/availability/useAvailability'
import { ExplorerProvider } from '../explorer/ExplorerContext'
import { MN_PROJECT } from '../explorer/projects/mn'
import mnDay from '../data/images/mn-day.json'
import { MN_INQUIRY } from '../pages/mnogofamilna/inquiry'
import MnBlocks from '../pages/mnogofamilna/MnBlocks'
import MnBuilding from '../pages/mnogofamilna/MnBuilding'
import MnGallery from '../pages/mnogofamilna/MnGallery'
import MnHero from '../pages/mnogofamilna/MnHero'
import MnList from '../pages/mnogofamilna/MnList'
import { pageMeta } from '../seo/meta'
import { preloadWithDocument } from '../utils/documentPreloads'
import { DISPLAY_FONT_PRELOADS } from '../utils/fontLinks'
import '../pages/mnogofamilna/mn.css'

// The Многофамилна page, /projects/mnogofamilna-sgrada (spec M3 §6; client
// feedback 2026-12): it opens on the building by day, its name, its counts
// and the two actions (MnHero.jsx); then its floors, „Изберете *етаж*“, beside
// the building (MnBlocks.jsx); all 144 apartments in a list of their own
// (MnList.jsx); the building, its photo, words and facts (MnBuilding.jsx);
// the gallery of its photos and drawings (MnGallery.jsx); and the inquiry, in
// Многофамилна's words and with its subjects, Многофамилна first and chosen
// (MN_INQUIRY). Its numbers are the dated snapshot of 01.12.2025 until its
// own sheets are live (projects/mn.js).
// The explorer's provider, Многофамилна's (MN_PROJECT), wraps every section:
// it reads a deep link to a floor, a unit or the list (?floor=Б-5,
// ?unit=А-802, ?view=list) once the page has hydrated, and renders the plan
// stage and the unit panel over the page (src/explorer/ExplorerContext.jsx).

// How the site's shell frames this page (src/shell/handle.js; ruling PF11):
// below the solid header, a page of the project, with the inquiry the
// header's „Запитване“ goes to.
export const handle = { project: 'mnogofamilna-sgrada', inquiry: true }

// The availability API, which the store reads for its live rows once they
// exist, and both display faces, which the title sets in the first
// viewport: preloaded with the document the page is first loaded as, never
// again on a client-side visit (ruling C5.4, src/utils/documentPreloads.js).
// The hero's picture, the page's first, is in the HTML, fetched first.
const PRELOADS = [availabilityPreload, ...DISPLAY_FONT_PRELOADS]

// The page's head (root.jsx <Meta/>): production's title and description
// (spec M3 §6.1). Its share image is its first picture, the building by day
// (client feedback 2026-12; mn-day's og).
export const meta = () => pageMeta({
  title: 'Многофамилна жилищна сграда - KSM Stroy',
  description: 'Многофамилна жилищна сграда в ж.к. Връбница-1, гр. София: блок А и блок Б, по 72 апартамента на 9 етажа.',
  path: '/projects/mnogofamilna-sgrada',
  image: mnDay['mn-day'].og,
})

export default function Mnogofamilna() {
  preloadWithDocument(PRELOADS)
  return (
    <ExplorerProvider project={MN_PROJECT} routeBlock={null}>
      <MnHero />
      <MnBlocks />
      <MnList />
      <MnBuilding />
      <MnGallery />
      <InquirySection page="mnogofamilna" {...MN_INQUIRY} />
    </ExplorerProvider>
  )
}
