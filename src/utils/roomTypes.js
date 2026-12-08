import { plural } from './format'

// The room types' words (the concept's core.js:56-62), by the sheets' Вид,
// singular and plural: one table for every page that counts its rooms,
// Golden Residence's floor picker (FloorPicker.jsx), Многофамилна's blocks
// (MnBlocks.jsx) and Продажби's rows (BuildingRows.jsx), in Golden
// Residence's order.
export const TYPE_WORDS = {
  '2-стаен': ['двустаен', 'двустайни'],
  '3-стаен': ['тристаен', 'тристайни'],
  'Ателие': ['ателие', 'ателиета'],
}

/** A count of room type `type` in words: „56 двустайни“, „1 ателие“; a type
 * the words do not know, as the sheet writes it. */
export const typeWord = (type, count) => (TYPE_WORDS[type] ? plural(count, ...TYPE_WORDS[type]) : type)

/** An apartment's type as a table's cell or a label says it: „Двустаен“; one
 * the words do not know, as the sheet writes it. */
export const typeName = (type) => (TYPE_WORDS[type] ? typeWord(type, 1).replace(/^./, (first) => first.toUpperCase()) : type)
