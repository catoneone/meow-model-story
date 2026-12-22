import { tech, responses, type Issue } from './content.ts'
import * as D from './departments.ts'
import * as T from './training.ts'
import { deptFor } from './world.ts'
import type { Game, Study } from './game.ts'

export type Funding = { staff: number; hours: number }
const technologies = new Map(tech.map((t) => [t.key, t]))

// Recommendations are people. Saved assignments use half-person increments.
const recommended: Record<string, number> = {
  data: 0.5,
  base: 2,
  '14b': 6,
  math: 1,
  context: 1,
  domain: 1,
  sft: 0.5,
  rlhf: 6,
  distill: 2,
  trace: 8,
  rl: 12,
  grpo: 16,
  dpo: 3,
  eval: 0.5,
  quant: 0.5,
  route: 4,
  cache: 1,
  rights: 0.5,
  corpus: 1,
  filter: 0.5,
  synth: 6,
  repo: 0.5,
  runner: 0.5,
  agent: 1,
  loop: 12,
  checkpoint: 0.5,
  mesh: 2,
  tokenizer: 0.5,
  moe: 24,
  flash: 1,
  zero: 1,
  spec: 8,
  rag: 0.5,
  sdk: 0.5,
  feedback: 0.5,
  enterprise: 6,
  support: 2,
  audit: 1,
  guard: 1,
  swarm: 32,
  mid: 3,
  reward: 6,
  veto: 12,
  council: 16,
  redteam: 24,
  interpret: 32,
  autolab: 64,
  rsi: 120,
  ocr: 0.5,
  mix: 1,
  bf16: 0.5,
  overlap: 6,
  pack: 0.5,
  rope: 2,
  lora: 0.5,
  verify: 5,
  pilot: 0.5,
  mcp: 2,
  memory: 3,
  permit: 2,
  paged: 1,
  batch: 2,
  vision: 12,
  ablate: 48,
  rubric: 1,
  prefer: 2,
  calibrate: 1,
  refuse: 2,
  principle: 4,
  critique: 6,
  consensus: 5,
  honesty: 6,
  monitor: 4,
  canary: 3,
  circuit: 24,
  oversight: 80,
  textbook: 1,
  diversity: 2,
  decontam: 2,
  replay: 4,
  gqa: 3,
  balance: 12,
  warmup: 0.5,
  rejection: 3,
  transfer: 6,
  entropy: 10,
  pipeline: 4,
  tensor: 4,
  expert: 16,
  kvpress: 4,
  split: 10,
  planner: 6,
  repair: 12,
  rerank: 2,
  grounding: 3,
  replicate: 8,
}
export function labWork(t: (typeof tech)[number]) {
  const d =
    t.lab?.[0] ??
    (t.stage === 1 || t.stage === 6 ? 0 : t.stage === 7 || ['cache', 'spec', 'route'].includes(t.key) ? 2 : 1)
  return { d, n: (recommended[t.key] ?? 1) * 2 }
}
const duration: Record<string, number> = {
  rsi: 8,
  autolab: 5,
  replicate: 5,
  ablate: 5,
  oversight: 5,
  interpret: 4,
  circuit: 4,
  swarm: 4,
  moe: 4,
  grpo: 4,
  expert: 4,
  rl: 3,
  rlhf: 3,
  agent: 3,
  mesh: 3,
  loop: 3,
  enterprise: 3,
  base: 3,
  '14b': 2,
  mid: 2,
  warmup: 2,
  distill: 2,
  guard: 2,
  audit: 1,
  zero: 2,
  flash: 2,
  dpo: 2,
}
export function needs(s: Game, key: string) {
  if (key.startsWith('fix-')) {
    const index = Number(key.slice(-1)),
      r = responses[key.slice(4, -1) as Issue].steps[index]
    return { d: r[3], n: 1, months: index + 1, hours: Math.ceil((r[2] * 4) / T.speed(s) / (index + 1)) }
  }
  const t = technologies.get(key)!
  const { d, n } = labWork(t)
  const difficulty = t.lab?.[1] ?? Math.min(n, 3)
  const months =
    duration[key] ??
    (t.hours >= 1800 ? 4 : t.hours >= 600 || difficulty >= 3 ? 3 : t.hours >= 200 || difficulty >= 2 ? 2 : 1)
  const factor =
    [1, 1.15, 1.5][T.severity(s, 'ascend')] *
    [1, 1.15, 1.35][T.severity(s, 'power')] *
    (T.severity(s, 'tools') === 1 ? 1.15 : 1)
  return { d, n, months, hours: Math.ceil((t.hours * 4 * factor) / T.speed(s) / months) }
}
export const studyFor = (s: Game, key: string) => s.studies?.find((job) => job.key === key)
export function limits(s: Game, key: string) {
  const ref = needs(s, key),
    current = studyFor(s, key)
  const available = D.staffing(s, ref.d)
  const staff = Math.floor(available.left) + (current?.staff ?? 0)
  const hours = Math.max(0, Math.min(T.free(s) + (current?.hours ?? 0), ref.hours * 3))
  return {
    ref,
    staff,
    hours,
    defaultPlan: { staff: Math.min(staff, ref.n), hours: Math.min(hours, ref.hours) },
  }
}
export function valid(s: Game, key: string, f: Funding) {
  const m = limits(s, key)
  return (
    Number.isInteger(f.staff) &&
    Number.isInteger(f.hours) &&
    f.staff >= 1 &&
    f.staff <= m.staff &&
    f.hours >= Number(m.ref.hours > 0) &&
    f.hours <= m.hours
  )
}
export function experimentBoost(s: Game, key: string) {
  return s.labScores?.[key] ?? (s.practiced?.includes(key) ? 40 : s.trials?.includes(key) ? 25 : 0)
}
export function estimate(
  s: Game,
  key: string,
  f: Funding,
  previewEfficiency?: number,
  previewManager?: number,
) {
  const ref = needs(s, key)
  const lead = D.leader(s, ref.d)
  const efficiency = previewEfficiency ?? lead.efficiency
  const progress = studyFor(s, key)?.progress ?? 0
  const bonus = experimentBoost(s, key)
  const ratio = f.staff / ref.n
  const manager = previewManager ?? lead.person?.skills[1] ?? s.life.roster[0].skills[1]
  const ceiling = 0.7 + manager / 300 + (s.levels[ref.d] - 1) * 0.055
  const peopleRate = ratio <= 1 ? ratio ** 0.72 : 1 + ceiling * (1 - Math.exp((-0.7 * (ratio - 1)) / ceiling))
  const tools =
    (s.life.buff[deptFor[ref.d]] || 0) +
    (ref.d === 0 ? Number(!!s.tech.mcp) + Number(!!s.tech.memory) : Number(ref.d === 1 && !!s.tech.replicate))
  const throughput = peopleRate * (ref.hours ? (f.hours / ref.hours) ** 0.45 : 1) * (1 + tools * 0.05)
  const rate = Math.min(100, (throughput * (100 + bonus) * (efficiency / 100)) / ref.months)
  const left = 100 - progress
  const months = rate ? Math.ceil(left / rate - 1e-9) : Infinity
  const next = months === 1 ? 100 : Math.min(100, progress + rate)
  return { rate, progress, next, months, bonus, efficiency, peopleRate, tools }
}
export const projection = (s: Game, job: Study) => estimate(s, job.key, job)
export function reserve(s: Game, job: Study, f: Funding) {
  s.life.labUsed[job.department] += f.staff - job.staff
  s.used += f.hours - job.hours
  job.staff = f.staff
  job.hours = f.hours
}
export function reassign(s: Game, key: string, f: Funding | null) {
  const job = studyFor(s, key)
  if (!job || s.review || s.ending || s.event !== -1 || s.life.ready || (f && !valid(s, key, f))) return false
  job.paused = !f
  if (f) job.plan = { ...f }
  reserve(s, job, f ?? { staff: 0, hours: 0 })
  return true
}
export function renew(s: Game) {
  // The month's meters were reset; re-book in order after deliveries and departures.
  for (const job of s.studies ?? []) {
    job.staff = 0
    job.hours = 0
  }
  for (const job of s.studies ?? []) {
    if (job.paused) continue
    const m = limits(s, job.key)
    const staff = Math.min(job.plan.staff, m.staff),
      hours = Math.min(job.plan.hours, m.hours)
    if (staff && (!m.ref.hours || hours)) reserve(s, job, { staff, hours })
  }
}
export function migrate(s: Game) {
  for (const job of s.studies ?? []) {
    job.progress ??= 0
    job.elapsed ??= 0
    job.department ??= needs(s, job.key).d
    job.staff ??= needs(s, job.key).n
    job.plan ??= { staff: job.staff, hours: job.hours }
  }
  // Legacy level bonuses could reserve more people than the actual headcount.
  // Preserve the saved plan and sunk costs. Release only the excess reservations.
  for (const d of [0, 1, 2]) {
    const jobs = (s.studies ?? []).filter((j) => j.department === d)
    const booked = jobs.reduce((sum, j) => sum + j.staff, 0)
    const max = D.staffing(s, d).max
    s.life.labUsed[d] = Math.max(0, Math.min(max, s.life.labUsed[d] - booked))
    for (const j of jobs) {
      j.staff = Math.min(j.staff, Math.floor(D.staffing(s, d).left))
      if (!j.staff && j.hours) {
        s.used = Math.max(0, s.used - j.hours)
        j.hours = 0
      }
      s.life.labUsed[d] += j.staff
    }
  }
}
