/** Uploads a paper from start to finish in Chrome, with the Claude API faked. node tests/papers.mjs <url> <screenshot folder> */
import { chromium } from 'playwright-core'
import { respond } from './fake.mjs'
const [url, out] = process.argv.slice(2), problems = [], browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const pdf = { name: 'resnet.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 pretend') }
async function run(name, options) {
  const ctx = await browser.newContext(options), page = await ctx.newPage(), calls = []
  page.on('pageerror', e => problems.push(`${name}: ${e.message}`)); page.on('console', m => { if (m.type() === 'error' && !/401|ERR_FAILED|CORS/.test(m.text())) problems.push(`${name}: ${m.text()}`) })
  let reject = true
  await page.route('https://api.anthropic.com/**', async r => {
    const q = r.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: cors })
    if (reject) return r.fulfill({ status: 401, headers: cors, contentType: 'application/json', body: '{"type":"error","error":{"type":"authentication_error","message":"bad"}}' })
    const x = respond(q.url(), q.postDataJSON(), { calls }); await new Promise(f => setTimeout(f, 700)); return r.fulfill({ status: 200, headers: cors, contentType: x.type, body: x.body })
  })
  await page.route('https://blocked.test/**', r => r.abort())
  const shot = s => page.screenshot({ path: `${out}/${name}-${s}.png` }), says = async re => { try { await page.getByText(re).first().waitFor({ timeout: 15000 }) } catch { problems.push(`${name}: never saw ${re}`) } }
  const press = n => page.getByRole('button', { name: n, exact: true }).click()
  await page.goto(url); await page.getByRole('link', { name: 'Add your paper' }).first().click(); await page.waitForTimeout(1500); await shot('papers')
  await press('Build my ladder'); await says(/Paste a link or choose a PDF first/)
  await page.getByLabel('Paste a link').fill('https://blocked.test/a.pdf'); await page.getByLabel('Your Claude API key').fill('sk-ant-test'); await press('Build my ladder'); await says(/Download the PDF, then drop it here/)
  await page.locator('input[type=file]').setInputFiles({ ...pdf, buffer: Buffer.from('<html>') }); await press('Build my ladder'); await says(/That isn’t a PDF/)
  await page.locator('input[type=file]').setInputFiles(pdf); await press('Build my ladder'); await says(/didn’t accept that key/); await shot('papers-error')
  reject = false; await press('Build my ladder'); await says(/ideas found so far/); await page.waitForTimeout(500); await shot('papers-making')
  await says(/Your ladder is ready/); await says(/Rewrote 1 quiz question/); await page.waitForTimeout(1200); await shot('papers-done')
  await press('Find my gaps'); await page.locator('fieldset').waitFor()
  for (let i = 0; i < 10 && await page.locator('fieldset').count(); i++) { await page.getByLabel('I don’t know').check(); await press('Next') }
  await press('Show my ladder'); await page.waitForTimeout(2500); await shot('mine-ladder')
  await press('Write this lesson'); await press('Write it'); await page.locator('article h1').waitFor({ timeout: 20000 }); await shot('mine-lesson')
  if (await page.locator('article a[href*="example.com"]').count()) problems.push(`${name}: a made-up link got through`)
  const gate = page.locator('.gate')
  for (let i = 0; i < 3; i++) {
    const n = Number((await gate.locator('.ask').innerText()).match(/\d+/)[0])
    if (await gate.locator('fieldset').count()) await gate.getByLabel(`It is ${2 * n}`, { exact: true }).check(); else await gate.getByLabel('Your answer').fill(String(2 * n))
    if (i === 0) { await gate.scrollIntoViewIfNeeded(); await shot('mine-gate') }
    await gate.getByRole('button', { name: 'Check answer' }).click(); if (i < 2) await gate.getByRole('button', { name: 'Next question' }).click()
  }
  await says(/You passed/); await page.goto(`${url}#paper`); await says(/Deep Residual Learning/); await page.goto(`${url}#`); await page.waitForTimeout(800)
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(2600); await shot('mine-home-end')
  await page.goto(`${url}#papers`); await press('Attention Is All You Need'); await says(/of 19/)
  await page.goto(`${url}#papers`); await page.getByRole('button', { name: /^Delete Deep/ }).click(); await press('Delete'); if (await page.getByRole('button', { name: /^Delete Deep/ }).count()) problems.push(`${name}: delete failed`)
  if (await page.evaluate(() => Object.keys(localStorage).some(k => (localStorage.getItem(k) ?? '').includes('sk-ant')))) problems.push(`${name}: the key was saved to disk`)
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) problems.push(`${name}: sideways scroll`)
  await ctx.close()
}
await Promise.all([run('desktop', { viewport: { width: 1440, height: 900 } }), run('phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })]).catch(e => problems.push(e.message))
await browser.close(); console.log(problems.length ? problems.join('\n') : 'no problems found'); process.exit(problems.length ? 1 : 0)
