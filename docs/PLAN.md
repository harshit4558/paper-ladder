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

## Build order
- [x] A. Engine, Transformer ladder, website, first six lessons (a full path to queries, keys and values)
- [ ] B. The other 12 lessons
- [ ] C. Any-paper pipeline (Claude API, needs sign-in and a spending limit)
- [ ] D. Audio
- [ ] E. Accounts, hosting, sharing

## Rules for content
- All ten RKTCA parts are present, or the lesson does not ship. A test enforces this.
- Code answers are run and gate answers are recomputed by tests.
- Sources are checked to exist. Hand-made numbers are labelled as hand-made.
- Unfinished lessons say so.
