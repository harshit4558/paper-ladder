# Paper Ladder: plan

**Promise:** pick a research paper you can't read yet. Find out exactly what you're missing, learn only that, then read the paper.

## What the research changed
| Finding | Decision |
|---|---|
| Mastery rules alone did not improve delayed test results; the most encouraging evidence came with AI built into the mastery workflow, and gains were small (NBER w35621, read through its abstract and press coverage) | Gates need three right in a row, a miss gives a worked explanation, and passed steps are re-checked after 3, 10 and 30 days. We never say "proven". |
| Machine-made prerequisite links are often wrong: 0.567 triplet accuracy in one setup (arXiv 2602.17111, Table 6, Qwen2.5-14B) | Every link carries a written reason. Generated ladders are marked unreviewed until a person approves them. |
| The Transformer paper is under arXiv's non-exclusive licence | We never republish its text. The reader explains each section in our own words and links to the original. |
| Research prototypes for learning paths exist (GoAI, arXiv 2503.08549) | Our difference is the whole journey: placement, lessons, gates, then the paper. |

## The product
1. **Placement:** each answer settles several concepts at once, using the tree.
2. **Ladder:** the paper at the top, your gaps below it, each link explained.
3. **Lessons:** the ten RKTCA parts, with something to play with in each.
4. **Gate:** fresh questions every time; three in a row to pass.
5. **Reader:** the paper section by section, unlocked by what you know.
6. **Any paper:** upload or link, Claude drafts the ladder, checks run, a person reviews.
7. **Audio:** the two-voice design from paper2audio.
8. **Accounts and shared ladders.**

## Any paper: how it works
Everything runs in the visitor's browser with their own Claude key, so a public site has no server to pay for and no shared key to steal.

1. **Get the paper.** A PDF, or a link. arXiv lets a page fetch its PDFs. Sites that don't get a clear request to download the file and drop it in.
2. **Map it.** Claude (`claude-opus-5-6`) reads the PDF and returns concepts, links with reasons, quiz questions and a guide to each section, in a fixed JSON shape.
3. **Check the shape.** Code checks ids, loops, depth and options. Problems go back to Claude once, and then we stop.
4. **Check the content.** Claude answers its own quiz without the answer key and judges every link. Wrong links go. Doubtful questions are rewritten, answered again, and dropped if they still fail.
5. **Write lessons on request.** One concept at a time, so nobody pays for lessons they skip. Gate questions get the same blind check, and at least six must survive.

| Decision | Why |
|---|---|
| Spending limit checked before every request, at the dearest rate it could cost | The limit has to hold, not only be reported afterwards |
| Key kept for the tab only, never in saved data; the page may only run its own code | A leaked key costs the visitor money |
| Web links removed from everything Claude writes; books open a search instead | Made-up references are common |
| The PDF isn't stored | Papers can be private, and lessons work from the map |
| Generated work says that nobody has reviewed it | The second check is still the same model, so it misses shared mistakes |

## The server
One Node process and one SQLite file. It serves the site and `/api`, so there is nothing else to run. The static copy on GitHub Pages still works without it.

| Decision | Why |
|---|---|
| A name, a password and a one-time recovery code; no email | Nothing personal to leak, and no mail service to run |
| Writing with the owner's key is off until `WRITES=1` | It spends real money |
| Unfinished work counts at its full cap against the monthly budget | Many people starting at once can't push it over |
| The server only fetches from arXiv; anything else is uploaded | Fetching any address would expose machines behind the server |
| Share links are private until a reviewer approves them for the shelf, and any edit takes them off | Strangers' text never appears publicly without a person reading it |
| Signing out stores everything, then clears the browser | Shared computers |

## Motion
One set of paper sheets does everything. On the home page it is five scenes. On reading pages it builds a figure for each section (`src/ui/figures.ts`): arrows, a bell curve, clusters, the formula itself, a gate whose lamps light as you answer. Generated lessons spell their own formula, so every paper gets its own figures. With reduced motion, figures change without flying.

## Build order
- [x] A. Engine, Transformer ladder, website, first six lessons
- [x] B. Any-paper pipeline, tested against a stand-in for the API; **not yet run on a real paper**
- [x] C. Server: accounts, sync, background writing, budgets, share links, reviewed shelf
- [x] D. Figures and motion on every page
- [ ] E. Put the server online (needs a host account)
- [ ] F. Run ten real papers from different fields, read the results, tune the prompts
- [ ] G. The other 12 Transformer lessons
- [ ] H. Audio

## Rules for content
- All ten RKTCA parts are present, or the lesson does not ship. A test enforces this.
- Code answers are run and gate answers are recomputed by tests.
- Sources are checked to exist. Hand-made numbers are labelled as hand-made.
- Unfinished lessons say so.
