/** Pictures of the paper figures on the reading pages. node tests/figures.mjs <url> <screenshot folder> */
import { chromium } from 'playwright-core'
const [url, out] = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
async function tour(name, options, stops) {
  const p = await (await b.newContext(options)).newPage(); p.on('pageerror', e => console.log(name, e.message))
  for (const [hash, part] of stops) { await p.goto(`${url}#${hash}`); await p.waitForTimeout(part ? 700 : 3200); if (part) { await p.evaluate(n => { const e = document.querySelectorAll('[data-figure]')[n]; scrollTo(0, e.getBoundingClientRect().top + scrollY - innerHeight * 0.3) }, part); await p.waitForTimeout(2700) } await p.screenshot({ path: `${out}/fig-${name}-${hash}-${part}.png` }) }
}
const wide = { viewport: { width: 1440, height: 900 } }
await Promise.all([tour('w', wide, [['learn-vectors', 0], ['learn-probability', 0], ['learn-embeddings', 0], ['learn-dot', 0], ['learn-softmax', 0], ['learn-attention', 0]]), tour('w', wide, [['learn-dot', 1], ['learn-dot', 3], ['learn-dot', 4], ['learn-dot', 5], ['learn-dot', 6], ['learn-dot', 7]]),
  tour('w', wide, [['learn-dot', 9], ['paper', 0], ['paper', 4], ['learn-softmax', 3]]), tour('p', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, [['learn-vectors', 0], ['learn-attention', 0], ['paper', 0], ['learn-dot', 2]])])
await b.close()
