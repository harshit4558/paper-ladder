import { rng } from '../engine/rng'
/** Shapes the paper swarm can take. Each gives every sheet a place (x, y, z) and a glow. About 7 wide and 6 tall, centred on zero. */
type P = [x: number, y: number, z: number, glow?: number]
type Place = (u: number, r: () => number, i: number) => P
const TAU = Math.PI * 2
/** Splits the sheets between parts by weight. */
const mix = (...parts: [weight: number, place: Place][]): Place => { const all = parts.reduce((s, p) => s + p[0], 0); return (u, r, i) => { let x = r() * all; for (const [w, p] of parts) { if (x < w) return p(x / w, r, i); x -= w } return parts[0]![1](u, r, i) } }
const line = (a: P, b: P, thick = 0.07, glow = 0): Place => (_, r) => { const t = r(), s = () => (r() + r() - 1) * thick; return [a[0] + (b[0] - a[0]) * t + s(), a[1] + (b[1] - a[1]) * t + s(), a[2] + (b[2] - a[2]) * t + s(), glow] }
const arrow = (a: P, b: P, glow: number, thick = 0.13): Place => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), u = d.map(x => x / n), side = [-u[1]!, u[0]!, 0], m = Math.hypot(side[0]!, side[1]!) || 1, s = side.map(x => x / m), k = [u[1]! * s[2]! - u[2]! * s[1]!, u[2]! * s[0]! - u[0]! * s[2]!, u[0]! * s[1]! - u[1]! * s[0]!]
  const head: Place = (_, r) => { const t = Math.sqrt(r()), w = t * 0.42, q = r() * TAU; return [0, 1, 2].map(j => b[j as 0]! - u[j]! * t * 0.95 + (s[j]! * Math.cos(q) + k[j]! * Math.sin(q)) * w).concat(glow) as P }
  return mix([3, line(a, [b[0] - u[0]! * 0.8, b[1] - u[1]! * 0.8, b[2] - u[2]! * 0.8], thick, glow)], [1.6, head])
}
const box = (x: number, y: number, z: number, w: number, h: number, d: number, glow = 0): Place => (_, r) => { // on the faces, not inside
  const f = r() * (w * h + w * d + h * d), a = r() - 0.5, b = r() - 0.5, e = r() < 0.5 ? -0.5 : 0.5
  return f < w * h ? [x + a * w, y + b * h, z + e * d, glow] : f < w * h + w * d ? [x + a * w, y + e * h, z + b * d, glow] : [x + e * w, y + a * h, z + b * d, glow]
}
const ball = (x: number, y: number, z: number, s: number, glow = 0): Place => (_, r) => { const a = r() * TAU, c = r() * 2 - 1, q = Math.cbrt(r()) * s, k = Math.sqrt(1 - c * c); return [x + Math.cos(a) * k * q, y + c * q, z + Math.sin(a) * k * q, glow] }

function text(s: string): Place {
  const rows: string[] = []
  for (const w of s.trim().split(/\s+/)) { const last = rows.at(-1); if (last && `${last} ${w}`.length <= Math.max(7, Math.sqrt(s.length) * 2.2)) rows[rows.length - 1] = `${last} ${w}`; else rows.push(w) }
  const el = document.createElement('canvas'), W = el.width = 700, H = el.height = 560, g = el.getContext('2d', { willReadFrequently: true })!, font = (n: number) => `750 ${n}px "Bricolage Grotesque Variable","Atkinson Hyperlegible Next Variable",sans-serif`
  g.font = font(100); const size = Math.min(430, (W * 94) / Math.max(1, ...rows.map(r => g.measureText(r).width)), H / rows.length / 1.05)
  g.font = font(size); g.textAlign = 'center'; g.textBaseline = 'middle'; rows.forEach((r, i) => g.fillText(r, W / 2, H / 2 + (i - (rows.length - 1) / 2) * size * 1.05))
  const px = g.getImageData(0, 0, W, H).data, on: number[] = []
  for (let i = 0; i < W * H; i++) if (px[i * 4 + 3]! > 130) on.push(i)
  if (!on.length) return ball(0, 0, 0, 2)
  return (_, r) => { const i = on[Math.floor(r() * on.length)]!; return [((i % W) + r() - W / 2) / 100, (H / 2 - Math.floor(i / W) - r()) / 100, (r() - 0.5) * 0.35, r() < 0.12 ? 0.5 : 0] }
}
const bars = (hs: number[], hot: number): Place => mix(...hs.map((h, i): [number, Place] => [0.4 + h, box((i - (hs.length - 1) / 2) * (6.6 / hs.length), -2.4 + h / 2, 0, 5 / hs.length, h, 0.9, i === hot ? 0.8 : 0)]))
const arch = (lit: number): Place => mix([3, box(-2.2, -0.9, 0, 0.7, 4, 0.7)], [3, box(2.2, -0.9, 0, 0.7, 4, 0.7)],
  [3, (_, r) => { const a = r() * Math.PI, q = 1.85 + r() * 0.7; return [Math.cos(a) * q, 1.1 + Math.sin(a) * q * 0.75, (r() - 0.5) * 0.7, 0] }],
  ...[0, 1, 2].map((i): [number, Place] => [1.3, ball((i - 1) * 1.15, i === 1 ? 1.3 : 0.9, 0, 0.42, i < lit ? 1 : 0)]), [lit >= 3 ? 4 : 0, (_, r) => [(r() - 0.5) * 3.4, -2.9 + r() * 3.2, (r() - 0.5) * 0.2, 0.5 + r() * 0.5]])

