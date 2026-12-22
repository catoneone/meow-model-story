import type { Game } from './game.ts'
import type { Issue } from './content.ts'
import { monthOf } from './history.ts'
import { tier, members, trainingCrew } from './departments.ts'

// Relative speeds, rental prices and availability are gameplay parameters.
// Dense training uses ~6ND FLOPs. At 125 TFLOP/s, 720 h gives 54 B-parameter × B-token.
// Network, memory and system modifiers are applied separately.
export const HOURS = 720
export const sizes = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384]
export const maxCards = sizes.at(-1)!
export const chips = {
  A100: { year: 2022, speed: 1, memory: 80, price: 1, fabric: 1 },
  H100: { year: 2023, speed: 2.8, memory: 80, price: 2.2, fabric: 1.65 },
  H200: { year: 2024, speed: 3.3, memory: 141, price: 2.55, fabric: 1.8 },
  B200: { year: 2025, speed: 5.6, memory: 180, price: 3.9, fabric: 2.45 },
  B300: { year: 2026, speed: 6.6, memory: 288, price: 4.55, fabric: 2.6 },
  '昇腾 910B': { year: 2022, speed: 1, memory: 64, price: 1, fabric: 0.94 },
  '昇腾 910C': { year: 2025, speed: 2.05, memory: 128, price: 1.55, fabric: 1.25 },
} as const
export type Chip = keyof typeof chips
const all = Object.keys(chips) as Chip[]
export const year = (s: Game) => monthOf(s.turn).year
// Rental availability in the simulation, independent of the announcement date.
const onMarket = (s: Game, k: Chip) => {
  const { year, month } = monthOf(s.turn)
  const firstMonth = k === 'H100' ? 6 : 1
  return year > chips[k].year || (year === chips[k].year && month >= firstMonth)
}
export const flagship = (s: Game) => all.filter((k) => !k.startsWith('昇腾') && onMarket(s, k)).at(-1)!
export const available = (s: Game) =>
  all.filter(
    (k) =>
      (onMarket(s, k) || s.chip === k) && // honor contracts signed in older saves
      (k.startsWith('昇腾')
        ? !s.region && (year(s) >= 2023 || s.issues.ascend !== undefined)
        : s.issues.ascend === undefined),
  )
export const chipName = (s: Game) => s.chip || (s.issues.ascend !== undefined ? '昇腾 910B' : 'A100')
export const nvidia = (s: Game) => !chipName(s).startsWith('昇腾')
export const speed = (s: Game) => chips[chipName(s)].speed
export const equivalent = (s: Game, cards = s.gpu, chip = chipName(s)) =>
  Math.round((100 * cards * chips[chip].speed) / chips[flagship(s)].speed) / 100
export const priceFactor = (s: Game, chip: Chip) =>
  chips[chip].price * Math.max(0.56, 1 - 0.11 * (year(s) - chips[chip].year))
export function severity(s: Game, id: Issue) {
  const stage = s.issues[id]
  return stage === undefined || stage === 2 ? 0 : stage === 1 || s.assisted.includes(id) ? 1 : 2
}

export const routes = [
  { name: '预训练', desc: '自研全新底座。参数越多，能力上限越高，也越需要数据。', cost: 650, work: 1 },
  {
    name: '领域续训',
    desc: '沿用现有权重和参数规模，换用精选的数理、代码或行业语料，集中提升专项能力。',
    cost: 1050,
    work: 1,
  },
  { name: '蒸馏', desc: '将教师知识压进小模型，提高推理效率。需要掌握知识蒸馏。', cost: 1650, work: 1.35 },
  {
    name: '强化学习',
    desc: '保留参数规模，采样并验证推理轨迹，提升解题能力。',
    cost: 2200,
    work: 2.4,
  },
  {
    name: '指令微调',
    desc: '在已有权重上学习示范回答。对话和可靠性提高，保留原模型。',
    cost: 1600,
    work: 1.1,
  },
]
export const routeName = (s: Game, route: number) =>
  route === 1 && s.tech.mid ? '中训练' : routes[route].name
