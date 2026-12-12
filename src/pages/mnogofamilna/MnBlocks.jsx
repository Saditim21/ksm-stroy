import { useRef } from 'react'
import Button from '../../components/ui/Button'
import ExplorerHead from '../../explorer/ExplorerHead'
import FloorPicker from '../../explorer/FloorPicker'
import StaleNotice from '../../explorer/StaleNotice'
import useExplorer from '../../explorer/useExplorer'
import useReveals from '../../motion/useReveals'

// Многофамилна's floors, #explorer (client feedback 2026-12, §5.3): the
// explorer's section as Golden Residence's page has it (ExplorerSection.jsx),
// „Изберете *етаж*“, its line of help and the key to the statuses, then the
// floor picker: the two blocks, the chosen one's floors, 10 down to 2, beside
// the building by day. A floor opens in place.
//
// It has no switch between two views: the list is a section of its own here,
// right under this one (MnList.jsx), and „Всички апартаменти“ goes to it,
// whose glide focuses it, so it loads at once.
//
// The numbers are the dated snapshot until the sheets are live (spec M3
// §5.1), so they are in the prerendered HTML, never `—`, never a zero, and
// the picker says the date they are from. The stale-data notice is for live
// rows alone (StaleNotice.jsx).
//
// The heading rises line by line and the copy fades in as the section comes
// into view (useReveals); the markup is the final state.
export default function MnBlocks() {
  const ref = useRef(null)
  useReveals(ref)
  const { project } = useExplorer()

  return (
    <section ref={ref} className="explorer mnb" id="explorer" aria-labelledby="ex-h">
      <ExplorerHead />
      <StaleNotice project={project} />
      <FloorPicker />
      <p className="mnb__all">
        <Button href="#spisak" variant="link" arrow>
          Всички апартаменти
        </Button>
      </p>
    </section>
  )
}
