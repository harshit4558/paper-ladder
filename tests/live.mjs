/** Checks a deployed copy: real arXiv download, real Claude API, and a made-up key that must be refused. Costs nothing. */
import { chromium } from 'playwright-core'
const [url, shot] = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] }), p = await b.newPage({ viewport: { width: 1440, height: 900 } }), seen = []
p.on('response', r => { if (/arxiv|anthropic/.test(r.url())) seen.push(`${r.status()} ${r.url()}`) }); p.on('pageerror', e => seen.push(`page error: ${e.message}`)); p.on('console', m => { if (/Content Security/.test(m.text())) seen.push(m.text()) })
await p.goto(url); await p.waitForTimeout(3500); await p.screenshot({ path: shot })
await p.getByRole('link', { name: 'Add your paper' }).first().click(); await p.getByLabel('Paste a link').fill('arxiv.org/abs/1512.03385'); await p.getByLabel('Your Claude API key').fill('sk-ant-not-a-real-key')
await p.getByRole('button', { name: 'Build my ladder' }).click(); const e = p.locator('.wrong'); await e.waitFor({ timeout: 40000 }); console.log(await e.innerText()); console.log(seen.join('\n')); await b.close()