export function routeOpen(s: Game, route: number) {
  return (
    route === 0 ||
    (route === 1 && !!s.tech.mid) ||
    (route === 2 && !!s.tech.distill) ||
    (route === 3 && !!(s.tech.grpo || s.tech.rl)) ||
    (route === 4 && !!s.archive.length)
  )
}
// From-scratch domain mixing needs a data pipeline. Follow-up runs
// already use a selected dataset for their respective objectives.
export const focusOpen = (s: Game, route: number) => (route === 0 ? !!s.tech.data : routeOpen(s, route))

export type Plan = {
  source?: number
  focus?: number
  route: number
  size: number
  activated?: number
  tokens: number
  cards: number
  people?: number // Model team members, in half-person steps.
}
export const maxSize = 4096
export const maxTokens = 80_000
export const scaleName = (n: number) => (n >= 1000 ? +(n / 1000).toFixed(4) + 'T' : n + 'B')
export const activeParams = (p: Plan) => p.activated ?? p.size
export const activeFloor = (size: number) => Math.max(1, Math.ceil(size / 64))
export const defaultActive = (size: number) =>
  Math.min(size, Math.max(activeFloor(size), Math.round(size <= 70 ? size / 3 : Math.sqrt(size) * 1.45)))
export const validExpert = (p: Plan) =>
  p.activated === undefined ||
  (p.size >= 14 &&
    Number.isInteger(p.activated) &&
    p.activated >= activeFloor(p.size) &&
    p.activated < p.size)
export const datasetPacks = [
  { volume: 6000, cost: 5_000_000, requires: 'filter', need: '质量筛选' },
  { volume: 12000, cost: 14_000_000, requires: 'synth', need: '合成数据' },
  { volume: 20000, cost: 28_000_000, requires: 'tokenizer', need: '多语分词器' },
]
export const minOnline = (s: Game, size = s.model) =>
  size <= 70 ? 1 : Math.ceil((size * (s.tech.quant ? 1.1 : 2.2)) / chips[chipName(s)].memory)
export const examples: Plan[] = [
  { route: 0, size: 1, tokens: 20, cards: 2 },
  { route: 0, size: 7, tokens: 140, cards: 16 },
  { route: 0, size: 7, tokens: 2000, cards: 128 },
  { route: 0, size: 70, tokens: 2000, cards: 512 },
  { route: 0, size: 671, activated: 37, tokens: 14800, cards: 2048 },
  { route: 0, size: 1000, activated: 32, tokens: 15500, cards: 2048 },
  { route: 0, size: 1600, activated: 49, tokens: 20000, cards: 4096 },
  { route: 0, size: 2800, activated: 104, tokens: 28000, cards: 8192 },
]
export type Project = Plan & {
  trace?: import('./learning.ts').Trace
  bias?: number[]
  premium?: number
  lastTrain?: number
  start: number
  done: number
  months: number
  spend: number
  stats: number[]
  paid: number
  finished?: number
  product: number
  infra: number
}
export type RunRecord = Pick<
  Project,
  'route' | 'size' | 'activated' | 'tokens' | 'months' | 'spend' | 'paid' | 'stats' | 'trace'
> & {
  turn: number
  id: number
  name: string
  source?: number
  focus?: number
  bias?: number[]
  premium?: number
  rev?: number
  deployed: boolean
}
export function premium(s: Game, p: Plan) {
  if (constrained(p.route)) return sourceModel(s, p)?.premium ?? 0
  if (p.route !== 0 || p.tokens < dataTarget(p) * 0.75 || p.size < 70) return 0
  return p.size >= 2000 ? 75 : p.size >= 1000 ? 55 : p.size >= 400 ? 35 : 15
}
export const crewLimit = (s: Game) => Math.max(0, members(s, 1).length - s.life.labUsed[1] / 2)
export { trainingCrew }
// Model scale and distributed coordination increase the recommended supervision.
export function crewTarget(p: Plan) {
  return Math.max(0.5, Math.ceil(Math.sqrt(Math.max(p.size / 3, p.cards / 2))) / 2)
}
export function crewFor(s: Game, p: Plan) {
  return p.people ?? Math.max(0.5, Math.min(crewLimit(s), crewTarget(p)))
}
export function crewError(s: Game, p: Plan) {
  const n = crewFor(s, p)
  if (!Number.isInteger(n * 2) || n < 0.5) return '训练至少需要 0.5 人'
  return n > crewLimit(s) ? '模型部人手不足' : ''
}
export function reconcileCrew(s: Game) {
  const p = s.project
  if (!p || p.finished || !p.cards) return
  p.people = Math.max(0, Math.min(crewLimit(s), crewFor(s, p)))
  if (!p.people) p.cards = 0
}
export const active = (s: Game) => !!s.project && !s.project.finished
export const stalled = (s: Game) => s.project?.route === 2 && severity(s, 'teacher') === 2 && active(s)
export const reserved = (s: Game) => (active(s) && !stalled(s) ? s.project!.cards : 0)
// Long-running work must also fit the replacement cluster. Single-month jobs
// can still consume unreserved hours on the old lease until delivery.
export const slots = (s: Game) =>
  Math.min(s.gpu - Math.ceil(s.used / HOURS), s.pending?.gpu ?? s.gpu) - s.online
