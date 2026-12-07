// Every route the build prerenders, each rebuilt for v2 (M2: `/`, the Golden
// Residence page and its block pages; M3: Многофамилна's page and block
// pages; M4: Контакти, Продажби, Обекти, За нас, `/eu-proekt` and the 404).
// The list and the build must agree: a page the build adds fails until it is
// listed here, and a listed page the build no longer prerenders fails too
// (spec M3/M4 §9).
export const MUST_BE_V2 = [
  '/',
  '/about',
  '/projects',
  '/projects/golden-residence',
  '/projects/golden-residence/block-a',
  '/projects/golden-residence/block-b',
  '/projects/mnogofamilna-sgrada',
  '/projects/mnogofamilna-sgrada/block-a',
  '/projects/mnogofamilna-sgrada/block-b',
  '/contact',
  '/blog',
  '/eu-proekt',
  '/404',
]
