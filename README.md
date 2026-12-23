# Paper Ladder

Find out what you're missing, learn only that, then read the paper.

The first ladder climbs to [Attention Is All You Need](https://arxiv.org/abs/1706.03762). It has 18 concepts. Six lessons are finished: vectors, probability, embeddings, the dot product, softmax, and queries, keys and values.

## Run it
Needs Node 22.12 or newer (`.nvmrc` has the version used).

```bash
npm install
npm run dev
```

## Check it
```bash
npm test                 # engine, gate answers, maths and Python solutions (needs python3)
npm run build
npm run preview -- --port 4317
node tests/browser.mjs http://localhost:4317/ /tmp/paper-ladder-shots   # needs Google Chrome
```

## How it works
- `src/data/concepts.ts`: the knowledge tree. Every link has a written reason.
- `src/engine/`: placement, gates and review dates.
- `src/data/lessons/`: lessons in the ten RKTCA parts.
- `src/ui/World.tsx`: the 3D ladder.

Progress is saved only in your browser. See [docs/PLAN.md](docs/PLAN.md) for what's next.
