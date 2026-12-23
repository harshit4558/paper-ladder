<h1 align="center">Paper Ladder</h1>

<p align="center"><a href="https://harshit4558.github.io/paper-ladder/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/media/hero-still.webp"><img src="docs/media/hero.webp" width="100%" alt="Thousands of sheets of paper spell Paper Ladder, scatter into a storm, then become a ladder of concepts, arcs of attention, a landscape and a finished research paper"></picture></a></p>

<p align="center"><b>Add a research paper. Find out what you're missing, learn only that, then read it.</b></p>

<p align="center"><a href="https://harshit4558.github.io/paper-ladder/"><img src="docs/media/open.svg" width="300" alt="Open Paper Ladder"></a></p>

<p align="center"><a href="https://harshit4558.github.io/paper-ladder/#papers">Add your paper</a> · <a href="https://harshit4558.github.io/paper-ladder/#start">Try the example quiz</a> · <a href="https://harshit4558.github.io/paper-ladder/#ladder">Walk the ladder</a> · <a href="https://harshit4558.github.io/paper-ladder/#paper">Read the guide</a></p>

## How it works

<img src="docs/media/how.svg" width="100%" alt="Your paper goes in, Claude maps the ideas it rests on, the links are checked, a quiz finds your gaps, you take only the lessons you need, then you read the paper">

Nobody reviews generated ladders and lessons, so trust the paper over the ladder.

## Pick a lesson

Every lesson is a 3D scene made of paper. These six are finished. Click one to open it, then scroll and drag.

<table>
<tr><td width="33%" align="center"><a href="https://harshit4558.github.io/paper-ladder/#learn-vectors"><img src="docs/media/vectors.webp" width="100%" alt="Sheets of paper forming the shape for the vectors lesson"></a><br><a href="https://harshit4558.github.io/paper-ladder/#learn-vectors"><b>Vectors</b></a><br><sub>A list of numbers that acts like an arrow</sub></td><td width="33%" align="center"><a href="https://harshit4558.github.io/paper-ladder/#learn-probability"><img src="docs/media/probability.webp" width="100%" alt="Sheets of paper forming the shape for the probability lesson"></a><br><a href="https://harshit4558.github.io/paper-ladder/#learn-probability"><b>Probability</b></a><br><sub>Weights that add to one</sub></td><td width="33%" align="center"><a href="https://harshit4558.github.io/paper-ladder/#learn-embeddings"><img src="docs/media/embeddings.webp" width="100%" alt="Sheets of paper forming the shape for the embeddings lesson"></a><br><a href="https://harshit4558.github.io/paper-ladder/#learn-embeddings"><b>Embeddings</b></a><br><sub>Turning words into vectors</sub></td></tr>
<tr><td width="33%" align="center"><a href="https://harshit4558.github.io/paper-ladder/#learn-dot"><img src="docs/media/dot.webp" width="100%" alt="Sheets of paper forming the shape for the the dot product lesson"></a><br><a href="https://harshit4558.github.io/paper-ladder/#learn-dot"><b>The dot product</b></a><br><sub>How much two vectors agree</sub></td><td width="33%" align="center"><a href="https://harshit4558.github.io/paper-ladder/#learn-softmax"><img src="docs/media/softmax.webp" width="100%" alt="Sheets of paper forming the shape for the softmax lesson"></a><br><a href="https://harshit4558.github.io/paper-ladder/#learn-softmax"><b>Softmax</b></a><br><sub>Scores into weights</sub></td><td width="33%" align="center"><a href="https://harshit4558.github.io/paper-ladder/#learn-attention"><img src="docs/media/attention.webp" width="100%" alt="Sheets of paper forming the shape for the attention lesson"></a><br><a href="https://harshit4558.github.io/paper-ladder/#learn-attention"><b>Attention</b></a><br><sub>Look things up, then blend the answers</sub></td></tr>
</table>

## The example ladder

