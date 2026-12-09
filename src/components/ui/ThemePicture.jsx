import ResponsivePicture from './ResponsivePicture'

// Two pictures in one place, the light theme's and the dark theme's (client
// feedback 2026-12): a building on a light sky and the same building at
// night. The page's theme shows one of them, in CSS alone (src/index.css:
// .only-light, .only-dark), so the prerendered HTML serves both, nothing
// here reads the theme, and the hidden one, display: none, is never met by
// assistive technology.
//
// `light` and `dark` are each { image, art?, sizes?, imgClassName? }, as
// ResponsivePicture takes them; `alt` and `sizes` are shared, a theme's own
// `sizes` before the shared one. The light picture takes `priority`, `eager`
// and `fetchPriority`, for a page's first viewport. The dark one is lazy: a
// hidden lazy picture never loads by itself, so a light visitor never
// downloads it. The theme switch loads it before it changes the theme
// (src/utils/themePictures.js), and the dark theme's own visitor gets it as
// any lazy picture on show.
const own = ({ image, art, sizes, imgClassName }, shared) => ({ image, art, sizes: sizes ?? shared, imgClassName })

export default function ThemePicture({ light, dark, alt, sizes, priority = false, eager = false, fetchPriority }) {
  return (
    <>
      <ResponsivePicture className="only-light" alt={alt} priority={priority} eager={eager} fetchPriority={fetchPriority} {...own(light, sizes)} />
      <ResponsivePicture className="only-dark" alt={alt} {...own(dark, sizes)} />
    </>
  )
}