export const idle = (s: Game) => Math.max(0, slots(s) - reserved(s))
export const apiSlots = (s: Game) => idle(s) + s.online
export const free = (s: Game) => (s.gpu - s.online - reserved(s)) * HOURS - s.used
export const percent = (p: Project) =>
  p.finished ? 100 : Math.min(99, Math.floor((100 * p.done) / p.tokens))
export const constrained = (route: number) => route === 1 || route === 3 || route === 4
// Quality is earned by the training recipe. It is independent of wall-clock time.
export const qualityParts = [
  {
    label: '洁净度',
    factors: [
      { keys: ['filter'], value: 12 },
      { keys: ['decontam'], value: 10 },
    ],
  },
  { label: '知识密度', factors: [{ keys: ['textbook'], value: 23 }] },
  {
    label: '多样性',
    factors: [
      { keys: ['mix'], value: 18 },
      { keys: ['diversity'], value: 17 },
    ],
  },
  { label: '可验证性', factors: [{ keys: ['synth', 'verify'], value: 20 }] },
]
export function corpusProfile(s: Game) {
  return qualityParts.map(({ label, factors }) => {
    const score = (has: (key: string) => boolean) =>
      factors.reduce((v, item) => v + (item.keys.every(has) ? item.value : 0), 0)
    return {
      label,
      points: score((k) => !!s.tech[k]),
      max: score(() => true),
      keys: factors.flatMap((item) => item.keys),
    }
  })
}
export function curation(s: Game) {
  return corpusProfile(s).reduce((total, part) => total + part.points, 0) / 100
}
export function refinement(s: Game, p: Plan) {
  const parent = sourceModel(s, p)?.trace
  if (!p.route) return curation(s)
  const old = parent?.refinement ?? 0
  if (p.route === 1) {
    const prior = parent?.effective ?? 0
    const add = effective(s, p) * (p.focus ? 0.55 : 0.93)
    return (old * prior + curation(s) * add) / Math.max(0.1, prior + add)
  }
  if (p.route === 2) return Math.min(1, 0.6 * old + 0.4 * curation(s))
  return old
}
export const qualityLabel = (value: number) =>
  value >= 0.95
    ? '验证合成'
    : value >= 0.52
      ? '多源精选'
      : value >= 0.25
        ? '精选语料'
        : value > 0
          ? '筛选语料'
          : '基础语料'
export const abilityLimit = (size: number, base: boolean, refinement = 0) =>
  !size
    ? 0
    : size >= 14
      ? 100
      : Math.min(100, Math.round(75 + 13 * Math.log2(size / 7) + (base ? 10 : 0) + 16 * refinement))
export const apiScale = (size: number) => (size ? Math.pow(0.75, Math.log2(size / 7)) : 0)
export const fields = ['对话', '编程', '数学', '科学', '写作', '长文']
export const uses = [
  '客服与 API 需求',
  '代码审查与编程助手',
  '习题讲解与推理训练',
  '技术文档与科研积累',
  '创意文案与 API 需求',
  '信息提取与会议纪要',
]
export const points = (ability: number, bias?: number[]) =>
  fields.map((_, i) => (ability ? Math.min(100, Math.max(1, ability + (bias?.[i] ?? 0))) : 0))
