# Paper Ladder

**Live: https://harshit4558.github.io/paper-ladder/**

Add a research paper. Find out what you're missing, learn only that, then read it.

## Add a paper
Paste an arXiv link or drop a PDF, with your own [Claude API key](https://platform.claude.com/settings/keys) and a spending limit. The site runs in your browser: the paper and key go to Anthropic and nowhere else. Claude maps the ideas, then its links and quiz are checked before you see them. Lessons are written when you ask for them.

Or build a ladder in the terminal and open the file on the site:

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm run ladder -- https://arxiv.org/abs/1512.03385 2   # spends at most $2
```

Nobody reviews generated ladders and lessons, so trust the paper over the ladder.

## The example
It climbs to [Attention Is All You Need](https://arxiv.org/abs/1706.03762). It has 18 concepts. Six lessons are finished: vectors, probability, embeddings, the dot product, softmax, and queries, keys and values.

## Run it
Needs Node 22.12 or newer (`.nvmrc` has the version used).

```bash
npm install
npm run dev
```

## Run the server
Adds accounts, syncing, share links and writing in the background. Needs Node 23.4 or newer.

```bash
npm run build && npm run build:server
LOCAL=1 npm run serve            # http://localhost:8787
npm run serve reviewer <name>    # lets an account approve shared ladders
```

| Setting | Default | What it does |
|---|---|---|
| `WRITES` | off | `1` writes ladders with the server's own Claude key (`ANTHROPIC_API_KEY`) |
| `MONTHLY_DOLLARS` | 20 | Most the server may spend in a calendar month |
| `DAILY_LADDERS`, `DAILY_LESSONS` | 3, 20 | Allowance for each person |
| `DATABASE` | `data/ladder.db` | Keep this on a disk that survives restarts, and back it up |
| `BEHIND_PROXY` | off | `1` when a host's proxy sets `X-Forwarded-For` |
| `LOCAL` | off | `1` for plain http on this computer only |

The `Dockerfile` runs the same thing on any host. It must be served over https.

## Check it
```bash
npm test                 # engine, gate answers, maths and Python solutions (needs python3)
npm run build
npm run preview -- --port 4317
mkdir -p /tmp/paper-ladder-shots   # the next two need Google Chrome
node tests/browser.mjs http://localhost:4317/ /tmp/paper-ladder-shots
npx vite-node tests/serve.ts 4318 &   # the real server with a stand-in for Claude
node tests/accounts.mjs http://localhost:4318/ /tmp/paper-ladder-shots
node tests/papers.mjs http://localhost:4317/ /tmp/paper-ladder-shots    # the upload journey, with a stand-in for Claude
```

## How it works
- `src/data/concepts.ts`: the knowledge tree. Every link has a written reason.
- `src/engine/`: placement, gates and review dates.
- `src/data/lessons/`: lessons in the ten RKTCA parts.
- `src/pipeline/`: turns a PDF into a checked ladder and writes lessons.
- `src/ui/World.tsx`, `src/ui/Swarm.tsx`: the 3D scenes. One set of paper sheets becomes a storm, a ladder, attention, a landscape and the finished page.

Progress is saved only in your browser. See [docs/PLAN.md](docs/PLAN.md) for what's next.
