import type { Game } from './game.ts'
import * as T from './training.ts'
import * as Learning from './learning.ts'
import { firmName } from './world.ts'
import { turnOf } from './history.ts'
// Fictional benchmark anchors on the same bounded scale used in orders. They
// enter on the corresponding release month and are never real benchmark scores.
const anchors: [string, string, number, number[], number, number][] = [
  ['2022-11', '对话喵 · 初代', 40, [10, 2, -5, -3, 7, -5], 38, 39],
  ['2022-05', '掌心研究院 · 文曲', 36, [-4, 1, 5, 6, -2, -5], 24, 35],
  ['2022-07', '花团 · 开放版', 32, [-4, -1, -1, 1, 6, 3], 33, 30],
  ['2023-02', '羊驼 · 65B', 43, [-4, 5, 3, 1, -2, -1], 49, 43],
  ['2023-03', '对话喵 · 4', 56, [6, 6, 1, 2, 4, -2], 38, 58],
  ['2023-07', '羊驼二号 · 70B', 50, [3, 1, -1, 3, 2, 4], 55, 49],
  ['2023-09', '微风 · 7B', 44, [3, 4, 2, -1, 0, 6], 74, 46],
  ['2024-02', '深度求索 · 数学版', 52, [-5, 4, 15, 6, -5, -2], 65, 56],
  ['2024-05', '对话喵 · 全能版', 65, [9, 3, 3, 4, 7, 6], 71, 64],
  ['2024-09', '思考橙 · 一代', 73, [-4, 7, 12, 8, -3, 1], 40, 73],
  ['2025-01', '深度求索 · R1', 77, [1, 9, 13, 8, -3, 4], 52, 76],
  ['2025-04', '千问号 · 三代', 79, [4, 6, 10, 4, 6, 7], 78, 78],
  ['2025-07', '月之喵 · K2', 83, [1, 11, 4, 1, 6, 10], 72, 84],
  ['2025-08', '对话喵 · 5', 86, [4, 8, 7, 6, 5, 6], 80, 89],
  ['2026-04', '深度求索 · V4', 89, [2, 9, 7, 7, 1, 8], 84, 90],
  ['2026-11', '月之喵 · K3.1', 92, [3, 6, 4, 3, 4, 7], 88, 93],
  ['2024-09', '小羊驼 · 3B', 50, [3, 1, 1, 0, 2, 3], 84, 58],
  ['2024-09', '千问号二代半 · 3B', 56, [3, 5, 6, 1, 2, 2], 86, 59],
  ['2025-04', '千问号三代 · 4B', 66, [4, 7, 8, 4, 3, 4], 87, 67],
]
export type Entry = {
  id: string
  name: string
  source: string
  pool: number
  values: number[]
  current?: boolean
}
export function models(s: Game): Entry[] {
  const list: Entry[] = []
  for (const run of s.archive) {
    const current = run.id === s.currentId
    const [a, b, c] = current ? s.stats : run.stats
    list.push({
      id: 'a' + run.id,
      name: run.name,
      current,
      source: T.scaleName(run.size) + (current ? ' · 现用' : ' · 自研'),
      pool: 1,
      values: [a, ...T.points(a, current ? s.bias : run.bias), b, c],
    })
  }
  s.life.firms.forEach((company, id) => {
    if (!id) return
    const [m, p, i] = company.points.map((n) => Math.min(n, 175))
    const milestone = Math.floor(Math.max(m, p, i) / 14)
    if (!milestone) return
    const cap = (v: number) => Math.max(1, Math.min(99, Math.round(v)))
    const a = cap(23 + 0.3 * m + 0.086 * p + 0.04 * i + company.released.filter(Boolean).length * 2)
    const bias = [p / 12, m / 17 + id, m / 13 - 1, m / 18, p / 16 + id, i / 14].map((x) => Math.round(x) - 3)
    list.push({
      id: 'r' + id,
      name: ['', '远镜', '小比', '云翎', '月弦'][id] + ' · ' + milestone,
      source: firmName(s, id),
      pool: 2,
      values: [a, ...T.points(a, bias), cap(29 + 0.47 * i + 0.07 * m), cap(30 + 0.35 * p + 0.12 * m)],
    })
  })
  anchors.forEach(([month, name, a, bias, b, c], i) => {
    if (turnOf(month) <= s.turn)
      list.push({
        id: 'b' + i,
        name,
        source: month.replace('-', '.') + ' · 业界',
        pool: 3,
        values: [a, ...T.points(a, bias), b, c],
      })
  })
  return list
}

