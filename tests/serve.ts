/** The real server with a stand-in for Claude and a throwaway database: vite-node tests/serve.ts <port> */
import { createServer } from 'node:http'
import Anthropic from '@anthropic-ai/sdk'
import { createApp } from '../server/app'
import { openDb } from '../server/db'
import { respond } from './fake.mjs'
const db = openDb(':memory:'), client = new Anthropic({ apiKey: 'sk-ant-test', maxRetries: 0, fetch: async (url, init) => { await new Promise(f => setTimeout(f, 900)); init?.signal?.throwIfAborted(); const r = respond(String(url), JSON.parse(String(init!.body))); return new Response(r.body, { headers: { 'content-type': r.type } }) } })
const app = createApp(db, client, { secure: false })
createServer((q, s) => { if (q.url === '/test/reviewer') { db.exec('UPDATE users SET admin = 1'); s.end('ok') } else void app(q, s) }).listen(Number(process.argv[2]), '127.0.0.1', () => console.log('up'))
