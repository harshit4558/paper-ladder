/** The landscape on the home page. The shader in Swarm.tsx draws the same formula. */
export const EDGE = 5.4
export const hill = (x: number, z: number) =>
  1.3 + 0.045 * (x * x + z * z) + 0.35 * Math.sin(x * 1.1) * Math.cos(z * 0.9)
  - 1.5 * Math.exp(-((x - 2.2) ** 2 + (z + 1.2) ** 2) / 1.8) - 0.9 * Math.exp(-((x + 2.4) ** 2 + (z - 1.6) ** 2) / 1.5)
export function slope(x: number, z: number): [number, number] {
  const h = 1e-4
  return [(hill(x + h, z) - hill(x - h, z)) / (2 * h), (hill(x, z + h) - hill(x, z - h)) / (2 * h)]
}
/** One step of gradient descent: move downhill, further when it's steeper. */
export function descend(x: number, z: number, rate: number): [number, number] { const [gx, gz] = slope(x, z); return [x - rate * gx, z - rate * gz] }
export const isFlat = (x: number, z: number) => Math.hypot(...slope(x, z)) < 0.02
export const lowest = (() => {
  let best: [number, number] = [0, 0]
  for (let x = -EDGE; x <= EDGE; x += 0.2) for (let z = -EDGE; z <= EDGE; z += 0.2) if (hill(x, z) < hill(...best)) best = [x, z]
  for (let i = 0; i < 2000; i++) best = descend(...best, 0.02)
  return hill(...best)
})()