export type Exam = {
  key: string
  name: string
  field: string
  start: string
  unit: string
  work: number
  url: string
  detail: string
  client: number
}
const paper = (id: string) => 'https://arxiv.org/abs/' + id
// Relative workloads represent game balance. Each test keeps its own metric and scale.
export const exams: Exam[] = [
  {
    key: 'mmlu',
    name: 'MMLU',
    field: '综合知识',
    start: '2020-09',
    unit: '准确率',
    work: 18,
    client: 0,
    url: paper('2009.03300'),
    detail: '覆盖 57 个学科的选择题。知识广度和稳定性都很重要。',
  },
  {
    key: 'code',
    name: 'HumanEval',
    field: '编程',
    start: '2021-07',
    unit: 'pass@1',
    work: 6,
    client: 5,
    url: paper('2107.03374'),
    detail: '根据说明补全 Python 函数。每题只提交一次，用单元测试判定是否通过。',
  },
  {
    key: 'math',
    name: 'GSM8K',
    field: '数学',
    start: '2021-10',
    unit: '准确率',
    work: 10,
    client: 1,
    url: paper('2110.14168'),
    detail: '解答多步数学应用题，核对最终答案。',
  },
  {
    key: 'chat',
    name: 'MT-Bench',
    field: '多轮对话',
    start: '2023-06',
    unit: '平均分 / 10',
    work: 7,
    client: 0,
    url: paper('2306.05685'),
    detail: '在多轮问答中评分，兼顾对话、写作和推理。裁判按十分制打分。',
  },
  {
    key: 'long',
    name: 'LongBench',
    field: '长文',
    start: '2023-08',
    unit: '任务均分',
    work: 42,
    client: 2,
    url: paper('2308.14508'),
    detail: '综合长文问答、摘要与检索等不同任务的指标，按百分制展示。',
  },
  {
    key: 'ifeval',
    name: 'IFEval',
    field: '指令遵循',
    start: '2023-11',
    unit: '严格通过率',
    work: 8,
    client: 3,
    url: paper('2311.07911'),
    detail: '逐条核对字数、格式等明确约束。同一提示中的全部要求满足才算通过。',
  },
  {
    key: 'gpqa',
    name: 'GPQA',
    field: '科学',
    start: '2023-11',
    unit: '准确率',
    work: 15,
    client: 8,
    url: paper('2311.12022'),
    detail: '物理、化学、生物领域的研究生难度选择题。使用完整题集。',
  },
  {
    key: 'swe',
    name: 'SWE-bench Verified',
    field: '工程智能体',
    start: '2024-08',
    unit: '解决率',
    work: 168,
    client: 5,
    url: 'https://openai.com/index/introducing-swe-bench-verified/',
    detail: '在代码库中解决真实工程问题，通过测试验证补丁。自研模型须配备编程智能体。',
  },
]
export const available = (s: Game) => exams.filter((e) => turnOf(e.start) <= s.turn)
export type TestResult = {
  model: number
  key: string
  turn: number
  stamp: string
  value: number
  hours: number
  published?: number
  place?: number
}
export type RecordNews = {
  model: number
  key: string
  turn: number
  value: number
  order: string
  round: number
  rep: number
}
// Historical calibration for the fictional industry roster, in exam order.
// MMLU reference points: GPT-4 report, Llama 2 model card. Other entries and
// retrospective grades (including tests released later) are game estimates.
const reference = [
  [70, 48.1, 57.1, 7.7, 37, 67, 29, 1],
  [69.3, 26.2, 56, 5.1, 28, 40, 27, 0],
  [39, 15, 4, 3, 20, 22, 25.5, 0],
  [63.4, 23.7, 50.9, 4.8, 29, 34, 27, 0],
  [86.4, 67, 92, 8.99, 45, 79, 39, 3],
  [68.9, 37.5, 56.8, 6.8, 34, 55, 30, 0],
  [60.1, 30.5, 52.2, 6.1, 34, 49, 27, 0],
  [55, 43.3, 88.2, 6.3, 31, 51, 30, 0],
  [88.7, 90.2, 94, 9.3, 52, 85, 53, 33],
  [90.8, 92.1, 96, 9.44, 56, 87, 69, 44],
  [90.8, 94.5, 97, 9.5, 60, 88, 71, 49],
  [88, 91.5, 96, 9.42, 61, 90, 68, 50],
  [89, 95.1, 96, 9.52, 63, 90, 73, 65],
  [91, 96.3, 98, 9.61, 68, 92, 80, 74],
  [92, 97, 98.2, 9.65, 72, 94, 84, 80],
  [92.8, 97.6, 98.5, 9.7, 76, 95, 87, 83],
  [58, 43, 61, 6.3, 32, 54, 28, 1],
  [65.6, 53, 72, 6.9, 36, 62, 30, 3],
  [73, 67, 84, 7.6, 41, 71, 39, 12],
]
export function stamp(s: Game, entry: Entry, e: Exam) {
  const run = s.archive.find((m) => m.id === idOf(entry))!
  // Service reliability, team size and infrastructure upgrades do not change the weights.
  return [
    'v3',
    run.id,
    e.key,
    run.size,
    run.activated ?? run.size,
    grade(entry, e, s),
    ...(e.key === 'swe' ? Learning.tools.map((k) => +!!s.tech[k]) : []),
  ].join('/')
}
export function grade(row: Entry, e: Exam, s: Game) {
  if (row.pool === 1)
    return Learning.measure(
      s,
      s.archive.find((m) => m.id === idOf(row))!,
      e.key,
    )
  if (row.pool === 3) return reference[idOf(row)][exams.findIndex((test) => test.key === e.key)]
  const [base, chat, code, math, science, writing, long, , safe] = row.values
  const k = Math.min(0.98, Math.max(0.015, (base - 19) / 87))
  const rival: Record<string, number> = {
    mmlu: 25 + 69 * k + (science - base) * 0.35,
    code: 82 * k + (code - base) * 0.65,
    math: 97 * k ** 1.3 + (math - base) * 0.8,
    chat: 10 + 79 * k + (chat + writing - 2 * base) * 0.5,
    long: 4 + 64 * k + (long - base) * 0.5,
    ifeval: 10 + 72 * k + (safe - base) * 0.52,
    gpqa: 25 + 51 * k ** 2.6 + (science - base) * 0.35,
    swe: 92 * k - 31 + (code - base) * 0.7,
  }
  const result = Math.max(['mmlu', 'gpqa'].includes(e.key) ? 25 : 0, Math.min(99, rival[e.key]))
  return e.key === 'chat' ? Math.round(result * 10) / 100 : Math.round(result * 10) / 10
}
export const formatted = (v: number, e: Exam) =>
  e.key === 'chat' ? v.toFixed(2) : v.toFixed(1) + (e.key === 'long' ? '' : '%')