It climbs to [Attention Is All You Need](https://arxiv.org/abs/1706.03762), one concept at a time. Orange lessons are ready, and blue ones are still being written. Use the controls on the map to zoom and move around.

```mermaid
flowchart BT
  vectors_["Vectors"]:::done
  probability_["Probability and variance"]:::done
  gradients_["Derivatives and gradients"]:::soon
  dot_["The dot product"]:::done
  embeddings_["Embeddings"]:::done
  softmax_["Softmax"]:::done
  matmul_["Matrix multiplication"]:::soon
  attention_["Queries, keys and values"]:::done
  network_["Neural network layers"]:::soon
  scaled_["Why divide by √dₖ"]:::soon
  backprop_["How networks learn"]:::soon
  sequence_["Sequence models before 2017"]:::soon
  selfattention_["Self-attention and masking"]:::soon
  residual_["Residuals and layer norm"]:::soon
  training_["Cross-entropy and label smoothing"]:::soon
  multihead_["Multi-head attention"]:::soon
  position_["Positional encoding"]:::soon
  block_["The whole Transformer"]:::soon
  paper_["Attention Is All You Need"]:::top
  vectors_ --> dot_
  vectors_ --> embeddings_
  probability_ --> softmax_
  dot_ --> matmul_
  dot_ --> attention_
  softmax_ --> attention_
  embeddings_ --> attention_
  matmul_ --> network_
  attention_ --> scaled_
  probability_ --> scaled_
  gradients_ --> scaled_
  network_ --> backprop_
  gradients_ --> backprop_
  network_ --> sequence_
  embeddings_ --> sequence_
  attention_ --> selfattention_
  matmul_ --> selfattention_
  sequence_ --> selfattention_
  backprop_ --> residual_
  softmax_ --> training_
  backprop_ --> training_
  selfattention_ --> multihead_
  scaled_ --> multihead_
  selfattention_ --> position_
  embeddings_ --> position_
  multihead_ --> block_
  position_ --> block_
  residual_ --> block_
  network_ --> block_
  block_ --> paper_
  training_ --> paper_
  classDef done fill:#ff7a48,stroke:#c8461c,color:#14262a
  classDef soon fill:#1d5f69,stroke:#4fb3bf,color:#fbf4e6
  classDef top fill:#6d2f7a,stroke:#d08be0,color:#fbf4e6
```

## Look inside

<details>
<summary><b>Add a paper</b></summary>

Paste an arXiv link or drop a PDF, with your own [Claude API key](https://platform.claude.com/settings/keys) and a spending limit. The site runs in your browser: the paper and key go to Anthropic and nowhere else. Claude maps the ideas, then its links and quiz are checked before you see them. Lessons are written when you ask for them.

Or build a ladder in the terminal and open the file on the site:

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm run ladder -- https://arxiv.org/abs/1512.03385 2   # spends at most $2
```

Nobody reviews generated ladders and lessons, so trust the paper over the ladder.

</details>

<details>
<summary><b>Run it on your computer</b></summary>

Needs Node 22.12 or newer (`.nvmrc` has the version used).

```bash
npm install
npm run dev
```

</details>

<details>
<summary><b>Run the server: accounts, syncing and sharing</b></summary>

The live site doesn’t have these yet, because its server isn’t online. Progress there is saved only in your browser.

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

</details>

<details>
<summary><b>Check it</b></summary>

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

</details>

<details>
<summary><b>Find your way around the code</b></summary>

- `src/data/concepts.ts`: the knowledge tree. Every link has a written reason.
- `src/engine/`: placement, gates and review dates.
- `src/data/lessons/`: lessons in the ten RKTCA parts.
- `src/pipeline/`: turns a PDF into a checked ladder and writes lessons.
- `src/ui/World.tsx`, `src/ui/Swarm.tsx`: the 3D scenes. One set of paper sheets becomes a storm, a ladder, attention, a landscape and the finished page.
- `server/`: accounts, syncing, share links and background writing.
- `scripts/film.mjs`: films the scenes on this page from the real site.

</details>

See [docs/PLAN.md](docs/PLAN.md) for what's next.
