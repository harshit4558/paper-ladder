import { rungs } from '../data/rungs'
export const LAST = rungs.length - 1
export const RISE = 1.75, TURN = 0.7, RADIUS = 2.6
/** Height of each scene. You only ever travel upwards. */
export const AT = [-13, 0, 42, 56, 72] as const
/** Where figures form on the reading pages. */
export const FIGURE = 90
export const PAGE = [3.6, 4.8] as const
