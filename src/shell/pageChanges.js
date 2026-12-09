import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigation } from 'react-router'
import { normalizePathname } from '../utils/pathname'

// The page changes begun since the app started. A change begins as the
// router sets out for another page: while it loads that page or, with
// nothing to load, as it shows it. A hash or a query is the same page.
//
// What must not run across a page change reads the count before it waits
// and again after: the theme switch's circle, a view transition begun after
// a change's doors would cut them short (ThemeSwitch.jsx).
let begun = 0

export const pageChangesBegun = () => begun

// Counts them, from inside the router: App renders it (root.jsx).
export function PageChanges() {
  const navigation = useNavigation()
  const shown = normalizePathname(useLocation().pathname)
  const bound = navigation.location ? normalizePathname(navigation.location.pathname) : shown
  const counted = useRef(bound)
  useLayoutEffect(() => {
    if (bound === counted.current) return
    counted.current = bound
    begun += 1
  }, [bound])
  return null
}