export const normalized = (v: number, e: Exam) => (e.key === 'chat' ? v * 10 : v)
export function cost(s: Game, run: T.RunRecord, e: Exam) {
  const effective = run.activated ?? run.size
  const perf = T.speed(s) * (s.tech.batch ? 1.15 : 1) * (s.tech.paged ? 1.12 : 1) * (s.tech.quant ? 1.15 : 1)
  const factor =
    (1 + Math.log2(run.size / effective) * 0.07) *
    (s.tech.decontam ? 0.9 : 1) *
    (s.tech.kvpress && e.key === 'long' ? 0.8 : 1)
  return Math.max(1, Math.ceil((e.work * (0.28 + effective * 0.24) * factor) / perf))
}
export const idOf = (entry: Entry) => Number(entry.id.slice(1))
export function result(s: Game, row: Entry, e: Exam, publicOnly = false) {
  return s.exams?.find((r) => r.model === idOf(row) && r.key === e.key && (!publicOnly || !!r.published))
}
export function score(s: Game, row: Entry, e: Exam, internal = false) {
  if (row.pool !== 1) return grade(row, e, s)
  return result(s, row, e, !internal)?.value
}
export function standing(s: Game, rows: Entry[], e: Exam, value: number, subject: Entry) {
  const other = rows
    .filter((r) => r.id !== subject.id)
    .map((r) => score(s, r, e))
    .filter((n): n is number => n !== undefined)
  const place = 1 + other.filter((n) => n > value).length
  const lead = value > Math.max(...other) && !s.trophies?.some((t) => t.key === e.key)
  const rep = lead ? 6 : place > (other.length + 1) * 0.75 ? -1 : 0
  return { place, lead, rep }
}
export function evaluate(s: Game, model: number, key: string, publish: boolean) {
  const rows = models(s),
    row = rows.find((r) => r.id === 'a' + model)
  const run = s.archive.find((r) => r.id === model)
  const e = available(s).find((b) => b.key === key)
  if (!row || !run || !e) return
  const previous = result(s, row, e)
  const signature = stamp(s, row, e)
  const fresh = previous?.stamp === signature
  const hours = cost(s, run, e)
  const lock =
    e.key === 'swe' && !s.tech.agent ? '需编程智能体' : fresh ? '已评测' : T.free(s) < hours ? '卡时不足' : ''
  const block = !fresh ? '请先评测' : previous?.published ? '已公开' : s.life.scandal ? '需独立盲测' : ''
  const preview = previous && standing(s, rows, e, previous.value, row)
  return { row, run, e, previous, signature, hours, fresh, preview, reason: publish ? block : lock }
}
export function financingBoost(s: Game) {
  return !!s.trophies?.some((t) => t.round === s.round && s.turn < t.turn + 3)
}
