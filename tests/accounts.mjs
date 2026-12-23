/** Accounts, syncing and sharing across two browsers. node tests/accounts.mjs <url of tests/serve.ts> <screenshot folder> */
import { chromium } from 'playwright-core'
const [url, out] = process.argv.slice(2), problems = [], browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const pdf = { name: 'resnet.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 pretend') }
async function device(name, options) {
  const ctx = await browser.newContext(options), page = await ctx.newPage()
  page.on('pageerror', e => problems.push(`${name}: ${e.message}`)); page.on('console', m => { if (m.type() === 'error' && !/40[149]/.test(m.text())) problems.push(`${name}: ${m.text()}`) })
  return { page, shot: s => page.screenshot({ path: `${out}/${name}-${s}.png` }), press: n => page.getByRole('button', { name: n, exact: true }).click(), go: async h => { await page.goto(`${url}#${h}`); await page.waitForTimeout(700) },
    says: async re => { try { await page.getByText(re).first().waitFor({ timeout: 20000 }) } catch { problems.push(`${name}: never saw ${re}`); await page.screenshot({ path: `${out}/${name}-missing.png` }) } } }
}
try {
  const a = await device('laptop', { viewport: { width: 1440, height: 900 } }), b = await device('mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await a.go('account'); await a.page.waitForTimeout(1800); await a.shot('signin'); await a.press('Make an account')
  await a.page.getByLabel('Name').fill('Ada'); await a.page.getByLabel('New password').fill('correct horse'); await a.press('Make my account'); await a.says(/Keep this code safe/); await a.page.waitForTimeout(2200); await a.shot('code'); await a.press('I’ve saved it')
  if (await a.page.getByLabel('Your Claude API key').count()) problems.push('asked for a key the server supplies')
  await a.page.locator('input[type=file]').setInputFiles(pdf); await a.press('Build my ladder'); await a.says(/You can leave/); await a.page.reload(); await a.says(/Building your ladder/); await a.says(/Your ladder is ready/)
  await a.press('Find my gaps'); await a.page.locator('fieldset').waitFor(); for (let i = 0; i < 10 && await a.page.locator('fieldset').count(); i++) { await a.page.getByLabel('I don’t know').check(); await a.press('Next') }
  await a.press('Show my ladder'); await a.press('Write this lesson'); await a.page.locator('article h1').waitFor({ timeout: 20000 }); await a.page.waitForTimeout(1500)
  await a.go('papers'); await a.page.getByRole('button', { name: /^Share Deep/ }).click(); await a.page.locator('.link code').waitFor(); const link = await a.page.locator('.link code').innerText()
  await a.go('account'); await a.says(/Hello, Ada/); await a.page.waitForTimeout(2500); await a.shot('hello')
  // the same account on a phone
  await b.go('account'); await b.page.getByLabel('Name').fill('ada'); await b.page.getByLabel('Password').fill('nope'); await b.press('Sign in'); await b.says(/don’t match/); await b.page.getByLabel('Password').fill('correct horse'); await b.press('Sign in'); await b.says(/Hello, Ada/)
  await b.go('papers'); await b.says(/Deep Residual/); await b.shot('synced'); if (await b.page.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.querySelector('.top nav').getBoundingClientRect().right > innerWidth)) problems.push('the phone menu runs off the screen'); await b.press('Deep Residual Learning for Image Recognition'); await b.says(/This is your next step/); if (await b.page.getByRole('link', { name: 'Start the lesson' }).count() !== 1) problems.push('the lesson did not reach the phone')
  await b.go('account'); await b.press('Sign out'); await b.page.waitForTimeout(1500); if (await b.page.evaluate(() => Object.keys(localStorage).some(k => k.includes('book:')))) problems.push('signing out left papers behind')
  // a stranger with the link, and a reviewer
  const c = await device('stranger', { viewport: { width: 1440, height: 900 } }); await c.page.goto(link.replace('localhost', new URL(url).hostname)); await c.says(/nobody has reviewed it/); await c.page.waitForTimeout(1800); await c.shot('shared'); await c.press('Climb this ladder'); await c.page.locator('fieldset').waitFor({ timeout: 10000 })
  await fetch(`${url}test/reviewer`); await a.page.goto(link); await a.page.reload(); await a.press('Mark as reviewed'); await a.says(/A person has reviewed/); await c.go('papers'); await c.page.reload(); await c.says(/Reviewed by a person/)
  await a.go('papers'); await a.page.getByRole('button', { name: /^Delete Deep/ }).click(); await a.press('Delete'); await a.page.waitForTimeout(1500); await a.page.reload(); await a.page.waitForTimeout(1200); if (await a.page.getByRole('button', { name: /^Delete Deep/ }).count()) problems.push('a deleted paper came back')
} catch (e) { problems.push(e.message) }
await browser.close(); console.log(problems.length ? problems.join('\n') : 'no problems found'); process.exit(problems.length ? 1 : 0)
