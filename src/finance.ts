import type { Game } from './game.ts'
import type { Plan } from './training.ts'

import { financingBoost } from './assessment.ts'
import { money } from './usd.ts'
// Offers share the cap table and use the same fixed accounting units as the ledger.
export const rounds = ['天使轮', 'A 轮', 'B 轮', 'C 轮']
const offers = [
  { name: '业务融资', amounts: [3_000_000, 15_000_000, 60_000_000, 200_000_000], dilute: [15, 20, 20, 15] },
  {
    name: '基座融资',
    amounts: [15_000_000, 80_000_000, 300_000_000, 1_200_000_000],
    dilute: [20, 25, 25, 20],
  },
]
export type Deal = {
  turn: number
  round: number
  lab: boolean
  amount: number
  dilution: number
  investor?: number
  promise?: PromiseGoal
}
export const milestones = [
  { size: 1, tokens: 20 },
  { size: 7, tokens: 140 },
  { size: 14, tokens: 1000 },
  { size: 70, tokens: 2000 },
]
// One completed pretraining run must cover both thresholds. Do not combine unrelated experiments.
export function proof(p: Pick<Plan, 'route' | 'size' | 'tokens'>) {
  return p.route === 0 ? milestones.filter((m) => p.size >= m.size && p.tokens >= m.tokens).length : 0
}
export const milestone = (round: number) => {
  const m = milestones[round]
  return m ? m.size + 'B × ' + m.tokens + 'B Token' : ''
}
export const shares = (s: Game) => {
  let value = 100
  for (let i = 0; i < s.round; i++) {
    // v2 saves before the second track always used the business terms.
    const dilution = s.deals?.find((d) => d.round === i)?.dilution ?? offers[0].dilute[i]
    value *= 1 - dilution / 100
  }
  return +value.toFixed(3)
}
export function quote(s: Game, lab = false) {
  const record = offers[Number(lab)]
  return {
    name: record.name,
    amount: (record.amounts[s.round] ?? 0) * (s.region ? 2 : 1),
    dilution: record.dilute[s.round] ?? 0,
  }
}

// Meta Llama 2 model card, 2T tokens on A100-80GB. Reference only, never a charge.
export const benchmarks = [
  { size: 7, hours: 184_320 },
  { size: 70, hours: 1_720_320 },
]

// Every investor keeps a separate relationship across rounds. A meeting is an outing,
// while accepting a term sheet is a separate decision with a live price.
export type Contact = {
  trust: number
  last: number
  round: number
  bold: boolean
  via?: string
  memory?: string
}
type PromiseGoal = { target: number; due: number; label: string; result?: 'kept' | 'missed' }
export const investors = [
  {
    name: '徐梨',
    firms: ['金砂江创投', '红杉鼠资本'],
    face: 21,
    focus: '企业客户',
    intro: '交付首单',
    quote: '先别翻到市场规模。你有哪位客户，今天就愿意接我电话？',
    safe: '翻出客户发来的付款截图',
    bold: '当场拨通下一位客户的电话',
    win: '客户在电话里问，你们下个版本涨价吗？我把你推给了做增长的方总。',
    lose: '我打了三通电话。唯一接起来的人问我买不买工位。',
  },
  {
    name: '沈砚',
    firms: ['清花种子基金', '松果实验室基金'],
    face: 24,
    focus: '自研基座',
    intro: '完成训练或返校',
    quote: '论文说复现了三次。方便给我看看第四次为什么炸了吗？',
    safe: '翻出跑崩那晚的实验日志',
    bold: '邀请沈老师旁听下一次训练复盘',
    win: '第四次的日志比前三次的图好看。给你拉个群，群里有人管机房。',
    lose: '说好的复盘会，日历提醒比模型先上线。',
  },
  {
    name: '唐拓',
    firms: ['鹅厂云战投', '软微云创投'],
    face: 30,
    focus: '集群工程',
    intro: '租到 8 卡或认识 Infra 负责人',
    quote: '你们最贵的员工是谁？别紧张，我问的是月底那排开着机的卡。',
    safe: '展示每个节点的利用率',
    bold: '拿下一次大规模并行训练作保证',
    win: '机房的电表终于动了。沈老师想听听你们怎么把梯度送过去的。',
    lose: '机房给你留了位置。最后在用的只有空调。',
  },
  {
    name: '方荔',
    firms: ['明天资本', '橙湾增长基金'],
    face: 32,
    focus: 'API 增长',
    intro: '上线 API 或参展',
    quote: '昨天新增一万用户。去掉你们自己写的压测脚本，还剩几位？',
    safe: '调出已经付费的调用记录',
    bold: '用下季度的 API 回款打赌',
    win: '钱是真的。徐梨手里那批企业客户，我帮你约了。',
    lose: '折线倒是很陡。下次别把图旋转九十度发给我。',
  },
]
export const initContacts = (): Contact[] =>
  investors.map(() => ({ trust: 0, last: -10, round: -1, bold: false }))
