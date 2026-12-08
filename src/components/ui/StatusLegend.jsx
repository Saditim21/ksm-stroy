import { Fragment } from 'react'
import { STATUS_LABEL } from '../../utils/propertyStatus'
import { STATUS_ORDER, statusKeyOf } from './status'
import StatusSwatch from './StatusSwatch'

// The key to the status looks (spec §7.9): labels only, each with its
// swatch, by default the four statuses the sheets use in their order
// (available, reserved, sold, blocked); `statuses` picks others. The
// explorer's head carries it (ExplorerSection.jsx), and the floor view, over
// its counts (PlanStage.jsx). A space between the entries keeps the words
// apart for anything that reads the text, such as a search engine or a copy
// and paste.
export default function StatusLegend({ statuses = STATUS_ORDER, className = '' }) {
  return (
    <ul aria-label="Легенда" className={`legend ${className}`.trim()}>
      {statuses.map((status, i) => (
        <Fragment key={status}>
          {i > 0 ? ' ' : null}
          <li>
            <span className="st">
              <StatusSwatch status={status} />
              {STATUS_LABEL[statusKeyOf(status)]}
            </span>
          </li>
        </Fragment>
      ))}
    </ul>
  )
}
