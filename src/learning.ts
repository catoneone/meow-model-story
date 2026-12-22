import type { Game } from './game.ts'
import * as T from './training.ts'

// Stays with the weights. Capture training inputs before the first GPU month, so
// research, switching checkpoints and editing the teacher later cannot leak in.
export type Trace = {
  raw: number
  effective: number
  continued: number
  post: number
  instruction: number
  reasoning: number
  specialties: number[]
  methods: string[]
  refinement?: number
  transfer?: number
  imported?: boolean
}
type Shape = Pick<T.Plan, 'size' | 'activated'>
const blank = (): Trace => ({
  raw: 0,
  effective: 0,
  continued: 0,
  post: 0,
  instruction: 0,
  reasoning: 0,
  specialties: Array(6).fill(0),
  methods: [],
})
const recipe =
  'data filter tokenizer mix textbook diversity decontam warmup balance math gqa context rope synth'.split(
    ' ',
  )
const tuning =
  'sft dpo rlhf prefer rubric calibrate refuse principle critique consensus honesty rejection distill transfer trace'.split(
    ' ',
  )
const policy = 'verify grpo rl entropy math trace circuit'.split(' ')
const applied = new Set([...tuning, ...policy, 'base', 'context', 'rope', 'quant', 'mid', 'circuit'])
const bound = (x: number, l = 0, h = 1) => Math.min(h, Math.max(l, x))
const sat = (v: number) => 1 - Math.exp(-v)
const capacity = (p: Shape) => (p.activated ?? p.size) * (p.size / (p.activated ?? p.size)) ** 0.4
const coverage = (p: Shape, t: Trace) => bound(t.effective / (p.size * (p.activated ? 10 : 20)))
// A gameplay curve fitted around 7B and 70B dense runs on 2T tokens. Extra
// data yields diminishing returns. Large undertrained models have poor coverage.
export function foundation(p: Shape, t: Trace) {
  const n = capacity(p)
  const has = (k: string) => +t.methods.includes(k)
  const refined = t.refinement ?? 0
  const mix =
    0.1 * has('warmup') + 0.44 * refined + 0.08 * has('base') + 0.1 * has('balance') * Number(!!p.activated)
  const data = Math.max(0.1, t.effective)
  const logit =
    -0.86 +
    0.595 * Math.log(n / 7) +
    0.53 * Math.log(Math.min(20000, data) / 2000) +
    0.23 * Math.log(Math.max(1, data / 20000)) +
    mix
  const capacityLimit = bound(40 + 14 * refined + 7 * Math.log2(n / 3), 23, 70)
  const breadth = Math.min(capacityLimit, 70 / (1 + Math.exp(-logit))) * Math.pow(coverage(p, t), 0.44)
  return 25 + Math.min(breadth, t.transfer ?? 70)
}
type Training = Pick<T.Plan, 'route' | 'focus' | 'tokens' | 'size' | 'activated'>
function step(p: Training, amount: number, parent?: Trace, teacher?: Shape, methods: string[] = []): Trace {
  const t = parent ? structuredClone(parent) : blank()
  const focus = p.focus || 0
  const fit = bound(Math.sqrt(amount / T.dataTarget({ ...p, cards: 1 })), 0, 1.35)
  if (!p.route) {
    t.raw = p.tokens
    t.effective = amount
    if (!p.tokens) {
      t.imported = true
      t.effective = 1000
    }
  } else if (p.route === 1) {
    t.continued += p.tokens
    const add = amount * (focus ? 0.55 : 0.93)
    t.effective += add
    if (t.transfer !== undefined) t.transfer = Math.min(70, t.transfer + 8 * Math.log1p(add / (20 * p.size)))
  } else if (p.route === 2 && parent && teacher) {
    // A student inherits only transferable knowledge. Repeated self-distillation
    // cannot manufacture a stronger teacher or more foundation data.
    const retained = bound(0.45 + 0.31 * fit + 0.08 * Number(methods.includes('transfer')), 0.45, 0.95)
    const limit = (foundation(teacher, parent) - 25) * retained
    t.raw = 0
    t.effective = Math.min(
      parent.effective,
      Math.max(1, amount) *
        (140 + Number(methods.includes('transfer')) * 110 + Number(methods.includes('trace')) * 100),
    )
    t.continued = t.post = 0
    t.transfer = limit
    t.imported = false
    t.instruction *= retained
    t.reasoning *= retained
    t.specialties = t.specialties.map((x) => x * retained)
  }
  if (p.route >= 2) t.post += p.tokens
  if (p.route === 2 || p.route === 4) t.instruction += fit * (p.route === 2 ? 0.63 : 1)
  if (p.route === 3) t.reasoning += fit
  if (focus) {
    const boost = [1, 1.1, 0.7, 0.82, 0.5][p.route] * fit
    t.specialties = t.specialties.map((old, i) =>
      i === focus - 1 ? old + boost : old * (methods.includes('replay') ? 0.97 : 0.84),
    )
  }
  t.methods = [...new Set([...t.methods, ...methods])]
  return t
}
export function history(s: Game, run: T.RunRecord): Trace {
  if (run.trace) return run.trace
  // Old save data has real volumes and parent IDs but no contemporaneous tech list.
  const chain: T.RunRecord[] = []
  let r: T.RunRecord | undefined = run
  while (r && !r.trace && !chain.includes(r)) {
    chain.push(r)
    const id: number | undefined = r.source
    r = r.route ? s.archive.find((m) => m.id === id) : undefined
  }
  let value = r?.trace
  for (const item of chain.reverse()) {
    value = step(item, item.tokens, value, r)
    r = item
  }
  return value ?? blank()
}
export function capture(s: Game, p: T.Plan) {
  const parent = T.sourceModel(s, p)
  const pool =
    p.route === 0 ? recipe : p.route === 1 ? [...recipe, 'mid', 'replay'] : p.route === 3 ? policy : tuning
  const result = step(
    p,
    T.effective(s, p),
    parent ? history(s, parent) : undefined,
    parent,
    pool.filter((k) => !!s.tech[k]),
  )
  result.refinement = T.refinement(s, p)
  return result
}
export function applyTrial(s: Game, key: string, run = T.current(s)) {
  if (!run || !applied.has(key)) return
  const t = (run.trace ??= history(s, run))
  if (!t.methods.includes(key)) t.methods.push(key)
  if (key === 'sft') t.instruction += 0.28
  if (key === 'rl' || key === 'grpo') t.reasoning += 0.25
}
export const tools = ['agent', 'memory', 'swarm', 'planner', 'repair', 'loop']
export function measure(s: Game, run: T.RunRecord, key: string) {
  const t = history(s, run)
  const has = (k: string) => +t.methods.includes(k)
  const strength = (foundation(run, t) - 25) / 70
  const trained = Math.sqrt(strength)
  const inst = sat(t.instruction)
  const reasoning = sat(t.reasoning)
  const [dialog, code, math, science, writing, long] = t.specialties.map(sat)
  const aligned = sat(
    0.24 *
      [
        'dpo',
        'rlhf',
        'rubric',
        'prefer',
        'calibrate',
        'refuse',
        'critique',
        'honesty',
        'consensus',
        'principle',
      ].reduce((n, k) => n + has(k), 0),
  )
  const stem = has('math')
  const verified = (t.refinement ?? 0) * Number(t.methods.includes('synth') && (t.refinement ?? 0) >= 0.5)
  const solve =
    reasoning * (12 + 4 * has('verify') + 3 * has('entropy') + 2 * has('rl') + 2 * has('grpo')) +
    has('trace') * 3
  const tuning = inst * (1 + 0.15 * has('rejection'))
  const dev =
    54 * strength +
    34 * strength ** 3 +
    trained * (code * 23 + stem * 5 + tuning * 8 + solve * 0.45 + verified * 9)
  const raw: Record<string, number> = {
    mmlu:
      25 + 70 * strength + trained * (science * 3.4 + math * 1.4 + tuning * 1.8 + solve * 0.09 + stem * 0.55),
    code: dev,
    math:
      19 * strength +
      70 * strength ** 2 +
      trained * (solve + math * 25 + stem * 6 + tuning * 5 + verified * 11),
    gpqa:
      25 +
      54 * strength ** 3 +
      trained * (science * 13 + math * 3 + solve * 0.43 + has('verify') * 1.7 + has('circuit') * 3),
    chat: 9 + 53 * strength + trained * (tuning * 22 + aligned * 14 + dialog * 14 + writing * 8),
    ifeval: 4 + 43 * strength + trained * (tuning * 36 + aligned * 18 + dialog * 13 + writing * 8),
    long:
      (12 + 54 * strength + trained * (long * 20 + tuning * 8)) *
      (0.52 + 0.25 * has('context') + 0.18 * has('rope') + 0.05 * has('gqa')),
    swe:
      Math.max(0, (dev - 30) * 0.64) +
      Math.max(0, (dev - 36) / 60) * tools.reduce((n, k) => n + (s.tech[k] ? 6 : 0), 0),
  }
  const score = bound(
    raw[key] - (has('quant') ? 0.35 * trained : 0),
    key === 'mmlu' || key === 'gpqa' ? 25 : 0,
    99.8,
  )
  if (key === 'chat') return Math.max(1, Math.round(score * 10) / 100)
  return Math.round((key === 'code' ? Math.round(score * 1.64) / 1.64 : score) * 10) / 10
}
