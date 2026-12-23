/** npm run serve           starts the site and its API
 *  npm run serve reviewer <name>   lets an account mark shared ladders as reviewed */
import { mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname } from 'node:path'
import Anthropic from '@anthropic-ai/sdk'
import { createApp, defaults } from './app'
import { openDb } from './db'

const env = process.env, file = env.DATABASE ?? 'data/ladder.db', number = (k: string, or: number) => { const n = env[k] === undefined ? or : Number(env[k]); if (!Number.isFinite(n) || n < 0) throw new Error(`${k} must be a number`); return n }
mkdirSync(dirname(file), { recursive: true })
if (process.argv[2] === 'reviewer') {
  const { DatabaseSync } = await import('node:module').then(m => m.createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite'))
  const n = new DatabaseSync(file).prepare('UPDATE users SET admin = 1 WHERE name = ?').run(process.argv[3] ?? '').changes
  console.log(n ? `${process.argv[3]} can now review shared ladders.` : 'No account has that name.'); process.exit(n ? 0 : 1)
}
// Writing on the server spends the owner's money, so it is off until switched on.
const writes = env.WRITES === '1', port = number('PORT', 8787), local = env.LOCAL === '1'
const app = createApp(openDb(file), writes ? new Anthropic() : null, { secure: !local, proxy: env.BEHIND_PROXY === '1', monthly: number('MONTHLY_DOLLARS', defaults.monthly), dailyLadders: number('DAILY_LADDERS', defaults.dailyLadders), dailyLessons: number('DAILY_LESSONS', defaults.dailyLessons) })
const server = createServer({ requestTimeout: 120_000 }, (q, s) => void app(q, s)).listen(port, local ? '127.0.0.1' : '0.0.0.0', () => console.log(`Paper Ladder is on port ${port}. Writing on the server is ${writes ? `on, up to $${number('MONTHLY_DOLLARS', defaults.monthly)} a month` : 'off'}.`))
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref() })
