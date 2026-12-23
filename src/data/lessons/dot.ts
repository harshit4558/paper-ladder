import { int, pick } from '../../engine/rng'
import type { Lesson } from './types'
const r = String.raw
export const dot: Lesson = {
  id: 'dot', minutes: 25, widget: 'dot',
  objectives: ['Compute a dot product by hand and say what its sign means.', 'Explain why the sum of products equals lengths times the cosine of the angle.', 'Predict when a dot product misleads you about similarity.'],
  recall: [{ concept: 'vectors', text: r`A vector is a list of numbers and also an arrow. Its length is $\lVert a \rVert = \sqrt{a_1^2 + a_2^2 + \dots}$, which is Pythagoras.` }],
  theory: [
    { heading: 'Start with a match score', body: [
      'Two friends rate three things from −2 (hate) to 2 (love): horror films, spicy food, early mornings. You want one number for how well they match.',
      'Go through the list one item at a time and multiply their ratings. If both love something, you get a positive number. If both hate it, two negatives also make a positive, because agreeing on a dislike is still agreeing. If one loves it and the other hates it, you get a negative. Add everything up and you have a match score.',
      r`That score is the dot product: $$a \cdot b = a_1b_1 + a_2b_2 + \dots + a_nb_n = \sum_{i=1}^{n} a_ib_i$$ Two vectors of the same size go in and **one number** comes out.` ] },
    { heading: 'What it looks like', body: [
      r`Draw both vectors as arrows from the same point. The dot product also equals $$a \cdot b = \lVert a \rVert\,\lVert b \rVert\cos\theta$$ where $\theta$ is the angle between them.`,
      'So the sign tells you about direction. It is positive when the arrows point broadly the same way, zero when they are at right angles, and negative when they point broadly apart.' ] },
    { heading: 'Why the two formulas agree', body: [
      r`Take the triangle with sides $a$, $b$ and $a - b$. The law of cosines says $$\lVert a-b \rVert^2 = \lVert a \rVert^2 + \lVert b \rVert^2 - 2\lVert a \rVert\lVert b \rVert\cos\theta$$`,
      r`Now work out the same length using coordinates. Each term is $(a_i - b_i)^2 = a_i^2 + b_i^2 - 2a_ib_i$, so adding them gives $$\lVert a-b \rVert^2 = \lVert a \rVert^2 + \lVert b \rVert^2 - 2\sum_i a_ib_i$$`,
      r`Both lines describe the same length, so the last parts must be equal: $\sum_i a_ib_i = \lVert a \rVert\lVert b \rVert\cos\theta$.` ] },
    { heading: 'Where it misleads you', body: [
      r`The dot product mixes **direction** with **length**. Double $b$ and the score doubles, though the direction hasn’t changed. A long vector can beat a better-aligned short one.`,
      r`If you only care about direction, divide the lengths out. That gives cosine similarity, $\frac{a \cdot b}{\lVert a \rVert \lVert b \rVert}$, which always lies between −1 and 1.`,
      'The Transformer uses the plain dot product. Length is then something the model can learn to use, a bit like speaking louder. It also lets scores grow large, which a later step has to fix.' ] },
  ],
  examples: [
    { title: 'A direct calculation', steps: [r`Take $a = (1, 2, -1)$ and $b = (3, 0, 2)$.`, r`Multiply matching entries: $1 \times 3 = 3$, $2 \times 0 = 0$, $-1 \times 2 = -2$.`, r`Add: $3 + 0 - 2 = 1$. The score is slightly positive, so they weakly agree.`] },
    { title: 'Finding an angle', steps: [r`Take $a = (1, 0)$ and $b = (1, 1)$. The dot product is $1$.`, r`The lengths are $1$ and $\sqrt 2$, so $\cos\theta = 1/\sqrt 2$.`, r`That means $\theta = 45°$, which matches the picture.`] },
    { title: 'When length wins', steps: [r`Let the query be $q = (1, 1)$, with keys $k_1 = (1, 1)$ and $k_2 = (5, 0)$.`, r`$q \cdot k_1 = 2$ and $q \cdot k_2 = 5$, so $k_2$ scores higher.`, r`But $k_1$ points exactly the same way as $q$, while $k_2$ is $45°$ off. The cosines are $1$ and about $0.71$.`, 'The dot product preferred the longer vector. Whether that is a fault depends on whether length should count.'] },
  ],
  problems: [
    { level: 1, ask: r`Compute $(2, 5) \cdot (3, -1)$.`, answer: r`$6 - 5 = 1$.` },
    { level: 2, ask: r`Find $t$ so that $(t, 4)$ is at right angles to $(2, -3)$.`, answer: r`$2t - 12 = 0$, so $t = 6$.` },
    { level: 3, ask: r`Show that $a \cdot a = \lVert a \rVert^2$, using each formula once.`, answer: r`By sums, $\sum a_i^2$ is the squared length. By angles, $\theta = 0$ and $\cos 0 = 1$, leaving $\lVert a \rVert\lVert a \rVert$.` },
    { level: 4, ask: r`Both $a$ and $b$ have length 1. Show that $\lVert a - b \rVert^2 = 2 - 2(a \cdot b)$. What does this say about ranking by distance and ranking by dot product?`, answer: 'Expand the square and use both lengths being 1. A larger dot product always means a smaller distance, so for unit vectors the two rankings are the same.' },
    { level: 5, ask: 'A film site scores films by the dot product of a user vector and a film vector. Popular films end up with long vectors. Argue for and against switching to cosine similarity.', answer: 'For: popularity stops drowning out taste, so niche films can surface. Against: popularity is real evidence that people like a film, and cosine throws it away. A good answer proposes a test, such as comparing both on held-out ratings.' },
  ],
  practice: { goal: 'Write the dot product and cosine similarity in plain Python, then rank two keys against a query both ways.',
    starter: `from math import sqrt

def dot(a, b):
    ...  # your code

def cosine(a, b):
    ...  # your code

q = [1, 1]
keys = {"k1": [1, 1], "k2": [5, 0]}
for score in (dot, cosine):
    best = max(keys, key=lambda name: score(q, keys[name]))
    print(score.__name__, best)`,
    solution: `from math import sqrt

def dot(a, b):
    if len(a) != len(b):
        raise ValueError("vectors must be the same size")
    return sum(x * y for x, y in zip(a, b))

def cosine(a, b):
    return dot(a, b) / (sqrt(dot(a, a)) * sqrt(dot(b, b)))

q = [1, 1]
keys = {"k1": [1, 1], "k2": [5, 0]}
for score in (dot, cosine):
    best = max(keys, key=lambda name: score(q, keys[name]))
    print(score.__name__, best)`, expected: 'dot k2\ncosine k1' },
  project: { goal: 'Build a small matcher that suggests a film from ratings.', steps: ['Choose four traits, such as funny, tense, romantic and strange.', 'Score ten films you know on each trait from −2 to 2.', 'Write your own taste as a vector and rank the films by dot product, then by cosine.', 'Find one film where the rankings disagree and explain why.'], deliver: 'Your code, both rankings and a short paragraph about the disagreement.', judge: ['Both rankings are computed correctly.', 'The disagreement is explained using length and angle.', 'You name one weakness of hand-chosen traits.'], extend: 'Ask a friend for their vector and test whether their top film is one they like.' },
  reading: [
    { title: 'Mathematics for Machine Learning, sections 3.1 to 3.4', by: 'Deisenroth, Faisal and Ong, 2020', url: 'https://mml-book.github.io/', what: 'Norms, inner products, lengths and angles.', why: 'It shows the dot product is one example of a wider idea, the inner product.' },
    { title: 'Deep Learning, chapter 2', by: 'Goodfellow, Bengio and Courville, 2016', url: 'https://www.deeplearningbook.org/contents/linear_algebra.html', what: 'The opening sections, on vectors and on multiplying matrices and vectors.', why: 'It leads straight into matrix multiplication, a later rung.' },
  ],
  research: [
    'In 2015, Luong and colleagues compared several ways of scoring attention, including a plain dot product (https://arxiv.org/abs/1508.04025). Two years later the Transformer paper chose the dot product too, noting that it is much faster in practice because it runs on highly optimised matrix code.',
    'Still open: what similarity should mean inside a trained model. A high score between two learned vectors shows the model links them, not that a person would call them alike.',
  ],
  gate: { note: 'Three right in a row. Work them out by hand, on paper if you like.', revisit: ['vectors'], make(g) {
    if (g() < 0.4) {
      const k = pick(g, [1, 2, 3] as const), y = pick(g, [-3, -2, -1, 1, 2, 3] as const), other = int(g, 1, 5)
      const x = -k * y, answer = k * other
      return { ask: r`Find $t$ so that $(t, ${other})$ is at right angles to $(${y}, ${x})$.`, answer, tolerance: 0.001, because: r`Right angles mean the dot product is 0: $${y}t + (${x})(${other}) = 0$, so $t = ${answer}$.`, check: { kind: 'perp', nums: [other, y, x] } }
    }
    const a = [0, 1, 2].map(() => int(g, -5, 5)), b = [0, 1, 2].map(() => int(g, -5, 5))
    const parts = a.map((x, i) => x * b[i]!), answer = parts.reduce((s, x) => s + x, 0)
    return { ask: r`Compute $(${a.join(', ')}) \cdot (${b.join(', ')})$.`, answer, tolerance: 0.001, because: r`Multiply matching entries to get ${parts.map(p => `$${p}$`).join(', ')}. They add to $${answer}$.`, check: { kind: 'dot', nums: [...a, ...b] } }
  } },
}
