import { int, pick } from '../../engine/rng'
import type { Lesson } from './types'
const r = String.raw
export const vectors: Lesson = {
  id: 'vectors', minutes: 20, widget: 'vectors',
  objectives: ['Read a vector both as a list and as an arrow.', 'Add, scale and measure vectors by hand.', 'Explain what a vector with hundreds of numbers means when you can’t draw it.'],
  recall: [],
  theory: [
    { heading: 'Directions to a café', body: [
      'A friend says: “Walk 3 streets east, then 4 streets north.” That’s two numbers, and the order matters, because 4 east and 3 north ends up somewhere else.',
      r`Write it as $(3, 4)$ and you have a **vector**: an ordered list of numbers. Draw it as an arrow from where you stand to the café and it’s the same vector, seen another way.`,
      'The list is what a computer stores. The arrow is what helps you think. Most of this ladder is about moving between the two.' ] },
    { heading: 'Adding and scaling', body: [
      r`Follow one set of directions, then another. The streets east add up, and so do the streets north: $$(3, 4) + (1, -2) = (4, 2)$$ As arrows, you put the second one’s tail on the first one’s tip.`,
      r`Multiply by a plain number and every entry changes together: $2 \times (3, 4) = (6, 8)$. The arrow gets twice as long and keeps its direction. Multiplying by $-1$ turns it round.`,
      'Adding and scaling are nearly all a neural network does to its vectors, millions of times over.' ] },
    { heading: 'How long is it?', body: [
      r`East and north meet at a right angle, so the direct distance comes from Pythagoras: $$\lVert v \rVert = \sqrt{v_1^2 + v_2^2 + \dots + v_n^2}$$`,
      r`For the café, $\sqrt{9 + 16} = 5$ streets. Notice that it’s not 7, which is the distance you’d walk.`,
      r`Divide a vector by its length and you get a **unit vector**, with length 1 and the same direction. For the café that’s $(0.6, 0.8)$.` ] },
    { heading: 'When you can’t draw it', body: [
      'Describe a song by its tempo, loudness and mood and you have three numbers. Add twenty more qualities and you have a vector with 23. Nobody can picture 23 directions at right angles, and nobody needs to.',
      'Every rule above works entry by entry, so it never cared how many entries there were. Reason with two-dimensional pictures, then trust the algebra for the rest.',
      'One warning: high-dimensional space does behave differently in places. For example, two random directions are almost always close to a right angle. Use pictures for ideas, and check claims with numbers.' ] },
  ],
  examples: [
    { title: 'Adding', steps: [r`Take $a = (2, -1)$ and $b = (-3, 5)$.`, r`Add matching entries: $2 + (-3) = -1$ and $-1 + 5 = 4$.`, r`So $a + b = (-1, 4)$.`] },
    { title: 'The arrow between two points', steps: [r`You’re at $p = (1, 2)$ and want to reach $q = (4, 6)$.`, r`The step you need is $q - p = (3, 4)$. Check it: $p + (3, 4) = q$.`, r`Its length, $5$, is the distance between the points. This is how a computer measures how far apart two things are.`] },
    { title: 'Three entries', steps: [r`Find the length of $(2, 3, 6)$.`, r`Square and add: $4 + 9 + 36 = 49$.`, r`The square root is $7$. The extra entry changed nothing about the method.`] },
  ],
  problems: [
    { level: 1, ask: r`Work out $(1, 4) - (3, 1)$.`, answer: r`$(-2, 3)$.` },
    { level: 2, ask: r`Find the unit vector in the direction of $(5, 12)$.`, answer: r`The length is $\sqrt{25 + 144} = 13$, so it’s $(5/13, 12/13)$.` },
    { level: 3, ask: r`Show that $\lVert 3v \rVert = 3\lVert v \rVert$.`, answer: r`Each entry becomes $3v_i$, so the sum of squares is $9\sum v_i^2$. Its square root is $3\lVert v \rVert$.` },
    { level: 4, ask: r`Explain, without algebra, why $\lVert a + b \rVert$ can never be more than $\lVert a \rVert + \lVert b \rVert$. When are they equal?`, answer: 'Going along a and then b is one route between two points, and the straight line is never longer than a detour. They’re equal when both arrows point the same way, or one has no length.' },
    { level: 5, ask: 'You describe people by height in metres and income in pounds, then find who is “closest” to whom. What goes wrong, and what would you do?', answer: 'Income differences are in the thousands while heights differ by fractions, so height is ignored. Rescale each entry, for example by its typical spread. But choosing the scales is choosing what matters, so say why you chose them.' },
  ],
  practice: { goal: 'Write add, scale and length in plain Python, then use them to find the distance between two points.',
    starter: `from math import sqrt

def add(a, b):
    ...

def scale(c, v):
    ...

def length(v):
    ...

p, q = [1, 2], [4, 6]
step = add(q, scale(-1, p))
print(step, length(step))
print(length([2, 3, 6]))`,
    solution: `from math import sqrt

def add(a, b):
    if len(a) != len(b):
        raise ValueError("vectors must be the same size")
    return [x + y for x, y in zip(a, b)]

def scale(c, v):
    return [c * x for x in v]

def length(v):
    return sqrt(sum(x * x for x in v))

p, q = [1, 2], [4, 6]
step = add(q, scale(-1, p))
print(step, length(step))
print(length([2, 3, 6]))`, expected: '[3, 4] 5.0\n7.0' },
  project: { goal: 'Find the closest match to a song you like, using vectors.', steps: ['Pick eight songs and score each from 0 to 10 on tempo, loudness and mood.', 'Find the distance from your favourite to each of the others.', 'Rank them, then listen to the closest.', 'Add one more quality and see whether the ranking changes.'], deliver: 'Your scores, both rankings and a sentence on whether the closest song felt close.', judge: ['The distances are correct.', 'You explain one place where the numbers and your ears disagree.', 'You say which quality mattered most.'], extend: 'Double one quality’s scores. What did that tell the computer to care about?' },
  reading: [
    { title: 'Mathematics for Machine Learning, sections 2.4 and 3.1', by: 'Deisenroth, Faisal and Ong, 2020', url: 'https://mml-book.github.io/', what: 'Vector spaces, then norms.', why: 'It shows that adding and scaling are what define a vector, and that there’s more than one way to measure length.' },
    { title: 'Deep Learning, sections 2.1 and 2.5', by: 'Goodfellow, Bengio and Courville, 2016', url: 'https://www.deeplearningbook.org/contents/linear_algebra.html', what: 'Scalars, vectors, matrices and tensors, then norms.', why: 'It uses the notation you’ll meet in papers.' },
  ],
  research: [
    'Every word in the Transformer paper is carried through the model as a vector of 512 numbers (https://arxiv.org/abs/1706.03762). Nobody chose what each number stands for.',
    'Still open: how to read those vectors. A single entry rarely matches one human idea, so researchers look for meaningful directions instead.',
  ],
  gate: { note: 'Three right in a row.', revisit: ['vectors'], make(g) {
    if (g() < 0.5) {
      const [x, y, z] = pick(g, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]] as const), s = pick(g, [1, -1] as const), px = int(g, -5, 5), py = int(g, -5, 5)
      return { ask: r`How far is it from $(${px}, ${py})$ to $(${px + x}, ${py + s * y})$?`, answer: z, tolerance: 0.001, because: r`The step between them is $(${x}, ${s * y})$, and $\sqrt{${x * x} + ${y * y}} = ${z}$.`, check: { kind: 'distance', nums: [px, py, px + x, py + s * y] } }
    }
    const c = pick(g, [2, 3, -1, -2] as const), a = [int(g, -5, 5), int(g, -5, 5)], b = [int(g, -5, 5), int(g, -5, 5)], answer = a[1]! + c * b[1]!
    return { ask: r`Let $a = (${a.join(', ')})$ and $b = (${b.join(', ')})$. What is the second entry of $a + (${c})b$?`, answer, tolerance: 0.001, because: r`Use only the second entries: $${a[1]} + (${c})(${b[1]}) = ${answer}$.`, check: { kind: 'combine', nums: [a[1]!, c, b[1]!] } }
  } },
}
