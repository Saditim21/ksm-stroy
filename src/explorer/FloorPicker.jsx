import { useCallback, useState } from 'react'
import FloorPickerView from './FloorPickerView'
import { loadSurfaces } from './loadSurfaces'
import { findUnit } from './model'
import useExplorer from './useExplorer'

// The explorer's floor picker (client feedback 2026-12, §5.3), inside an
// ExplorerProvider: the picker itself (FloorPickerView.jsx) with the
// explorer's project and model, whose floors open in place (openFloor), and
// the date of its numbers where they are not live.
//
// - It follows the dialogs: while a floor is open, or an apartment with no
//   floor under it, the picker turns to its block, so its row is there to
//   take the focus as the dialog closes (ExplorerDialogs.jsx). An apartment
//   opened from the list in the picker's own place (?view=list) leaves it as
//   it is; one from a list of its own section (MnList.jsx) turns it.
// - On a block's page (`routeBlock`, its letter) the other block is a link to
//   its own page (FloorPickerView.jsx). `initialBlock` is where any other
//   page starts.
// - `facadeProject` is the project the building is drawn from where that is
//   not the page's: one that shows a single block (MnBlockPage.jsx).
// - The dialogs' chunk loads as the picker nears the screen, or as a pointer
//   or the focus first comes into it. A load that fails is asked for again,
//   and said, as a floor opens (ExplorerContext.jsx). `warmNear` false leaves
//   out the first, for a picker the page's first screen shows.

export default function FloorPicker({ initialBlock = 'А', routeBlock = null, facadeProject = null, warmNear = true }) {
  const { project, model, dated, stage, unitId, view, openFloor } = useExplorer()
  const [block, showBlock] = useState(routeBlock ?? initialBlock)
  const opened = (stage ?? (view === 'visual' ? findUnit(model, unitId) : null))?.block ?? null
  const [followed, setFollowed] = useState(null)
  if (opened !== followed) {
    setFollowed(opened)
    if (opened) showBlock(opened)
  }

  const warm = useCallback(() => {
    loadSurfaces(project).catch(() => {})
  }, [project])

  return (
    <FloorPickerView
      project={project}
      model={model}
      block={block}
      onBlock={showBlock}
      routeBlock={routeBlock}
      facadeProject={facadeProject}
      dated={dated}
      onOpenFloor={openFloor}
      onWarm={warm}
      warmNear={warmNear}
    />
  )
}
