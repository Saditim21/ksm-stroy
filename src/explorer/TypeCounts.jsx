import { typeWord } from '../utils/roomTypes'

/** A count of each room type in words (typeWord, src/utils/roomTypes.js),
 * the types in the order of their names: „36 двустайни · 36 тристайни“.
 * `types` is { [Вид]: count }. */
export default function TypeCounts({ types }) {
  return Object.entries(types)
    .sort(([a], [b]) => a.localeCompare(b, 'bg'))
    .map(([type, count], i) => (
      <span key={type}>
        {i > 0 ? ' · ' : null}
        <b>{count}</b> {typeWord(type, count)}
      </span>
    ))
}