export const scores = (s: Game) => points(s.stats[0], s.bias)
export const current = (s: Game) => s.archive.find((x) => x.id === s.currentId)
export function sourceModel(s: Game, p: Plan) {
  if (!p.route) return
  const id = p.source ?? s.currentId
  const record = s.archive.find((x) => x.id === id)
  if (!record) return
  return id === s.currentId
    ? { ...record, size: s.model, activated: s.activeSize, stats: s.stats, bias: s.bias, premium: s.premium }
    : record
}
export function specialty(s: Game, p: Plan) {
  const from = sourceModel(s, p)
  const fit = Math.min(1.3, Math.sqrt(effective(s, p) / dataTarget(p)))
  const boost = Math.round([15, 17, 10, 13, 12][p.route] * fit)
  const background = [2, 0, 0, 0, 1, 0]
  if (s.tech.math) {
    background[1] += 3
    background[2] += 4
  }
  if (s.tech.tokenizer) background[5] += 3
  if (s.tech.rope) background[5] += 6
  return fields.map((_, i) => {
    const prior = from?.bias?.[i] ?? background[i]
    const strength = p.route === 4 && i === 0 ? 4 : p.route === 3 && i === 2 ? 3 : 0
    const trade = !p.focus ? 0 : p.focus === i + 1 ? boost : -Math.round(boost / 5)
    return Math.max(
      -22,
      Math.min(34, prior + strength + trade + (s.tech.verify && p.route === 3 ? [0, 0, 4, 3, 0, 0][i] : 0)),
    )
  })
}
export const planFor = (s: Game, route = 0, source = s.currentId ?? s.archive[0]?.id): Plan => {
  const from = s.archive.find((x) => x.id === source)
  const parent = from?.size || s.model
  const size = constrained(route) ? parent : route === 2 ? Math.min(3, parent) : s.archive.length ? 7 : 3
  return {
    route,
    source: route ? source : undefined,
    focus: 0,
    size,
    activated: constrained(route) ? (from?.activated ?? (!from ? s.activeSize : undefined)) : undefined,
    tokens: [s.archive.length ? 40 : 36, 12, 8, 4, 2][route],
    cards: Math.max(1, Math.min(Math.ceil(s.gpu / 2), slots(s))),
  }
}
export const dataCost = (s: Game, p: Plan) =>
  Math.round(
    (8500 + p.tokens * routes[p.route].cost) *
      (1 - tier(s.levels[1]).research / 100) *
      (s.tech.data ? 0.85 : 1) *
      (p.route === 4 && s.tech.prefer ? 0.9 : 1),
  )
export const dataTarget = (p: Plan) =>
  Math.max(
    1,
    Math.ceil(
      p.route === 0 ? p.size * (p.activated ? 10 : 20) : activeParams(p) * [20, 3, 5, 1, 0.25][p.route],
    ),
  )
export function corpus(s: Game) {
  return (
    48 +
    32 * Number(!!s.tech.data) +
    96 * Number(!!s.tech.ocr) +
    160 * Number(!!s.tech.rights) +
    760 * Number(!!s.tech.corpus) +
    1000 * Number(!!s.tech.synth) +
    datasetPacks.slice(0, s.packs ?? 0).reduce((n, d) => n + d.volume, 0)
  )
}
export const practiced = (s: Game, key: string) => !!s.tech[key] && !!s.practiced?.includes(key)
export function practiceBonus(s: Game, route: number) {
  const recipe = ['warmup', 'replay', 'distill', 'grpo', 'sft'][route]
  return (practiced(s, recipe) ? 3 : 0) + (route <= 1 && practiced(s, 'filter') ? 2 : 0)
}
export const effective = (s: Game, p: Plan) =>
  (1 + practiceBonus(s, p.route) / 100) *
  (p.route === 0 && s.tech.tokenizer ? 1.08 : 1) *
  (p.route === 0 && s.tech.mix ? 1.1 : 1) *
  (p.route <= 1 && s.tech.synth && s.tech.verify ? 1.12 : 1) *
  (p.route === 4 && s.tech.critique ? 1.15 : 1) *
  (s.life.waves[0] === 0 ? 1.15 : 1) *
  (Math.min(p.tokens, corpus(s)) + 0.25 * Math.max(0, p.tokens - corpus(s))) *
  (s.tech.filter ? 1.2 : 1)
export const extraActions = (s: Game) =>
  Number(!!s.tech.swarm && scores(s)[1] >= 80 && s.stats[2] >= 85) +
  Number(!!s.tech.agent && scores(s)[1] >= 45 && s.stats[2] >= 60) +
  Number(!!s.tech.loop && scores(s)[1] >= 65 && s.stats[2] >= 75)
