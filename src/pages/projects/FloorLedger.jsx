import { useRef, useState } from 'react'
import Seam from '../../components/ui/Seam'
import { statusWord } from '../../components/ui/status'
import { PROJECT_BLOCKS } from '../../config/blocks'
import FloorList from '../../explorer/FloorList.jsx?projects'
import useReveals from '../../motion/useReveals'

// FloorList comes in under a query of its own (FloorList.jsx?projects), as
// Ways does (src/routes/projects.jsx): the build gives this page its own copy
// rather than a chunk of its own shared with Golden Residence's pages, which
// added 355 B to their first loads (check:dist, B3's review). Its stylesheet
// and its helpers stay shared, the floor's address (src/explorer/floorParam.js)
// in a chunk of its own, which the explorer's chunk held before.

// „Етаж по етаж“, #etazhi (client feedback 2026-12, items 9–12): one building
// at a time (two toggles, Golden Residence first, each with its free count),
// its floors as the explorer lists them (src/explorer/FloorList.jsx): a row a
// floor from the top floor down, numbered as its building's page numbers it
// (Многофамилна's 10, its attic, down to 2), its apartments, a bar and its
// statuses in words. A row is a link to the floor on its block's page
// (/projects/golden-residence/block-a?floor=5), whose address opens the
// floor view there, so a row works before the script, and in a new tab; a
// unit there opens the apartment. A pointer or the focus on the floors starts
// loading that view (the building's warm(), buildings.js). From 1250 px the building's two blocks
// stand side by side either side of the seam, each under its name and its
// free count; narrower, the blocks are tabs in the floor picker's look, and
// one block's list shows (projects.css). Before the numbers are in, every
// count says „—“, never a zero.

// „69 свободни“, „1 свободен“, „няма свободни“, and „— свободни“ before the
// numbers, as the floor picker's tabs say them (FloorPicker.jsx).
const freeWords = (free) => (free === 0 ? 'няма свободни' : `${free ?? '—'} ${statusWord('available', free)}`)

// A block's name and its free count: its heading's words and its tab's.
function BlockName({ letter, free }) {
  return (
    <>
      Блок&nbsp;{letter}{' '}
      <span className={free ? 'ff__free' : undefined}>{freeWords(free)}</span>
    </>
  )
}

export default function FloorLedger({ buildings }) {
  const ref = useRef(null)
  useReveals(ref)
  const [shown, setShown] = useState(buildings[0].building.key)
  const { building, model } = buildings.find((each) => each.building.key === shown)
  const { project } = building
  const blocks = PROJECT_BLOCKS[project.id]
  // The block a screen narrower than 1250 px shows: the building's first,
  // again with each building chosen.
  const [block, chooseBlock] = useState(blocks[0].letter)
  const freeOf = (letter) => model?.blocks[letter]?.counts.available ?? null

  return (
    <section ref={ref} className="ff" id="etazhi" aria-labelledby="ff-h">
      <div className="ff__head hinge">
        <h2 className="h2" id="ff-h" data-split="">
          Етаж по <em>етаж</em>
        </h2>
        <div>
          <p className="lead" data-fade="">
            Изберете сграда, блок и&nbsp;етаж. Ще видите плана на етажа с&nbsp;всеки апартамент.
          </p>
          <div className="ff__tabs" role="group" aria-label="Сграда">
            {buildings.map(({ building: each, model: its }) => (
              <button
                key={each.key}
                type="button"
                aria-pressed={each.key === shown}
                onClick={() => {
                  setShown(each.key)
                  chooseBlock(PROJECT_BLOCKS[each.project.id][0].letter)
                }}
              >
                {/* One line of words, which breaks after the „·“, never
                    before it. */}
                <span>
                  {each.name}&nbsp;<span aria-hidden="true">·</span>{' '}
                  <span className="ff__n">{freeWords(its ? its.totals.available : null)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        <Seam draw />
      </div>
      <div className="ff__stage" data-building={shown} onPointerEnter={building.warm} onPointerDown={building.warm} onFocus={building.warm}>
        <div className="ff__btabs" role="group" aria-label="Блок">
          {blocks.map(({ letter }) => (
            <button key={letter} type="button" className="ff__btab" aria-pressed={letter === block} onClick={() => chooseBlock(letter)}>
              <BlockName letter={letter} free={freeOf(letter)} />
            </button>
          ))}
        </div>
        <Seam className="ff__seam" />
        {blocks.map(({ letter }) => (
          <div key={letter} className="ff__blk" data-blk={letter} data-shown={letter === block}>
            <h3 className="ff__bt">
              <BlockName letter={letter} free={freeOf(letter)} />
            </h3>
            <FloorList project={project} model={model} block={letter} />
          </div>
        ))}
      </div>
    </section>
  )
}