const shapes: Record<string, () => Place> = {
  vectors: () => mix([1.2, line([-3, -2.4, 0], [3.2, -2.4, 0], 0.03)], [1.2, line([-3, -2.4, 0], [-3, 2.8, 0], 0.03)], [1.2, line([-3, -2.4, 0], [-1, -1.5, 3], 0.03)], [5, arrow([-3, -2.4, 0], [2.5, 2.1, 0.9], 0.8, 0.17)], [2, arrow([-3, -2.4, 0], [2.3, -1, 1.5], 0)]),
  probability: () => mix(...Array.from({ length: 13 }, (_, i): [number, Place] => { const h = 4.9 * Math.exp(-((i - 6) ** 2) / 11); return [0.3 + h, box((i - 6) * 0.53, -2.4 + h / 2, 0, 0.42, h, 1.2, Math.abs(i - 6) < 2 ? 0.7 : 0)] })),
  embeddings: () => mix([2, ball(-2, 1.3, 0.4, 0.95, 0.8)], [2, ball(-0.7, 1.9, -0.9, 0.7, 0.45)], [2, ball(2, 0.9, -0.3, 1)], [2, ball(1.1, -1.7, 0.8, 0.9)], [1.5, ball(-1.9, -1.6, -0.5, 0.75)], [0.8, ball(0, 0, 0, 3)]),
  dot: () => mix([4, arrow([-2.8, -2, 0], [3, -1.1, 0], 0, 0.14)], [4, arrow([-2.8, -2, 0], [1.2, 2.5, 0], 0, 0.14)], [1, line([1.2, 2.5, 0], [1.75, -1.3, 0], 0.03)], [3, line([-2.8, -2, 0], [1.75, -1.3, 0], 0.22, 1)]),
  softmax: () => bars([0.5, 1.3, 5, 0.9, 0.35], 2),
  attention: () => { const w = [0.05, 0.5, 0.1, 0.27, 0.08]; return mix([1.5, ball(0, -2.4, 0, 0.55, 1)], ...w.map((v, i): [number, Place] => [0.6 + v * 9, (_, r) => { const t = r(), x = (i - 2) * 1.55, a = r() * TAU, q = Math.sqrt(r()) * (0.05 + v * 0.75) * Math.sin(t * Math.PI); return [x * t ** 0.8 + Math.cos(a) * q, -2.4 + 4.3 * t + Math.sin(a) * q * 0.4, Math.sin(t * Math.PI) * 1.2 + Math.sin(a) * q, v > 0.4 ? 0.8 : 0] }]), ...w.map((v, i): [number, Place] => [0.9, ball((i - 2) * 1.55, 2.2, 0, 0.25 + v * 0.7, v > 0.4 ? 0.8 : 0)])) },
  steps: () => mix(...Array.from({ length: 6 }, (_, i): [number, Place] => [1, box(-2.6 + i * 1.04, -2.2 + i * 0.8, 0, 1, 0.22, 1.7, i === 5 ? 0.9 : 0)])),
  cube: () => { const c = [-1.7, 1.7], e: [number, Place][] = []; for (const a of c) for (const b of c) e.push([1, line([-1.7, a, b], [1.7, a, b], 0.1)], [1, line([a, -1.7, b], [a, 1.7, b], 0.1)], [1, line([a, b, -1.7], [a, b, 1.7], 0.1)]); return mix(...e, [3, box(0, 0, 0, 1.3, 1.3, 1.3, 0.8)]) },
  book: () => (_, r) => { const s = r() < 0.5 ? -1 : 1, t = r(), v = r() * 2 - 1, row = Math.round((v + 1) * 7), ink = t > 0.14 && t < 0.86 && Math.abs((v + 1) * 7 - row) < 0.2; return [s * t * 3.1, Math.sin(t * Math.PI * 0.9) * 0.75 - 0.6 + v * 1.5, v * -1.6 + 0.2, ink ? 0.75 : 0] },
  page: () => (_, r) => { const x = r() * 2 - 1, y = r() * 2 - 1, top = y > 0.62 && y < 0.78 && x > -0.75 && x < 0.5, ink = y < 0.4 && y > -0.85 && Math.abs(x) < 0.78 && (y * 5 + 40) % 1 < 0.42; return [x * 2.1, y * 2.8, Math.sin(x * 1.4 + y) * 0.22, top ? 1 : ink ? 0.75 : 0] },
  knot: () => (_, r) => { const a = r() * TAU, q = 1.95 + 0.85 * Math.cos(3 * a), b = r() * TAU, s = 0.34; return [q * Math.cos(2 * a) + Math.cos(b) * s, q * Math.sin(2 * a) + Math.sin(b) * s, Math.sin(3 * a) * 1.1 + Math.cos(b) * s, (Math.sin(a) + 1) * 0.3] },
  tick: () => mix([1, line([-2.5, -0.2, 0], [-0.8, -2, 0], 0.4, 0.8)], [2.1, line([-0.8, -2, 0], [2.7, 2.2, 0], 0.4, 0.8)]),
  door: () => mix([4, arch(0)], [1.4, (_, r) => [(r() - 0.5) * 0.5, -1.6 + r() * 1.1, 0, 1]], [1.4, ball(0, -0.2, 0, 0.5, 1)]),
}
/** key: a shape's name, "gate:2" for a gate with two lights on, or "text:…" to spell something. */
export function figure(key: string, count: number): Float32Array {
  const r = rng([...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)), out = new Float32Array(count * 4)
  const place = key.startsWith('text:') ? text(key.slice(5)) : key.startsWith('gate:') ? arch(Number(key.slice(5))) : (shapes[key] ?? shapes.knot!)()
  for (let i = 0; i < count; i++) { const p = place(i / count, r, i); out.set([p[0], p[1], p[2], p[3] ?? 0], i * 4) }
  return out
}
export const hasShape = (id: string) => id in shapes
