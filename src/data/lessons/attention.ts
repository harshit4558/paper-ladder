import { int, pick } from '../../engine/rng'
import type { Lesson } from './types'
const r = String.raw
export const attention: Lesson = {
  id: 'attention', minutes: 35, widget: 'attention',
  objectives: ['Explain the separate jobs of queries, keys and values.', 'Compute an attention output by hand, from query to blended value.', 'Say what attention weights do and don’t tell you about a model.'],
  recall: [{ concept: 'dot', text: 'A dot product gives one number for how much two vectors agree.' }, { concept: 'softmax', text: 'Softmax turns scores into weights that add to one, and only the gaps matter.' }, { concept: 'embeddings', text: 'An embedding is a learned vector standing for a word.' }],
  theory: [
    { heading: 'A lookup that never has to choose', body: [
      'In a dictionary, you look up a key and get its value. The match is all or nothing: “colour” finds nothing if the entry says “color”.',
      'Now picture asking a room of people for advice. You hold a question. Each person wears a badge saying what they know about, and each has something to say. You compare your question with every badge, listen most to the best matches, and leave with a blend of what you heard.',
      'Your question is the **query**. The badges are the **keys**. What people say is the **values**. Attention is that blend.' ] },
    { heading: 'The three steps', body: [
      r`**Score.** Compare the query with each key: $s_i = q \cdot k_i$.`,
      r`**Weigh.** Turn the scores into shares: $\alpha = \text{softmax}(s)$.`,
      r`**Blend.** Average the values using those shares: $$\text{output} = \sum_i \alpha_i v_i$$`,
      'The output is a vector the same size as one value. However many people are in the room, you leave with one answer.' ] },
    { heading: 'Why keys and values are separate', body: [
      'What makes something worth finding isn’t always what you want from it. A badge reading “plumber” helps you find the person, but what you need is their advice.',
      'In “the animal didn’t cross the street because it was tired”, the word “it” needs to find what it refers to. The key for “animal” can signal “I’m a noun that could be referred to”, while its value carries what an animal is like.',
      'In a Transformer, all three are made by multiplying a word’s vector by three learned matrices. Nobody writes these roles by hand. Training shapes them.' ] },
    { heading: 'Why blend instead of picking the best?', body: [
      'Two reasons. Sometimes you need several answers at once. And picking a single winner gives no useful slope: nudge a score slightly and the winner usually stays the same, so there is nothing to learn from. A blend changes smoothly, so training can improve it.' ] },
    { heading: 'A common mistake', body: [
      'It’s tempting to read the weights as the model’s explanation of itself. They do show how the values were mixed at one step. But the values already hold information mixed in by earlier layers, so a high weight on “animal” is a clue about what the model used, not a full account.' ] },
  ],
  examples: [
    { title: 'One clear winner', steps: [r`Let $q = (1, 0)$, with keys $k_1 = (4, 0)$ and $k_2 = (0, 4)$, and values $v_1 = 10$ and $v_2 = 20$.`, r`The scores are $4$ and $0$.`, r`Softmax gives about $0.982$ and $0.018$.`, r`The output is $0.982 \times 10 + 0.018 \times 20 \approx 10.18$, almost entirely the first value.`] },
    { title: 'A real blend', steps: [r`Keep the keys and values, but let $q = (1, 1)$.`, r`Both scores are now $4$, so both weights are $0.5$.`, r`The output is $15$, which is neither value. Attention can produce something nobody in the room said.`] },
    { title: 'Values that are vectors', steps: [r`Let the weights be $(0.7, 0.2, 0.1)$, with values $(1, 0)$, $(0, 1)$ and $(1, 1)$.`, r`First entry: $0.7 + 0 + 0.1 = 0.8$. Second entry: $0 + 0.2 + 0.1 = 0.3$.`, r`The output is $(0.8, 0.3)$. Each entry is blended separately with the same weights.`] },
  ],
  problems: [
    { level: 1, ask: 'Which of queries, keys and values never affects the weights?', answer: 'The values. Weights come only from queries and keys.' },
    { level: 2, ask: r`The weights are $(0.25, 0.75)$ and the values are $8$ and $4$. What is the output?`, answer: r`$2 + 3 = 5$.` },
    { level: 3, ask: r`Every key is identical. What is the output, whatever the query?`, answer: 'All the scores are equal, so the weights are equal and the output is the plain average of the values.' },
    { level: 4, ask: 'Show that with values that are single numbers, the output can never be larger than the largest value.', answer: r`Each $v_i \le v_{\max}$ and each $\alpha_i \ge 0$, so $\sum \alpha_i v_i \le v_{\max}\sum \alpha_i = v_{\max}$.` },
    { level: 5, ask: 'You want to know whether a model really relied on a word that has a high attention weight. Design an experiment.', answer: 'One approach: remove or replace that word and measure the change in output, then do the same for words with low weights. If the high-weight word matters no more than the rest, the weight was a poor guide. A strong answer includes the comparison and repeats it over many sentences.' },
  ],
  practice: { goal: 'Build attention for one query in plain Python and reproduce the first two worked examples.',
    starter: `from math import exp

def attend(q, keys, values):
    ...  # score, weigh, blend. Return (weights, output)

keys = [[4, 0], [0, 4]]
values = [10, 20]
for q in ([1, 0], [1, 1]):
    w, out = attend(q, keys, values)
    print([round(x, 3) for x in w], round(out, 2))`,
    solution: `from math import exp

def attend(q, keys, values):
    scores = [sum(a * b for a, b in zip(q, k)) for k in keys]
    top = max(scores)
    es = [exp(s - top) for s in scores]
    weights = [e / sum(es) for e in es]
    return weights, sum(w * v for w, v in zip(weights, values))

keys = [[4, 0], [0, 4]]
values = [10, 20]
for q in ([1, 0], [1, 1]):
    w, out = attend(q, keys, values)
    print([round(x, 3) for x in w], round(out, 2))`, expected: '[0.982, 0.018] 10.18\n[0.5, 0.5] 15.0' },
  project: { goal: 'Make a tiny search engine that answers with a blend.', steps: ['Write six short facts and tag each with a hand-made key vector of four topics.', 'Give each fact a numeric value, such as a year or a price.', 'Write three queries as topic vectors and compute the attention output for each.', 'Multiply the scores by 0.1 and by 10, and record what changes.'], deliver: 'Your code, a table of weights for each query, and a note on the scaling.', judge: ['The weights add to one for every query.', 'You find a query where blending gives a misleading answer.', 'You explain that failure in terms of keys and values.'], extend: 'Let the keys differ from the topics and see whether you can still make every query work.' },
  reading: [
    { title: 'Attention Is All You Need, section 3.2.1', by: 'Vaswani et al., 2017', url: 'https://arxiv.org/abs/1706.03762', what: 'The first paragraph of 3.2 and equation 1. Skip the square root for now.', why: 'You can already read this part of the paper.' },
    { title: 'Neural Machine Translation by Jointly Learning to Align and Translate, section 3.1', by: 'Bahdanau, Cho and Bengio, 2014', url: 'https://arxiv.org/abs/1409.0473', what: 'How the context vector is built as a weighted sum.', why: 'It is the earlier paper that brought this idea to translation. Look for the same score, weigh, blend pattern.' },
    { title: 'The Annotated Transformer', by: 'Harvard NLP', url: 'https://nlp.seas.harvard.edu/annotated-transformer/', what: 'The attention section only.', why: 'It shows the same three steps as working PyTorch.' },
  ],
  research: [
    'Before the Transformer, attention was usually an add-on to recurrent translation models, letting the decoder look back at the source sentence. The 2017 paper’s claim was that you could drop the recurrence and keep only the attention.',
    'Researchers disagree about what the weights mean. Jain and Wallace argued that “Attention is not Explanation” (https://arxiv.org/abs/1902.10186). Wiegreffe and Pinter replied with “Attention is not not Explanation” (https://arxiv.org/abs/1908.04626), arguing that it depends on what you count as an explanation and how you test it.',
  ],
  gate: { note: 'Three right in a row. This is the heart of the paper, so take your time.', revisit: ['dot', 'softmax'], make(g) {
    if (g() < 0.5) {
      const w = pick(g, [[0.5, 0.3, 0.2], [0.7, 0.2, 0.1], [0.6, 0.2, 0.2], [0.1, 0.8, 0.1]] as const), v = [0, 1, 2].map(() => int(g, -4, 10) * 5)
      const answer = +w.reduce((s, x, i) => s + x * v[i]!, 0).toFixed(4)
      return { ask: r`The attention weights are $(${w.join(', ')})$ and the values are $${v.join('$, $')}$. What is the output?`, answer, tolerance: 0.011, because: r`Blend: ${w.map((x, i) => `$${x} \\times ${v[i]}$`).join(' plus ')}, which is $${answer}$.`, check: { kind: 'blend', nums: [...w, ...v] } }
    }
    const q = [int(g, 1, 3), int(g, 1, 3)], k = [int(g, 0, 4), int(g, 0, 4)], s = q[0]! * k[0]! + q[1]! * k[1]!
    const v1 = int(g, 1, 9) * 2, v2 = int(g, 1, 9) * 2, k2 = [k[0]! + q[1]!, k[1]! - q[0]!], answer = (v1 + v2) / 2
    return { ask: r`Let $q = (${q.join(', ')})$, $k_1 = (${k.join(', ')})$ and $k_2 = (${k2.join(', ')})$, with values $v_1 = ${v1}$ and $v_2 = ${v2}$. What does attention output?`, answer, tolerance: 0.011, because: r`Both scores are $${s}$, so the weights are $0.5$ each and the output is $(${v1} + ${v2})/2 = ${answer}$.`, check: { kind: 'attend', nums: [...q, ...k, ...k2, v1, v2] } }
  } },
}
