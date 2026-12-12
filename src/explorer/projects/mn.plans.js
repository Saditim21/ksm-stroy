// What Многофамилна's plans add once its dialogs open (plans.js; the shape is
// useExplorer.js's), each a named export, so the module is what
// MN_PROJECT.loadPlans() hands over, beside its plans' data (mn.js): the
// drawing under each block's typical floor, block А's the architect's
// (mn-plan-drawing) and block Б's the line art (mn-plan-line, at twice the
// plan's grid; ruling PF4), block А's walls turned left to right
// (src/assets/mnogofamilna/mn-plan-line-b.webp), both under the plans' own
// class (plan--mn), and
// the plans production has of single apartments, which the unit panel opens
// on (M3 §2, §6.4; client feedback §5.6.4). A chunk of its own, loaded with
// the surfaces, so none of it is in a route's first-load JS, nor on Golden
// Residence's pages (ruling PF3). Its stylesheet comes with it, the dialogs'
// own look (M4 Task 8).
import mnImages from '../../data/images/mnogofamilna.json'
import mnPlans from '../../data/images/mn-plans.json'
import { drawingOf } from '../planGeometry'
import './mn.plans.css'

export const drawings = { 'А': mnImages['mn-plan-drawing'], 'Б': mnPlans['mn-plan-line'] }

export const className = 'plan--mn'

// Every real apartment production's src/constants/apartmentImages.js (on
// main) maps to a plan of its own, by the file it uses (ruling PF14): А-858 and А-864 do not exist, and
// Б-202 and Б-206 have Б-102's and Б-106's plans. Each drawing's corner label
// names the apartment it is offered on (А2 on А-102, Б23 on Б-307), but for
// А-802: production's apartment-a58-floor8 is block Б's drawing, labelled
// „Б58“, the mirror of А-102's, so А-802 has none until KSM sends block А's
// (ruling FW3; QUESTIONS.md item 11). After each file, its digitPx: the pixel
// rows a digit of a room's area fills completely in the 1000 px WebP, counted
// as on Golden Residence's sheets.
const OWN = {
  'А-102': ['a102', 15],
  'А-106': ['a106', 12],
  'А-808': ['a808', 17],
  'Б-102': ['b102', 15],
  'Б-202': ['b102', 15],
  'Б-106': ['b106', 12],
  'Б-206': ['b106', 12],
  'Б-107': ['b107', 12],
  'Б-207': ['b207', 12],
  'Б-307': ['b307', 12],
  'Б-407': ['b407', 12],
  'Б-607': ['b607', 12],
  'Б-702': ['b702', 14],
  'Б-707': ['b707', 11],
  'Б-801': ['b801', 18],
  'Б-803': ['b803', 14],
  'Б-807': ['b807', 11],
}

// Each on its file's own pixels.
function ownPlan(image, digitPx) {
  const imageWidth = image.widths.at(-1)
  return { drawing: drawingOf(image), imageWidth, imageHeight: Math.round((imageWidth * image.h) / image.w), pxPerUnit: 1, digitPx, areas: true, shapes: [] }
}

export const own = Object.fromEntries(Object.entries(OWN).map(([label, [file, digitPx]]) => [label, ownPlan(mnPlans[`mn-apt-${file}`], digitPx)]))
