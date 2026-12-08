// A double click opens one thing. Many visitors double-click everything, and
// the second click lands on whatever the first has put under the pointer: in
// the floor view it opened an apartment nobody chose, and behind a dialog the
// first one closed it followed the header's logo. So the later clicks of a
// quick series (event.detail, the browser's count) do nothing where the first
// one was not: in another dialog, on the page outside it, or on another page
// (pathname). Nor do their presses, which would move the focus and select a
// word. Quick clicks inside one dialog, „+“ or the next apartment, all count,
// as long as the dialog keeps its element.
//
// A key's click, and a script's, has the count 0 and always counts. The
// listeners are window's, capturing, so they come before the page's own.
// Returns the remover.
const DIALOG = '[role="dialog"], dialog'

export function guardDoubleClicks() {
  let dialog = null
  let page = window.location.pathname
  const guard = (event) => {
    const here = event.target.closest?.(DIALOG) ?? null
    const { pathname } = window.location
    if (event.detail === 1) {
      dialog = here
      page = pathname
    } else if (event.detail > 1 && (here !== dialog || pathname !== page)) {
      event.preventDefault()
      event.stopPropagation()
    }
  }
  window.addEventListener('mousedown', guard, true)
  window.addEventListener('click', guard, true)
  return () => {
    window.removeEventListener('mousedown', guard, true)
    window.removeEventListener('click', guard, true)
  }
}