export function quality(s: Game, p: Plan) {
  const fit = Math.log2(1 + effective(s, p) / dataTarget(p))
  const k = Math.log2(p.size / 7)
  const intensity = Math.log2(activeParams(p) / 7)
  const boost = s.levels[1] - 1 + Math.min(5, Math.floor(s.insight / 12)) + (s.tech.data ? 2 : 0)
  const [a, b, c] = sourceModel(s, p)?.stats ?? [0, 0, 0]
  const math = p.route === 3 ? points(a, sourceModel(s, p)?.bias)[2] : 0
  const gain = Math.min(22, Math.round(12 * fit * (math >= 60 ? 1.15 : 1)))
  // A very large model on a tiny sample is a pilot, not a shortcut to a high score.
  const coverage = Math.min(1, effective(s, p) / dataTarget(p))
  const scale = Math.sqrt(coverage)
  const stats = [
    [
      22 + (16 + 5 * k + 7 * intensity) * scale + 30 * Math.min(fit, 1.45) + boost,
      50 - 8 * intensity - 3 * k + (s.tech.quant ? 10 : 0) + Math.min(8, 6 * fit),
      32 + 16 * scale + Math.min(32, 23 * fit) + boost + (s.tech.eval ? 3 : 0),
    ],
    [a + gain, b, c + Math.round(gain * 0.6)],
    [Math.min(a + 4, a * 0.66 + gain * 2 + boost), Math.max(b, 66 - 10 * k) + gain * 0.6, c - 6 + gain * 0.7],
    [a + Math.round(gain * 1.5), b - Math.round(gain * 0.35), c + gain * 0.5],
    [a + Math.round(gain * 0.44) + (s.tech.sft ? 2 : 0), b, c + Math.round(gain * 0.8)],
  ][p.route]
  return stats.map((n, i) =>
    Math.min(
      i === 0 ? abilityLimit(p.size, !!s.tech.base, refinement(s, p)) : 100,
      Math.max(1, Math.round(n)),
    ),
  )
}
export function reason(s: Game, p: Plan) {
  if (!Number.isInteger(p.route) || !routes[p.route]) return '请选择训练路线'
  if (!Number.isInteger(p.size * 2) || p.size < 0.5 || p.size > maxSize)
    return '总参数应为 0.5 至 4096 B，步进 0.5'
  if (!Number.isInteger(p.tokens) || p.tokens < 1 || p.tokens > maxTokens)
    return '请输入 1 至 80000 B 的整数数据量'
  if (!validExpert(p)) return '激活参数需小于总量且不低于 ' + activeFloor(p.size) + 'B'
  if (p.activated && !s.tech.moe) return '需研发混合专家 MoE'
  if (p.activated && p.route === 2) return '蒸馏路线使用稠密学生模型'
  if (p.focus !== undefined && (!Number.isInteger(p.focus) || p.focus < 0 || p.focus > fields.length))
    return '请选择语料方向'
  if (p.route === 0 && p.focus && !focusOpen(s, p.route)) return '请先完成「语料去重与配比」'
  const from = sourceModel(s, p)
  if (p.route !== 0 && !from) return '先训练并命名一个基础模型'
  if (p.route === 0 && p.source !== undefined) return '预训练从零开始'
  if (constrained(p.route) && p.activated !== from?.activated) return '需沿用原模型结构'
  if (!routeOpen(s, p.route)) return '请先完成对应的技术研发'
  if (p.route === 0 && p.size >= 1000) {
    if (s.levels[1] < 3) return '需模型部 Lv.3'
    if ((s.proof ?? 0) < 4) return '先完成 70B × 2T 预训练'
    if (p.size >= 2000 && !s.frontier) return '先完成 1T × 10T 预训练'
    if (activeParams(p) < 32) return '万亿模型需激活至少 32B'
  }
  if (p.tokens > corpus(s) * 2) return '可用语料不足，先扩充数据'
  if (!Number.isInteger(p.cards) || p.cards < 1 || p.cards > slots(s)) return '空闲整卡不足'
  if (s.project) return '先处理当前项目'
  const issue = crewError(s, p)
  if (issue) return issue
  if (constrained(p.route) && p.size !== from?.size) return '需沿用底座参数量'
  if (p.route === 2) {
    if (severity(s, 'teacher') === 2) return '先解决教师数据限制'
    if (p.size > from!.size) return '学生模型不能大于教师模型'
  }
  if (s.cash + (s.backing ?? 0) < dataCost(s, p)) return '资金不足'
  return ''
}
export function throughput(
  s: Game,
  p: Plan,
  chip = chipName(s),
  cards = p.cards,
  infra = s.project?.infra ?? 0,
) {
  const gpu = chips[chip]
  const nodes = Math.ceil(cards / 8)
  const memoryNeed = 16 * p.size * (s.tech.zero && cards > 1 ? 0.75 : 1)
  const minimum = Math.ceil(memoryNeed / gpu.memory)
  // Offload optimizer state when memory is not enough, with a throughput penalty.
  const room = (gpu.memory * cards) / memoryNeed
  const memory = Math.min(1, Math.max(room, s.tech.checkpoint ? Math.min(0.9, room * 1.4) : 0))
  const network =
    cards > 1
      ? (0.02 * Math.log2(cards) + 0.135 * Math.log2(nodes)) /
        (gpu.fabric * (s.tech.mesh ? 2 : 1) * (1 + 0.5 * (s.levels[2] - 1)))
      : 0
  const routing = p.activated
    ? (Math.log2(p.size / p.activated) * 0.065 * (s.tech.expert ? 0.65 : 1)) / (s.tech.mesh ? 1.5 : 1)
    : 0
  const parallel =
    1 / (1 + network * (s.tech.overlap ? 0.7 : 1) * (cards >= 8 && s.tech.tensor ? 0.85 : 1) + routing)
  const system =
    (s.tech.flash ? 1.12 : 1) *
    (cards >= 16 && s.tech.pipeline ? 1.1 : 1) *
    (cards >= 16 && practiced(s, 'pipeline') ? 1.03 : 1) *
    (s.tech.bf16 ? 1.12 : 1) *
    (s.tech.pack && !p.route ? 1.08 : 1) *
    (s.tech.lora && p.route === 4 ? 1.35 : 1) *
    (s.life.damage && !s.tech.guard ? 0.7 : 1) *
    (infra === 0 ? 1.12 : 1) *
    [1, 0.87, 2 / 3][severity(s, 'ascend')] *
    [1, 0.87, 0.74][severity(s, 'power')] *
    (severity(s, 'tools') === 1 ? 1 / 1.15 : 1) *
    (p.route === 2 ? [1, 0.5, 0][severity(s, 'teacher')] : 1)
  // Standalone hardware comparisons assume a fully staffed run.
  const ratio = p.people === undefined ? 1 : p.people / crewTarget(p)
  const crewRate = ratio < 1 ? 0.72 + 0.28 * Math.max(0, ratio) : 1 + 0.2 * (1 - 1 / ratio)
  const rate =
    (crewRate * cards * 54 * gpu.speed * parallel * memory * system) /
    (activeParams(p) * routes[p.route].work)
  return { rate, parallel, nodes, minimum, memory, crewRate }
}
export function estimate(s: Game, p: Plan, done = 0, chip = chipName(s), cards = p.cards) {
  const info = throughput(s, { ...p, people: crewFor(s, p) }, chip, cards)
  const months = info.rate > 0 ? Math.ceil((p.tokens - done) / info.rate) : Infinity
  return { ...info, months }
}
// Use the saved allocation, not the values currently being edited in the studio.
export function monthProgress(s: Game) {
  const p = s.project
  if (!p || !reserved(s)) return
  const { rate, months } = estimate(s, p, p.done)
  const done = p.done + rate
  const next = done >= p.tokens ? 100 : percent({ ...p, done })
  return { now: percent(p), next, months }
}
export function matchCluster(s: Game, p: Plan, chip = chipName(s)) {
  // Compare the same job against one eight-card node of the year's reference hardware.
  const target = throughput(s, p, flagship(s), 8).rate
  if (!target) return 0
  let cards = 1
  while (cards <= 256 && throughput(s, p, chip, cards).rate < target - 1e-8) cards++
  return cards
}

export { art as scene, siteName as officeName } from './offices.ts'
