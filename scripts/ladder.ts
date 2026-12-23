/** npm run ladder -- <arXiv link or PDF file> [spending limit in dollars]
 *  Uses your `ant auth login` sign-in or ANTHROPIC_API_KEY, and writes a file you can open on the site. */
import { readFile, writeFile } from 'node:fs/promises'
import Anthropic from '@anthropic-ai/sdk'
import { explain, makeLadder, Purse } from '../src/pipeline/make'
import { base64, checkPdf, fetchPdf, pdfLink } from '../src/pipeline/source'

const [from, cap = '2'] = process.argv.slice(2), limit = Number(cap)
if (!from || !(limit > 0)) { console.error('Usage: npm run ladder -- <arXiv link or PDF file> [limit in dollars]'); process.exit(1) }
try {
  const local = /\.pdf$/i.test(from) && !/^https?:/i.test(from), link = local ? null : pdfLink(from)
  if (!local && !link) throw new Error('Give an arXiv link or a PDF file.')
  const pdf = local ? checkPdf(await readFile(from)) : await fetchPdf(link!.pdf)
  let seen = 0
  const book = await makeLadder(new Purse(new Anthropic(), limit), base64(pdf), { abs: link?.abs }, p => { p.found?.slice(seen).forEach(t => console.log('  found', t)); seen = p.found?.length ?? 0; if (p.step === 2) console.log('Checking the links and quiz…') })
  const out = `${book.paper.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50)}.ladder.json`
  await writeFile(out, JSON.stringify(book))
  console.log(`Wrote ${out}. ${book.concepts.length} concepts, about $${book.cost.toFixed(2)}. ${book.notes.join(' ')}`)
} catch (e) { console.error(explain(e)); process.exit(1) }
