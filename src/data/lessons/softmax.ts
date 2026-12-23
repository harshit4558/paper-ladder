import { int, pick } from '../../engine/rng'
import type { Lesson } from './types'
const r = String.raw
export const softmax: Lesson = {
  id: 'softmax', minutes: 30, widget: 'softmax',
  objectives: ['Turn a list of scores into weights with softmax, by hand.', 'Explain why only the gaps between scores matter.', 'Predict what multiplying the scores does, and why very large scores stop learning.'],
  recall: [{ concept: 'probability', text: 'A probability distribution is a set of numbers, none negative, that add to one.' }],
  theory: [
    { heading: 'The problem', body: [
      'Three films have match scores of 2, 1 and −1. You have one evening and want to split your attention between them. You need shares: none negative, all adding to one, with better scores getting more.',
      r`Dividing each score by the total is the obvious idea, and it breaks. The total is 2, so the last film would get $-1/2$ of your evening. Scores can be negative, and shares can’t.` ] },
    { heading: 'Make it positive, then share it out', body: [
      r`The exponential $e^x$ fixes this. It is positive for every $x$, and it always rises, so the order is kept. Apply it to each score, then divide by the total: $$\text{softmax}(x)_i = \frac{e^{x_i}}{\sum_j e^{x_j}}$$`,
      r`For our films, $e^2 \approx 7.39$, $e^1 \approx 2.72$ and $e^{-1} \approx 0.37$. They add to $10.48$, so the shares are about $0.71$, $0.26$ and $0.04$.`,
      'Other functions are positive and rising too. The exponential is special because of the next property.' ] },
    { heading: 'Only the gaps matter', body: [
      r`Compare two of the weights. The total cancels, leaving $$\frac{p_i}{p_j} = \frac{e^{x_i}}{e^{x_j}} = e^{x_i - x_j}$$`,
      r`So a lead of 1 always means about $2.72$ times the weight, whether the scores are 2 and 1 or 102 and 101. Adding the same number to every score changes nothing.` ] },
    { heading: 'Turning up the contrast', body: [
      r`Multiplying the scores is different, because it stretches the gaps. Scores of $2, 1, -1$ give a top share of $0.71$. Multiply them by 5 and the top share passes $0.99$. Shrink them towards zero and the shares even out.`,
      'So softmax is a soft version of “pick the biggest”. Small gaps give a blend. Huge gaps give a winner that takes nearly everything.' ] },
    { heading: 'Why huge scores stop learning', body: [
      r`Networks learn by nudging. The slope of a weight with respect to its own score is $$\frac{\partial p_i}{\partial x_i} = p_i(1 - p_i)$$`,
      r`At $p = 0.5$ the slope is $0.25$, its largest value. At $p = 0.999$ it is about $0.001$. When one option has already won, changing the scores barely changes anything, so there is almost no signal to learn from.`,
      'This is the problem the Transformer paper worries about, and it is why the scores get divided before the softmax.' ] },
  ],
  examples: [
    { title: 'Two equal scores', steps: [r`Take scores $(3, 3)$. Both exponentials are $e^3$.`, r`Each weight is $e^3 / (2e^3) = 0.5$. We never needed the value of $e^3$.`] },
    { title: 'Using logs to stay exact', steps: [r`Take scores $(\ln 6, \ln 3, \ln 1)$. Since $e^{\ln a} = a$, the exponentials are 6, 3 and 1.`, r`They add to 10, so the weights are $0.6$, $0.3$ and $0.1$.`, 'A score behaves like the logarithm of a share, before the shares are scaled to add to one.'] },
    { title: 'Avoiding a crash', steps: [r`A computer can’t hold $e^{1000}$, so scores of $(1000, 999)$ overflow.`, r`Only gaps matter, so subtract the largest score first: $(0, -1)$.`, r`Now $e^0 = 1$ and $e^{-1} \approx 0.368$, giving weights of about $0.731$ and $0.269$. Real libraries use this trick.`] },
  ],
  problems: [
    { level: 1, ask: r`Find the softmax of $(0, 0, 0, 0)$.`, answer: r`Every weight is $1/4$.` },
    { level: 2, ask: r`Find the softmax of $(\ln 3, 0)$.`, answer: r`The exponentials are 3 and 1, so the weights are $0.75$ and $0.25$.` },
    { level: 3, ask: r`One option has 9 times the weight of another. What is the gap between their scores?`, answer: r`$e^{\text{gap}} = 9$, so the gap is $\ln 9 \approx 2.20$.` },
    { level: 4, ask: r`Derive $\partial p_i / \partial x_i = p_i(1 - p_i)$.`, answer: r`Let $S = \sum_j e^{x_j}$. The quotient rule gives $\frac{e^{x_i}S - e^{x_i}e^{x_i}}{S^2} = p_i - p_i^2 = p_i(1-p_i)$.` },
    { level: 5, ask: 'A classifier reports 0.99 for its top choice. Give two reasons not to read this as a 99% chance of being right, and suggest a check.', answer: 'Softmax always produces shares, even for nonsense input, and training can push scores too far apart. Check calibration: gather many predictions near 0.99 and see how often they are right.' },
  ],
  practice: { goal: 'Write a softmax that survives huge scores, then show how scaling changes the contrast.',
    starter: `from math import exp

def softmax(xs):
    ...  # subtract the largest score first

print([round(p, 3) for p in softmax([1000, 999])])
for scale in (0.1, 1, 5):
    print(scale, [round(p, 3) for p in softmax([scale * x for x in (2, 1, -1)])])`,
    solution: `from math import exp

def softmax(xs):
    top = max(xs)
    es = [exp(x - top) for x in xs]
    total = sum(es)
    return [e / total for e in es]

print([round(p, 3) for p in softmax([1000, 999])])
for scale in (0.1, 1, 5):
    print(scale, [round(p, 3) for p in softmax([scale * x for x in (2, 1, -1)])])`, expected: '[0.731, 0.269]\n0.1 [0.378, 0.342, 0.28]\n1 [0.705, 0.259, 0.035]\n5 [0.993, 0.007, 0.0]' },
  project: { goal: 'Show when softmax stops passing on a learning signal.', steps: ['Fix the scores at 2, 1 and −1, and multiply them by scales from 0.1 to 10.', 'At each scale, record the top weight and its slope, p(1 − p).', 'Estimate the same slope by nudging the top score by 0.001 and measuring the change.', 'Plot both slopes against the scale.'], deliver: 'One chart with both curves, and three sentences on what it shows.', judge: ['The nudged slope closely matches the formula.', 'You name the scale where the slope falls below 0.01.', 'You connect the result to dividing scores in attention.'], extend: 'Repeat it with 50 scores instead of 3.' },
  reading: [
    { title: 'Deep Learning, section 6.2.2.3', by: 'Goodfellow, Bengio and Courville, 2016', url: 'https://www.deeplearningbook.org/contents/mlp.html', what: 'Softmax units for multinoulli output distributions.', why: 'It covers saturation and why softmax pairs well with a log-based loss.' },
    { title: 'Deep Learning, section 4.1', by: 'Goodfellow, Bengio and Courville, 2016', url: 'https://www.deeplearningbook.org/contents/numerical.html', what: 'Overflow and underflow.', why: 'It explains the subtract-the-largest trick.' },
  ],
  research: [
    'Hinton, Vinyals and Dean divided scores by a “temperature” before the softmax to soften a large model’s answers, so a small model could learn from them (https://arxiv.org/abs/1503.02531). It is the same contrast control you just used.',
    'Guo and colleagues found that many modern networks were overconfident, and that a single temperature often helped a lot (https://arxiv.org/abs/1706.04599). So a softmax output is a set of shares, and whether it is a trustworthy probability has to be tested.',
  ],
  gate: { note: 'Three right in a row. Decimals to two places are fine.', revisit: ['probability'], make(g) {
    if (g() < 0.35) {
      const p = pick(g, [0.5, 0.8, 0.9, 0.2, 0.6] as const), answer = +(p * (1 - p)).toFixed(4)
      return { ask: r`A softmax weight is $p = ${p}$. What is the slope of that weight with respect to its own score?`, answer, tolerance: 0.006, because: r`$p(1-p) = ${p} \times ${+(1 - p).toFixed(2)} = ${answer}$.`, check: { kind: 'slope', nums: [p] } }
    }
    const total = pick(g, [10, 20] as const), a = int(g, 2, total / 2), b = int(g, 1, total - a - 1), c = total - a - b, add = pick(g, [0, 0, 5, 100] as const)
    const s = (n: number) => (add ? r`${add} + \ln ${n}` : r`\ln ${n}`)
    return { ask: r`The scores are $(${s(a)},\; ${s(b)},\; ${s(c)})$. What weight does softmax give the first one?`, answer: a / total, tolerance: 0.006, because: r`${add ? `Adding ${add} to every score changes nothing. ` : ''}The exponentials are in the ratio ${a} : ${b} : ${c}, which adds to ${total}. So the weight is $${a}/${total} = ${a / total}$.`, check: { kind: 'softmax', nums: [add, a, b, c] } }
  } },
}
