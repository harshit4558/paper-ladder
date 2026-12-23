/** A stand-in for the Claude API: same addresses, same streaming format, hand-written answers. No real request is made. */
const q = (ask, right, ...wrong) => ({ ask, right, wrong, because: `The answer is ${right}.` })
const c = (id, title, needs, question) => ({ id, title, formula: title.toLowerCase().slice(0, 22), line: `${title} in one line, with $x + 1$.`, needs: needs.map(n => ({ id: n, why: `It builds on ${n}.` })), inPaper: 'Section 3 uses it.', question })
export const draft = {
  paper: { readable: true, problem: '', title: 'Deep Residual Learning for Image Recognition', authors: 'He and three co-authors', year: 2015 },
  concepts: [
    c('vectors', 'Vectors', [], q('What is the length of $(3, 4)$?', '5', '7', '12', '25')),
    c('gradients', 'Gradients', [], q('What is the slope of $x^2$ at 3?', '6', '9', '3', '2')),
    c('Convolution', 'Convolution', ['vectors', 'nowhere'], q('A 3 by 3 filter has how many weights?', '9', '3', '6', '27')),
    c('layers', 'Network layers', ['convolution'], q('Two linear layers with nothing between them act like what?', 'One linear layer', 'A deeper network', 'A softmax', 'A pooling layer')),
    c('backprop', 'Backpropagation', ['layers', 'gradients'], q('Which rule does it apply?', 'The chain rule', 'The product rule only', 'Bayes’ rule', 'The sine rule')),
    c('degradation', 'The degradation problem', ['backprop', 'vectors'], q('AMBIGUOUS: what goes up?', 'Training error', 'Validation error', 'Both errors', 'Depth')),
    c('residual', 'Residual blocks', ['degradation'], q('If $F(x) = 0$, what does $F(x) + x$ give?', 'x', '0', '2x', '1')),
  ],
  sections: [1, 2, 3, 4].map(n => ({ n: String(n), title: ['Introduction', 'Related work', 'Residual learning', 'Experiments'][n - 1], needs: n === 3 ? ['residual', 'convolution'] : ['backprop'], plain: 'Our own words about this section.', look: 'The key figure.' })),
}
const lesson = {
  minutes: 25, objectives: ['Do one thing.', 'Do another.', 'Explain $x^2$.'], recall: [],
  theory: ['Start simple', 'The picture', 'Why it is true', 'Where it misleads'].map(heading => ({ heading, body: ['A paragraph with $a + b$ and a bad link https://example.com/x here.', 'A broken formula $\\frac{1$ stays readable.'] })),
  examples: [1, 2, 3].map(n => ({ title: `Example ${n}`, steps: ['First.', 'Then $1 + 1 = 2$.'] })),
  problems: [1, 2, 3, 4, 5].map(level => ({ level, ask: `Problem ${level}`, answer: 'An answer.' })),
  practice: { goal: 'Print a number.', starter: '...', solution: 'print(1)', expected: '1' },
  project: { goal: 'Build it.', steps: ['Start.'], deliver: 'A page.', judge: ['It works.'], extend: 'More.' },
  reading: [{ title: 'A Book', by: 'An Author', what: 'Chapter 1.', why: 'Clear.' }], research: ['The paper uses it.'],
  bank: [...[1, 2, 3, 4, 5, 6, 7].map(n => ({ ask: `What is $${n} + ${n}$?`, answer: String(2 * n), wrong: [], because: 'Add them.' })), ...[1, 2, 3, 4].map(n => ({ ask: `Pick the double of ${n}.`, answer: `It is ${2 * n}`, wrong: [`It is ${2 * n + 1}`, `It is ${2 * n + 2}`, `It is ${2 * n + 3}`], because: 'Double it.' })), { ask: 'WRONG KEY: what is $1 + 1$?', answer: '3', wrong: [], because: 'It is not.' }],
}
export const fixed = q('As layers are added to a plain network, which error rises on data it was trained on?', 'Training error', 'Test error only', 'Neither error', 'Label error')
const letterOf = (options, right) => Object.entries(options).find(([, x]) => x === right)?.[0] ?? 'NONE'
export function answer(body, calls) {
  const props = body.output_config.format.schema.properties, last = body.messages[0].content.at(-1).text
  const kind = props.concepts ? 'map' : props.links ? 'review' : props.questions ? 'rewrite' : props.bank ? 'lesson' : 'solve'
  calls?.push(kind)
  if (kind === 'map') return draft
  if (kind === 'lesson') return lesson
  if (kind === 'rewrite') return { questions: JSON.parse(last).map(x => ({ id: x.id, ...fixed })) }
  if (kind === 'review') { const d = JSON.parse(last), key = new Map([...draft.concepts.map(x => x.question), fixed].map(x => [x.ask, x.right])); return { answers: d.questions.map(x => ({ id: x.id, choice: x.ask.startsWith('AMBIGUOUS') ? 'NONE' : letterOf(x.options, key.get(x.ask)) })), links: d.links.map(l => ({ from: l.from, to: l.to, verdict: l.from === 'vectors' && l.to === 'degradation' ? 'wrong' : 'needed' })) } }
  return { answers: JSON.parse(last).map(x => { const [a] = x.ask.match(/\d+/) ?? ['1']; return { n: x.n, answer: x.options ? letterOf(x.options, `It is ${2 * a}`) : String(2 * a) } }) }
}
/** Turns a request into a response, streaming the JSON in small pieces like the real thing. */
export function respond(url, body, { calls, stop = 'end_turn', tokens = 30_000, reply } = {}) {
  if (url.includes('count_tokens')) return { type: 'application/json', body: JSON.stringify({ input_tokens: tokens }) }
  const text = JSON.stringify(reply ?? answer(body, calls)), ev = x => `event: ${x.type}\ndata: ${JSON.stringify(x)}\n\n`, bits = text.match(/[\s\S]{1,400}/g)
  return { type: 'text/event-stream', body: [
    ev({ type: 'message_start', message: { id: 'msg_fake', type: 'message', role: 'assistant', model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: tokens, output_tokens: 1 } } }),
    ev({ type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }), ...bits.map(b => ev({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: b } })),
    ev({ type: 'content_block_stop', index: 0 }), ev({ type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: Math.min(10_000, body.max_tokens) } }), ev({ type: 'message_stop' })].join('') }
}
