import { int, pick } from '../../engine/rng'
import type { Lesson } from './types'
const r = String.raw
export const probability: Lesson = {
  id: 'probability', minutes: 30, widget: 'spread',
  objectives: ['Check whether a list of numbers is a probability distribution.', 'Compute an average and a variance by hand.', r`Explain why adding $n$ independent things makes the spread grow like $\sqrt n$.`],
  recall: [],
  theory: [
    { heading: 'Sharing out certainty', body: [
      'You’re certain that something will happen tomorrow. It will rain, or be dry, or snow. Think of that certainty as one whole pie to share between the outcomes.',
      'Say 0.6 dry, 0.3 rain and 0.1 snow. No slice is negative and together they make 1. That’s all a **probability distribution** is.',
      'The Transformer uses distributions in two ways: to say which word probably comes next, and to share out attention between words.' ] },
    { heading: 'The average you’d expect', body: [
      r`A game pays £10 with probability 0.2 and nothing otherwise. Play it many times and you’d average £2 a go. That long-run average is the **expected value**: $$E[X] = \sum_x p(x)\,x$$`,
      'Each outcome counts in proportion to its probability. It’s a weighted average, and attention will turn out to be exactly the same calculation.' ] },
    { heading: 'How spread out is it?', body: [
      'Two buses both average 10 minutes. One always takes 9 to 11. The other takes 2 or 18. You’d plan very differently for them, so an average isn’t enough.',
      r`**Variance** measures the spread. Take each value’s distance from the average, square it, and average that: $$\text{Var}(X) = E\big[(X - \mu)^2\big]$$ Squaring stops the ups and downs from cancelling.`,
      r`Its units are squared, such as square minutes, so we often take the square root. That’s the **standard deviation**, and it’s back in ordinary minutes.` ] },
    { heading: 'Adding up independent things', body: [
      r`Take steps at random: +1 or −1, by coin flip. One step has mean 0 and variance 1. After $n$ independent steps the variances have added up, so the total has variance $n$ and standard deviation $\sqrt n$.`,
      r`Why not $n$? Because steps in opposite directions partly cancel. After 100 steps you’re typically about 10 away from the start, not 100.`,
      r`Keep this one. A dot product of two vectors with 64 entries is a sum of 64 products, so it spreads out in the same way. It’s the whole reason for the $\sqrt{d_k}$ in the paper.` ] },
  ],
  examples: [
    { title: 'An average', steps: [r`Take values $0, 1, 2$ with probabilities $0.5, 0.3, 0.2$.`, r`Check: they add to 1.`, r`$E[X] = 0 + 0.3 + 0.4 = 0.7$. You can never roll 0.7, and that’s fine, since it’s a long-run average.`] },
    { title: 'A variance', steps: [r`Take the slow bus: 2 or 18 minutes, each with probability $0.5$. The mean is $10$.`, r`The distances from the mean are $-8$ and $8$. Squared, both are $64$.`, r`The variance is $64$, so the standard deviation is $8$ minutes.`] },
    { title: 'A product of two random numbers', steps: [r`Let $q$ and $k$ be independent, each with mean 0 and variance 1.`, r`The mean of $qk$ is $E[q]E[k] = 0$.`, r`With mean 0, the variance is $E[(qk)^2] = E[q^2]E[k^2] = 1 \times 1 = 1$.`, r`So a sum of $d_k$ such products has variance $d_k$. That’s the footnote in the Transformer paper.`] },
  ],
  problems: [
    { level: 1, ask: r`Is $(0.5, 0.7, -0.2)$ a probability distribution?`, answer: 'No. It adds to 1, but one entry is negative.' },
    { level: 2, ask: r`A fair coin pays 4 for heads and 0 for tails. Find the mean and variance.`, answer: r`The mean is 2. Both outcomes are 2 away, so the variance is 4.` },
    { level: 3, ask: r`Show that $\text{Var}(X) = E[X^2] - E[X]^2$.`, answer: r`Expand $(X - \mu)^2 = X^2 - 2\mu X + \mu^2$. Taking averages gives $E[X^2] - 2\mu^2 + \mu^2 = E[X^2] - \mu^2$.` },
    { level: 4, ask: r`$X$ has variance 1. Compare the variance of $X + X$ with the variance of $X + Y$, where $Y$ is an independent copy.`, answer: r`$X + X = 2X$ has variance 4, because nothing can cancel. $X + Y$ has variance 2. Independence is doing real work.` },
    { level: 5, ask: 'A trading rule makes money in 6 of 10 tests. Is that evidence it works? Describe how you’d decide.', answer: 'A fair coin gives 6 or more heads out of 10 about 38% of the time, so this is weak evidence. Say how many rules you tried, compare with random rules, and test on new data chosen before looking.' },
  ],
  practice: { goal: r`Simulate random walks and check that the spread grows like the square root of the number of steps.`,
    starter: `from random import Random
from math import sqrt

rng = Random(1)

def walk(n):
    ...  # add up n steps of +1 or -1

def spread(xs):
    ...  # the standard deviation

for n in (4, 16, 64):
    s = spread([walk(n) for _ in range(20000)])
    print(n, "close" if abs(s - sqrt(n)) < 0.03 * sqrt(n) else "far")`,
    solution: `from random import Random
from math import sqrt

rng = Random(1)

def walk(n):
    return sum(rng.choice((-1, 1)) for _ in range(n))

def spread(xs):
    mean = sum(xs) / len(xs)
    return sqrt(sum((x - mean) ** 2 for x in xs) / len(xs))

for n in (4, 16, 64):
    s = spread([walk(n) for _ in range(20000)])
    print(n, "close" if abs(s - sqrt(n)) < 0.03 * sqrt(n) else "far")`, expected: '4 close\n16 close\n64 close' },
  project: { goal: 'Test the paper’s footnote yourself.', steps: ['Make random vectors q and k with independent entries, mean 0 and variance 1.', 'Compute their dot product 10,000 times for sizes 4, 16, 64 and 256.', 'Record the standard deviation at each size.', 'Divide each dot product by the square root of the size and measure again.'], deliver: 'A table with both columns, and a short explanation.', judge: ['The first column grows like the square root of the size.', 'The second column stays near 1.', 'You say what would change if the entries weren’t independent.'], extend: 'Make the entries of k copies of each other and see the rule fail.' },
  reading: [
    { title: 'Mathematics for Machine Learning, sections 6.2 to 6.4', by: 'Deisenroth, Faisal and Ong, 2020', url: 'https://mml-book.github.io/', what: 'Discrete probabilities, then means, variances and independence.', why: 'It proves the variance rules you used here.' },
    { title: 'Attention Is All You Need, footnote in section 3.2.1', by: 'Vaswani et al., 2017', url: 'https://arxiv.org/abs/1706.03762', what: 'The single footnote about the mean and variance of the dot product.', why: 'You can now follow every word of it.' },
  ],
  research: [
    'The same variance argument is used to choose starting weights. If each layer makes its signal a little bigger or smaller, a deep network explodes or fades out, so the starting spread is picked to keep it steady.',
    'It’s an argument about the start of training. Once a model has learned, its entries are no longer independent, so the footnote is a motivation and not a guarantee. The paper itself says “we suspect”.',
  ],
  gate: { note: 'Three right in a row.', revisit: ['probability'], make(g) {
    const t = g()
    if (t < 0.35) {
      const n = pick(g, [4, 9, 16, 25, 36, 49, 64, 81, 100] as const), v = pick(g, [1, 4] as const), answer = Math.sqrt(n * v)
      return { ask: r`You add ${n} independent numbers, each with variance ${v}. What is the **standard deviation** of the total?`, answer, tolerance: 0.001, because: r`The variances add to $${n * v}$, and $\sqrt{${n * v}} = ${answer}$.`, check: { kind: 'sum', nums: [n, v] } }
    }
    if (t < 0.7) {
      const m = int(g, -3, 12), d = int(g, 1, 9)
      return { ask: r`$X$ is $${m - d}$ or $${m + d}$, each with probability $0.5$. What is its **variance**?`, answer: d * d, tolerance: 0.001, because: r`The mean is $${m}$ and both values are ${d} away, so the variance is $${d}^2 = ${d * d}$.`, check: { kind: 'variance', nums: [m - d, m + d] } }
    }
    const p = pick(g, [[0.5, 0.3, 0.2], [0.6, 0.3, 0.1], [0.2, 0.2, 0.6]] as const), x = [0, 1, 2].map(() => int(g, 0, 10)), answer = +p.reduce((s, q, i) => s + q * x[i]!, 0).toFixed(4)
    return { ask: r`$X$ takes the values $${x.join('$, $')}$ with probabilities $${p.join('$, $')}$. What is its expected value?`, answer, tolerance: 0.011, because: r`Weight each value by its probability: ${p.map((q, i) => `$${q} \\times ${x[i]}$`).join(' plus ')}, which is $${answer}$.`, check: { kind: 'blend', nums: [...p, ...x] } }
  } },
}
