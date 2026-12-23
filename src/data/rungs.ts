import { ladder } from './concepts'
/** The order sheets sit in, from the ground up. */
export const rungs = [...ladder.order()].sort((a, b) => ladder.height(a) - ladder.height(b))
export const rungOf = (id: string) => rungs.indexOf(id)
