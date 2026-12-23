// Walks through the real site in Chrome. Usage: node tests/browser.mjs <url> <screenshot folder>
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
const [url, out] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const problems = []
async function open(name, opts) {
  const ctx = await browser.newContext(opts), page = await ctx.newPage()
  page.on('console', m => { if (m.type() === 'error') problems.push(`${name}: ${m.text().slice(0, 300)}`) })
  page.on('pageerror', e => problems.push(`${name}: ${e.message}`))
  await page.goto(url); await page.waitForTimeout(2500)
  const shot = n => page.screenshot({ path: `${out}/${name}-${n}.png` })
  const wide = async where => { const x = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 0) problems.push(`${name}: ${where} is ${x}px too wide`) }
  return { ctx, page, shot, wide }
}
async function journey(name, opts) {
  const { ctx, page, shot, wide } = await open(name, opts)
  const chapter = async (n, part = 0.5) => { await page.evaluate(([n, part]) => { const c = document.querySelectorAll('.chapter')[n]; scrollTo(0, c.offsetTop + (c.offsetHeight - innerHeight) * part) }, [n, part]); await page.waitForTimeout(2600) }
  await shot('home0')
  const { width, height } = page.viewportSize(), phone = name === 'phone', poke = (x, y) => (phone ? page.touchscreen.tap(x * width, y * height) : page.mouse.click(x * width, y * height))
  await poke(phone ? 0.5 : 0.7, phone ? 0.3 : 0.5); await page.waitForTimeout(350); await shot('home0-burst')
  await page.evaluate(() => scrollTo(0, innerHeight * 0.85)); await page.waitForTimeout(1500); await shot('home01')
  await chapter(1, 0.5); await shot('home1')
  if (!phone) { await page.mouse.move(width * 0.7, height * 0.5); await page.waitForTimeout(900); await shot('home1-touch'); if (!/rests on/.test(await page.locator('.climbing .hint').innerText())) problems.push('touching a sheet did nothing') }
  await chapter(2); await shot('home2'); await page.getByRole('button', { name: 'slept' }).click(); await page.waitForTimeout(1300); await shot('home2-slept')
  await chapter(3); for (let i = 0; i < 3; i++) { await page.getByRole('button', { name: 'Drop a ball' }).click(); await page.waitForTimeout(300) }
  await poke(phone ? 0.45 : 0.62, phone ? 0.3 : 0.45); await page.waitForTimeout(4500); await shot('home3')
  if (!/error of/.test(await page.locator('.chapter').nth(3).locator('.hint').innerText())) problems.push(`${name}: the ball never landed`)
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight - innerHeight * 1.45)); await page.waitForTimeout(1800); await shot('home34')
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(3000); await shot('home4')
  await wide('home')
  await page.goto(`${url}#start`); await page.waitForTimeout(1500); await shot('quiz')
  let asked = 0
  while (await page.locator('fieldset').count()) { // answers "I don't know" after two guesses
    await page.locator('.option').nth(asked < 2 ? 0 : 4).click(); await page.getByRole('button', { name: 'Next' }).click(); if (++asked > 12) throw new Error('quiz never ended')
  }
  await page.waitForTimeout(1200); await shot('quiz-end'); console.log(name, 'questions', asked)
  await page.getByRole('button', { name: /ladder|guide/ }).click(); await page.waitForTimeout(1600); await shot('ladder'); await wide('ladder')
  await page.goto(`${url}#ladder-attention`); await page.waitForTimeout(1800); await shot('ladder-attention')
  for (const id of ['vectors', 'probability', 'embeddings', 'dot', 'softmax', 'attention']) {
    await page.goto(`${url}#learn-${id}`); await page.waitForTimeout(400); await wide(id); if (id === 'dot') await shot('lesson')
    await page.locator('.widget').scrollIntoViewIfNeeded(); await page.waitForTimeout(200); await shot(`widget-${id}`)
    if (await page.locator('.katex-error').count()) problems.push(`${name}: broken maths in ${id}`)
  }
  // Pass the attention gate by reading the working after one deliberate miss.
  const box = page.getByLabel('Your answer')
  await box.fill('hello'); await page.getByRole('button', { name: 'Check answer' }).click()
  if (!(await page.getByRole('alert').count())) problems.push(`${name}: nonsense answer was not explained`)
  await box.fill('99999'); await page.getByRole('button', { name: 'Check answer' }).click(); await page.locator('.gate').scrollIntoViewIfNeeded(); await shot('gate-miss')
  if (!(await page.locator('.result.wrong').count())) problems.push(`${name}: wrong answer accepted`)
  await page.goto(`${url}#paper`); await page.waitForTimeout(400); await shot('paper'); await wide('paper')
  await page.reload(); await page.goto(`${url}#ladder`); await page.waitForTimeout(800)
  if (await page.getByRole('link', { name: 'Find my gaps' }).count()) problems.push(`${name}: progress was lost after a reload`)
  await page.getByRole('button', { name: 'Start over' }).click(); await page.getByRole('button', { name: /Clear it/ }).click(); await page.waitForTimeout(500)
  if (!(await page.locator('fieldset').count())) problems.push(`${name}: start over did not reopen the quiz`)
  await ctx.close()
}
async function fps() { // alone, so other tabs don't slow it down
  const { ctx, page } = await open('fps', { viewport: { width: 1440, height: 900 } })
  console.log('fps', await page.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; performance.now() - t < 3000 ? requestAnimationFrame(f) : r(Math.round(n / 3)) }; f() }))); await ctx.close()
}
async function still() {
  const { ctx, page, shot } = await open('still', { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  await page.evaluate(() => scrollTo(0, 1500)); await page.waitForTimeout(500); await shot('home'); await ctx.close()
}
await fps()
await Promise.all([journey('desktop', { viewport: { width: 1440, height: 900 } }), journey('phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), still()])
await browser.close()
console.log(problems.length ? [...new Set(problems)].join('\n') : 'no problems found')
process.exit(problems.length ? 1 : 0)
