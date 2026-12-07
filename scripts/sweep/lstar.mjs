// sRGB to CIE L* (D65), for the lightness sweep (lightness.mjs).

const linear = (channel) => {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** The CIE L* (0 to 100) of an sRGB colour, each channel 0 to 255. */
export function lstarOf(r, g, b) {
  const y = 0.2126729 * linear(r) + 0.7151522 * linear(g) + 0.072175 * linear(b)
  return y <= 216 / 24389 ? (24389 / 27) * y : 116 * Math.cbrt(y) - 16
}

/** The mean L* of the pixels of an RGBA byte array (alpha is ignored). */
export function meanLstar(rgba) {
  const pixels = rgba.length / 4
  if (!pixels) return 0
  let sum = 0
  for (let i = 0; i < rgba.length; i += 4) sum += lstarOf(rgba[i], rgba[i + 1], rgba[i + 2])
  return sum / pixels
}
