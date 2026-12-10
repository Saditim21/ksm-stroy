import { useCallback, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import Button from '../../components/ui/Button'
import Seam from '../../components/ui/Seam'
import { GR_FACTS } from '../../config/facts'
import { useAvailability } from '../../data/availability/useAvailability'
import FloorPickerView from '../../explorer/FloorPickerView'
import { loadSurfaces } from '../../explorer/loadSurfaces'
import { buildModel } from '../../explorer/model'
import { GR_PROJECT } from '../../explorer/projects/gr'
import StaleNotice from '../../explorer/StaleNotice'
import useReveals from '../../motion/useReveals'

// Golden Residence floor by floor, Home's teaser, #etazhi (spec §6.11, §8.1
// #5; client feedback 2026-12, B4): the hinge, the stale-data notice when
// spec §9 calls for it (the teaser speaks for Home), then the floor picker as
// Golden Residence's page has it (FloorPickerView.jsx: the block tabs with
// their free counts, the room types, the building with its floor numbers and
// the floor rows, their counts in words), and under it one link, to the list
// of every apartment on Golden Residence's page. The picker, the model and
// the notice are Golden Residence's (GR_PROJECT), with no explorer around
// them: the teaser holds the block on show.
//
// A floor opens on the Golden Residence page by its floor alone
// (/projects/golden-residence?floor=А-5, ruling F11): the page jumps to its
// explorer and opens the floor's view (spec §7.10). The view's chunk
// (surfaces.js) and Golden Residence's plans start loading with the click,
// beside the page's own, so the view need not wait for them after the doors;
// Home loads neither before it. A click with a modifier is the browser's: it
// follows the row's link, to the floor on its block's page (FloorList.jsx).
// The headings and the seam reveal as everywhere (useReveals); the markup is
// the final state.

const GR = '/projects/golden-residence'

export default function TeaserSection() {
  const ref = useRef(null)
  useReveals(ref)
  const { data } = useAvailability()
  const model = useMemo(() => buildModel(data, GR_PROJECT), [data])
  const [block, chooseBlock] = useState('А')
  const navigate = useNavigate()
  const openFloor = useCallback((block, floor) => {
    // The page's provider loads them again, and says so, if this load fails.
    loadSurfaces(GR_PROJECT).catch(() => {})
    navigate(`${GR}?floor=${block}-${floor}`)
  }, [navigate])

  return (
    <section ref={ref} className="sec teaser" id="etazhi" aria-labelledby="teaser-h">
      <div className="hinge">
        <h2 className="h2" id="teaser-h" data-split="">
          Golden Residence, <em>етаж</em> по етаж
        </h2>
        <p className="lead" data-fade="">
          Изберете блок и&nbsp;етаж. Ще видите плана на етажа с&nbsp;всеки апартамент.
        </p>
        <Seam draw />
      </div>
      <StaleNotice project={GR_PROJECT} className="teaser__notice" />
      <FloorPickerView project={GR_PROJECT} model={model} block={block} onBlock={chooseBlock} onOpenFloor={openFloor} />
      <p className="teaser__all">
        <Button to={`${GR}?view=list#explorer`} variant="link" arrow>
          Всички {GR_FACTS.apartments} апартамента в&nbsp;списък
        </Button>
      </p>
    </section>
  )
}
