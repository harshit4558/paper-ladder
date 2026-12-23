/** Films the site's own 3D scenes for the README, one frame at a time.
 *  npx vite --port 4320, then: node scripts/film.mjs http://localhost:4320/ <empty folder> hero|vectors|probability|embeddings|dot|softmax|attention
 *  Then: python3 scripts/film.py <that folder> docs/media/<name>.webp */
import { chromium } from 'playwright-core'
const [url, out, name] = process.argv.slice(2), hero = name === 'hero', FPS = 15
const size = hero ? { width: 1200, height: 520 } : { width: 900, height: 600 }, seconds = hero ? 16.4 : 4, extra = 6 // spare frames to blend the end into the start
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] }), page = await browser.newPage({ viewport: size, deviceScaleFactor: hero ? 1.5 : 1 })
page.on('pageerror', e => { console.error(e.message); process.exit(1) })
/** Changes the served copy only, so the camera frames a banner and the turn can loop. */
const change = (file, pairs) => page.route(`**/src/ui/${file}*`, async r => {
  const res = await r.fetch(); let body = await res.text()
  for (const [a, b] of pairs) { if (!body.includes(a)) throw new Error(`${file} no longer contains: ${a}`); body = body.replace(a, b) }
  await r.fulfill({ response: res, body })
})
await change('World.tsx', [['19.5,', hero ? '12.5,' : '10.4,'], ['.315', hero ? '.21' : '0']])
await change('Swarm.tsx', [['Math.sin(view.turn) * .55', '(window.turn ?? 0)'], ['Math.sin(u.uTime.value * .35) * .18', '0'], ['uClear.value = size.width > 860 ? 1 : 0', `uClear.value = ${hero ? 1 : 0}`]])
await page.clock.install({ time: 0 }); await page.goto(hero ? url : `${url}#learn-${name}`); await page.waitForTimeout(3500); await page.clock.pauseAt(20000)
await page.addStyleTag({ content: `.top,main{visibility:hidden!important} html{overflow:hidden}
  #cap{position:fixed;z-index:9;left:64px;top:0;height:100%;width:440px;display:flex;flex-direction:column;justify-content:center;gap:16px;color:#fbf4e6}
  #cap b{font:700 54px/1.04 "Bricolage Grotesque Variable";letter-spacing:-.025em;text-wrap:balance} #cap span{font:400 23px/1.4 "Atkinson Hyperlegible Next Variable"}` })
const scenes = [
  [0, 'Read the paper you can’t read yet.', 'Find out what you’re missing, learn only that, then read it.'], [2.9, 'Add a research paper.', 'Paste an arXiv link or drop a PDF.'], [5.1, 'Out of the storm, a ladder.', 'Each concept rests on the ones below it.'],
  [7.9, 'See attention happen.', 'Choose a word and see which others it’s looking at.'], [10.2, 'Learning is rolling downhill.', 'Drop a ball and see where it ends up.'], [12.5, 'Then you read it.', 'Every step leads to the real paper.'], [14.6, 'Read the paper you can’t read yet.', 'Find out what you’re missing, learn only that, then read it.']]
await page.evaluate(async ({ hero, name }) => {
  const s = window.store = await import('/src/store.ts'); window.turn = 0
  if (hero) { document.body.insertAdjacentHTML('beforeend', '<div id="cap"><b></b><span></span></div>'); s.figure('text:Paper Ladder', 3) } else s.figure(name, ['vectors', 'probability', 'embeddings', 'dot', 'softmax', 'attention'].indexOf(name))
}, { hero, name })
await page.clock.runFor(5000)
const total = Math.round(seconds * FPS)
for (let f = 0; f < total + extra; f++) {
  await page.evaluate(({ t, u, hero, scenes }) => {
    const s = window.store; window.turn = Math.sin(u * Math.PI * 2) * (hero ? 0.22 : 0.62)
    if (!hero) return
    const i = scenes.findLastIndex(x => x[0] <= t), [at, title, line] = scenes[i], cap = document.getElementById('cap'), after = scenes[i + 1]?.[0] ?? 99, ease = x => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3
    if (cap.firstChild.textContent !== title) { cap.firstChild.textContent = title; cap.lastChild.textContent = line }
    cap.style.color = i === 5 ? '#14262a' : '#fbf4e6'
    const shown = i === 0 ? 1 : ease((t - at) / 0.5), gone = i < 6 ? ease((t - after + 0.25) / 0.25) : 0
    cap.style.opacity = shown * (1 - gone); cap.style.transform = `translateY(${(1 - shown) * 26 - gone * 14}px)`
    if (window.scene !== i) { window.scene = i; if (i === 1) s.send('burst'); if (i === 6) s.figure('text:Paper Ladder', 3); if (i === 4) { s.look(7, 3) } }
    if (i >= 1 && i <= 5) s.look(3 + Math.max(0, Math.min(1, (t - 5.1) / 3)) * 4, i - 1)
    for (const d of [10.9, 11.2, 11.5]) if (t >= d && t < d + 1 / 15) s.send('drop')
  }, { t: f / FPS, u: f / total, hero, scenes })
  await page.clock.runFor(1000 / FPS)
  await page.screenshot({ path: `${out}/${String(f).padStart(4, '0')}.png` })
}
await browser.close()
