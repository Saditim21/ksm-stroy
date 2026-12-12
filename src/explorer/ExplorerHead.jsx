import StatusLegend from '../components/ui/StatusLegend'

// The head of „Изберете *етаж*“ (client feedback 2026-12, §5.3): the heading,
// the help line beside it and the key to the statuses. Golden Residence's
// pages have it in their explorer (ExplorerSection.jsx), Многофамилна's page
// over its floors (MnBlocks.jsx), so the words are the same on both.
//
// Where the section has two views, it follows them (Task B5): the list's
// (`list`) reads „Изберете *апартамент*“, with a line of its own. Each view's
// heading is an element of its own, so a switch never changes one the reveal
// has split into lines: the new one stands as it is.

/** The section's heading has the id `ex-h`, which names the section. */
export default function ExplorerHead({ list = false, headingLevel = 2 }) {
  const Heading = `h${headingLevel}`
  return (
    <div className="explorer__head">
      {list ? (
        <Heading key="list" className="h2" id="ex-h" data-split="">
          Изберете <em>апартамент</em>
        </Heading>
      ) : (
        <Heading key="visual" className="h2" id="ex-h" data-split="">
          Изберете <em>етаж</em>
        </Heading>
      )}
      <div data-fade="">
        {list ? (
          <p className="lead">Филтрирайте по блок, етаж, вид и&nbsp;площ. Изберете ред, за да отворите апартамента.</p>
        ) : (
          <p className="lead">
            Изберете блок, после етаж: ще видите плана на етажа с&nbsp;всеки апартамент и&nbsp;площите на стаите.
            Наличността е&nbsp;от таблиците на КСМ&nbsp;Строй.
          </p>
        )}
        <StatusLegend />
      </div>
    </div>
  )
}