export const contact = (s: Game, id: number) => s.contacts![id]
export function intro(s: Game, id: number) {
  const c = contact(s, id)
  if (c.via) return c.via + '引荐'
  if (c.last > 0) return '旧识'
  if (id === 0) return s.done ? '首单客户介绍' : ''
  if (id === 1)
    return s.origin === 1
      ? '师门校友'
      : s.life.trips[2] > 0
        ? '返校结识'
        : s.life.leaders[0] >= 0
          ? '模型负责人介绍'
          : s.trained
            ? '训练成果引荐'
            : ''
  if (id === 2)
    return s.origin === 3
      ? '量化老客户'
      : s.life.leaders[2] >= 0
        ? 'Infra 负责人介绍'
        : s.gpu >= 8
          ? '云厂商引荐'
          : ''
  return s.launched ? '开发者社群' : s.life.trips[1] > 0 ? '展台相识' : ''
}
export const isLab = (id: number) => id === 1 || id === 2
const bounded = (n: number) => Math.max(0, Math.min(100, n))
const apiSales = (s: Game) => s.reports.at(-1)?.entries.find((e) => e.label === 'API 用量收入')?.amount ?? 0
export function goal(s: Game, id: number): PromiseGoal {
  const due = s.turn + (id === 1 ? ([3, 5, 8, 12][s.round] ?? 12) : 3)
  const target = [
    s.done + 2 + s.round,
    (s.proof ?? 0) + 1,
    [16, 64, 256, 1024][s.round] ?? 1024,
    Math.max([20_000, 80_000, 200_000, 400_000][s.round] ?? 0, Math.ceil(apiSales(s) * 1.25)),
  ][id]
  const label = [
    '累计交付 ' + target + ' 单',
    target > 4 ? '完成 1T × 10T Token 预训练' : '完成 ' + milestone(target - 1) + ' 预训练',
    '至少 ' + target + ' 卡同时训练 1 个月',
    'API 单月实收 ' + money(target),
  ][id]
  return { target, due, label }
}
export function meetingReason(s: Game, id: number) {
  const c = contact(s, id)
  if (s.round >= rounds.length) return '已完成融资'
  if (s.life.trips.includes(s.turn)) return '本月已外出'
  if (!intro(s, id)) return investors[id].intro
  if (c.last + 3 > s.turn) return '再等 ' + (c.last + 3 - s.turn) + ' 个月'
  return ''
}
export const meetingGain = (s: Game, id: number, bold: boolean) => {
  const c = contact(s, id)
  return (
    (c.last < 0 ? 30 : 14) +
    (c.last < 0 && [0, 1, 2, 2][s.origin] === id ? 10 : 0) +
    Math.floor(s.life.roster[0].skills[2] / 15) +
    (bold ? 0 : 10)
  )
}
export function meet(s: Game, id: number, bold: boolean) {
  const c = contact(s, id)
  const via = intro(s, id)
  const gain = meetingGain(s, id, bold)
  c.trust = bounded(c.trust + gain)
  c.round = s.round
  c.last = s.turn
  c.bold = bold
  c.memory = bold
    ? '「把目标写进协议，我再加三成基础投资。」'
    : '「这份底稿我拿走了。把我微信置顶，有事直接说。」'
  s.life.trips[0] = s.turn
  s.life.roster[0].skills[2] = bounded(s.life.roster[0].skills[2] + 2)
  return via + ' · ' + investors[id].name + ' 信任 ' + c.trust + '，已更新报价。'
}
export function terms(s: Game, id: number, bold?: boolean) {
  const lab = isLab(id),
    b = quote(s, lab),
    c = contact(s, id)
  const history = s.deals?.filter((d) => d.investor === id) ?? []
  const followOn =
    s.round < rounds.length &&
    c.round !== s.round &&
    bold === undefined &&
    c.trust >= 80 &&
    history.length > 0 &&
    history.every((d) => !d.promise || d.promise.result === 'kept')
  const talked = c.round === s.round || followOn || (id <= 1 && s.life.pitch)
  const personal = bold !== undefined
  const trust = personal ? bounded(c.trust + meetingGain(s, id, bold)) : c.trust
  const stretch = bold ?? (c.round === s.round && c.bold)
  const stage = Math.min(3, s.round)
  const needed = [18, 50, 75, 88][stage] - (talked || personal ? 5 : 0) - (trust >= 70 ? 4 : 0)
  const n = [0, 3, 6, 12][stage]
  const strength = [
    Math.min(1, s.done / [4, 10, 18, 30][stage]),
    Math.min(1, ((s.proof ?? 0) * 15 + s.stats[0] + (s.tech.audit ? 10 : 0)) / 130),
    Math.min(1, (s.levels[2] + Number(!!s.tech.mesh) + Number(!!s.tech.zero)) / 5),
    Math.min(1, apiSales(s) / [60_000, 200_000, 500_000, 1_000_000][stage]),
  ][id]
  const premium =
    (financingBoost(s) ? 0.1 : 0) +
    [0, 0, 0.2, 0.35][id] +
    Math.floor(strength * 5) * 0.05 +
    (trust >= 65 ? 0.1 : 0) +
    (stretch ? 0.3 : 0)
  const amount = Math.round((b.amount * (1 + premium)) / 10000) * 10000
  const dilution = Math.max(
    0,
    b.dilution + [0, 0, 3, 3][id] - (trust >= 80 ? 4 : trust >= 50 ? 2 : 0) - (strength >= 0.8 ? 1 : 0),
  )
  const valuation = dilution ? Math.round((100 * amount) / dilution) : 0
  const after = +(shares(s) * (1 - dilution / 100)).toFixed(3)
  const checks: { ok: boolean; label: string }[] = []
  const need = (ok: boolean, label: string) => checks.push({ ok, label })
  if (financingBoost(s)) need(true, '单项榜首 · 基础报价 +10%')
  if (followOn) need(true, '老股东跟投 · 免约谈')
  else if (id !== 0) need(talked || personal, '本轮会面')
  if (id === 0) {
    need(s.rep >= needed, '声望 ' + s.rep + ' / ' + needed)
    if (n) need(s.done >= n, '交付 ' + s.done + ' / ' + n + ' 单')
    if (stage >= 2) need(!!s.online, 'API 在线')
  }
  if (id === 1) {
    need((s.proof ?? 0) > stage, milestone(stage) + ' 预训练')
    need(!!s.tech.eval, '回归评测')
  }
  if (id === 2) {
    need(!!s.tech.checkpoint, '激活重计算')
    if (stage) need((s.proof ?? 0) >= stage, '预训练 ' + milestone(stage - 1))
    need(s.gpu >= [8, 32, 128, 512][stage], [8, 32, 128, 512][stage] + ' 卡集群')
  }
  if (id === 3) {
    need(!!s.online, 'API 在线')
    const sales = [10_000, 50_000, 120_000, 250_000][stage]
    need(apiSales(s) >= sales, '上月 API ≥ ' + money(sales))
  }
  if (stage >= 1 && id !== 0) need(trust >= [0, 35, 55, 70][stage], '信任 ≥ ' + [0, 35, 55, 70][stage])
  const missing = checks.filter((x) => !x.ok)
  const reason =
    s.round >= rounds.length
      ? '融资已完成'
      : s.life.scandal
        ? '需完成独立盲测'
        : s.deals?.at(-1)?.turn === s.turn
          ? '本月已融资'
          : missing.length
            ? '需' + missing[0].label
            : ''
  return {
    name: b.name,
    amount,
    dilution,
    valuation,
    after,
    reason,
    checks,
    trust,
    followOn,
    stretch,
    lab,
    goal: stretch ? goal(s, id) : undefined,
  }
}
export function reviewPromises(s: Game) {
  const msgs: string[] = []
  for (const d of s.deals ?? []) {
    const p = d.promise
    if (!p || p.result || d.investor === undefined) continue
    const id = d.investor,
      who = investors[id],
      c = contact(s, id)
    const pass = [
      s.done >= p.target,
      p.target > 4 ? (s.frontier ?? 0) >= d.turn : (s.proof ?? 0) >= p.target,
      !!s.project && s.project.cards >= p.target && s.project.lastTrain === s.turn,
      s.ledger.some((e) => e.label === 'API 用量收入' && e.amount >= p.target),
    ][id]
    if (!pass && s.turn < p.due) continue
    p.result = pass ? 'kept' : 'missed'
    c.trust = bounded(c.trust + (pass ? 18 : -30))
    s.rep = bounded(s.rep + (pass ? 4 : -6))
    c.memory = pass ? who.win : who.lose
    const other = [3, 2, 1, 0][id]
    if (pass) {
      const ref = contact(s, other)
      ref.via = who.name
      ref.trust = bounded(ref.trust + 12)
    }
    msgs.push(
      who.name +
        ' · ' +
        (pass
          ? '兑现承诺，信任 +18，声望 +4，已引荐' + investors[other].name
          : '未兑现承诺，信任 −30，声望 −6') +
        '。' +
        c.memory,
    )
  }
  return msgs
}
