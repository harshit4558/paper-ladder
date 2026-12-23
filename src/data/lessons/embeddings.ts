import { int, pick } from '../../engine/rng'
import type { Lesson } from './types'
const r = String.raw
export const embeddings: Lesson = {
  id: 'embeddings', minutes: 25, widget: 'embeddings',
  objectives: ['Explain why words are turned into vectors instead of plain ID numbers.', 'Describe how training gives an embedding its numbers.', 'Say what nearness between embeddings does and doesn’t tell you.'],
  recall: [{ concept: 'vectors', text: r`A vector is a list of numbers and an arrow. The distance between two is the length of their difference, $\lVert a - b \rVert$.` }],
  theory: [
    { heading: 'Why not just number the words?', body: [
      'A network does arithmetic, so words have to become numbers. The obvious plan is to number the dictionary: cat is 1, dog is 2, democracy is 3.',
      'But arithmetic takes those numbers seriously. It says dog is halfway between cat and democracy, and that democracy is three times cat. We’ve accidentally told the model a lot of nonsense.' ] },
    { heading: 'Give each word a place', body: [
      'Instead, give every word a position on a map. Cat and dog go near each other, and democracy goes far away. Now being close means something, and a model that learns about cats already knows a little about dogs.',
      'Two directions aren’t enough. Words are alike in many ways at once: meaning, grammar, tone, topic. So the map has hundreds of directions. The original Transformer used 512.',
      r`That position, a vector, is the word’s **embedding**. The model keeps one row of numbers per word in a big table $E$, and looking up a word means reading its row.` ] },
    { heading: 'Who decides the numbers?', body: [
      'Nobody. They start random. The model tries its task, such as predicting a missing word, and gets things wrong. Training nudges every number involved, including the rows of the table, to make the error a bit smaller.',
      'Words used in similar ways get similar nudges, so they drift together. “I fed the ___” works for cat and dog, and rarely for democracy.',
      'So an embedding records how a word is **used** in the training text. That’s powerful, and it also means any bias in the text can end up in the map.' ] },
    { heading: 'Tokens, and one vector per word?', body: [
      'Real models split text into **tokens**, which may be whole words or pieces such as “un” and “likely”. That way a new word can still be built from known parts.',
      'The table gives “bank” one vector, whether it means a river or a building. Sorting that out is the job of the layers above, which mix in information from nearby words. That’s what attention is for.' ] },
  ],
  examples: [
    { title: 'Looking up a row', steps: [r`Let the table be $E = \begin{pmatrix} 2 & 0 \\ 1 & 3 \\ 4 & 1 \end{pmatrix}$, with one row each for “the”, “cat” and “sat”.`, r`“cat” is the second word, so its embedding is the second row, $(1, 3)$.`, r`In matrix terms, multiplying $(0, 1, 0)$ by $E$ picks out the same row. So a lookup is a linear layer, and can be trained like one.`] },
    { title: 'Which word is closer?', steps: [r`Let cat $= (4, 1)$, dog $= (5, 1)$ and car $= (1, 5)$.`, r`Cat to dog: the difference is $(1, 0)$, so the distance is $1$.`, r`Cat to car: the difference is $(-3, 4)$, so the distance is $5$. Cat is closer to dog.`] },
    { title: 'Counting the numbers', steps: [r`The paper’s English to German model shares a vocabulary of about 37,000 tokens, each with 512 numbers.`, r`That’s $37{,}000 \times 512 \approx 18.9$ million numbers.`, 'All of them are learned. The table alone is a sizeable part of the model.'] },
  ],
  problems: [
    { level: 1, ask: 'A table has 10,000 words and 300 numbers for each. What does one row stand for?', answer: 'One word’s embedding, a vector of 300 numbers.' },
    { level: 2, ask: r`King $= (5, 4)$, queen $= (5, 1)$ and man $= (2, 4)$. Work out $\text{man} + (\text{queen} - \text{king})$.`, answer: r`$\text{queen} - \text{king} = (0, -3)$, so the result is $(2, 1)$. In this made-up map, that’s where “woman” should sit.` },
    { level: 3, ask: 'A one-hot vector is all zeros except for a single 1. How far apart are any two different one-hot vectors, and why is that a problem?', answer: r`Always $\sqrt 2$. Every pair of words is equally different, so cat is no closer to dog than to democracy.` },
    { level: 4, ask: '“Hot” and “cold” often end up close together in embedding maps. Why?', answer: 'They appear in the same kinds of sentences, such as “the water is ___”. Embeddings capture shared use, and opposites are used alike.' },
    { level: 5, ask: 'A company ranks CVs by how close their embedding is to that of past successful hires. What could go wrong, and how would you test for it?', answer: 'The map can carry biases from its training text, and past hires carry biases of their own. One test: change only a name or a gendered word and see whether the ranking moves. Closeness to the past also isn’t the same as being able to do the job.' },
  ],
  practice: { goal: 'Build a tiny embedding table and a function that finds the nearest word.',
    starter: `from math import dist

table = {"cat": [4, 1], "dog": [5, 1], "car": [1, 5], "bus": [1, 6]}

def nearest(word):
    ...  # the closest other word

for w in ("cat", "car"):
    print(w, nearest(w))`,
    solution: `from math import dist

table = {"cat": [4, 1], "dog": [5, 1], "car": [1, 5], "bus": [1, 6]}

def nearest(word):
    others = (w for w in table if w != word)
    return min(others, key=lambda w: dist(table[word], table[w]))

for w in ("cat", "car"):
    print(w, nearest(w))`, expected: 'cat dog\ncar bus' },
  project: { goal: 'Make embeddings from nothing but counting.', steps: ['Take a few pages of any text and choose 20 common words with real meaning.', 'For each one, count how often every other chosen word appears within three words of it.', 'Treat each row of counts as a vector, and scale it to length 1.', 'Find the nearest neighbour of each word.'], deliver: 'Your code, the neighbour list, and the best and worst match.', judge: ['The counts are correct on a sentence you check by hand.', 'You explain why the worst match happened.', 'You say what more text would change.'], extend: 'Try a second text on a different topic. Which words moved?' },
  reading: [
    { title: 'Efficient Estimation of Word Representations in Vector Space', by: 'Mikolov et al., 2013', url: 'https://arxiv.org/abs/1301.3781', what: 'The introduction and the section on task results.', why: 'It made word vectors popular, and shows the king and queen style of test.' },
    { title: 'Attention Is All You Need, section 3.4', by: 'Vaswani et al., 2017', url: 'https://arxiv.org/abs/1706.03762', what: 'One short paragraph.', why: 'It also shares one table between the input and the output, which is worth noticing.' },
  ],
  research: [
    'Mikolov and colleagues showed in 2013 that simple models trained on huge amounts of text gave vectors where some relationships became directions, such as from king to queen (https://arxiv.org/abs/1301.3781).',
    'Those neat examples come with a catch: such tests usually leave the question’s own words out of the possible answers, which makes them look tidier than they are. Treat the arithmetic as a tendency, not a law.',
  ],
  gate: { note: 'Three right in a row.', revisit: ['vectors'], make(g) {
    if (g() < 0.5) {
      const E = [0, 1, 2, 3].map(() => [int(g, -5, 9), int(g, -5, 9), int(g, -5, 9)]), w = int(g, 0, 3), c = int(g, 0, 2), names = ['the', 'cat', 'sat', 'down'], nth = ['first', 'second', 'third']
      return { ask: r`The table is $\begin{pmatrix} ${E.map(x => x.join(' & ')).join(r` \\ `)} \end{pmatrix}$, with rows for “the”, “cat”, “sat” and “down”. What is the ${nth[c]} number in the embedding of “${names[w]}”?`, answer: E[w]![c]!, tolerance: 0.001, because: r`“${names[w]}” is row ${w + 1}, which is $(${E[w]!.join(', ')})$.`, check: { kind: 'lookup', nums: [w * 3 + c, ...E.flat()] } }
    }
    const a = [int(g, 0, 5), int(g, 0, 5)], [x, y, z] = pick(g, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [5, 12, 13]] as const), b = [a[0]! + x, a[1]! + y]
    return { ask: r`Two words have embeddings $(${a.join(', ')})$ and $(${b.join(', ')})$. How far apart are they?`, answer: z, tolerance: 0.001, because: r`The difference is $(${x}, ${y})$, with length $\sqrt{${x * x + y * y}} = ${z}$.`, check: { kind: 'distance', nums: [...a, ...b] } }
  } },
}
