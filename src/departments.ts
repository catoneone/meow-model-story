import type { Game, Action } from './game.ts'
import { departments } from './content.ts'
import * as W from './world.ts'

export type Organization = {
  stableMonths: number
  gpuHours: number
  // null is idle. Zero is a paid project that has not yet had its first work shift.
  work: (number | null)[]
}

export const fresh = (): Organization => ({
  stableMonths: 0,
  gpuHours: 0,
  work: departments.map(() => null),
})

// Indexed by target level minus one. Costs use the same ledger units as payroll.
// Evidence is cumulative. Only completed runs count toward model work.
export const tiers = [
  {
    staff: 1,
    cost: 0,
    hours: 0,
    delivery: 0,
    tokens: 0,
    gpu: 0,
    deployment: 20,
    demand: 0,
    contracts: 2,
    research: 0,
    rent: 0,
  },
  {
    staff: 1,
    cost: 65_000,
    hours: 0,
    delivery: 0,
    tokens: 0,
    gpu: 0,
    deployment: 15,
    demand: 15,
    contracts: 2,
    research: 10,
    rent: 12,
  },
  {
    staff: 2,
    cost: 145_000,
    hours: 6,
    delivery: 1,
    tokens: 1,
    gpu: 720,
    deployment: 10,
    demand: 30,
    contracts: 2,
    research: 20,
    rent: 24,
  },
  {
    staff: 3,
    cost: 550_000,
    hours: 15,
    delivery: 3,
    tokens: 100,
    gpu: 11_520,
    deployment: 9,
    demand: 40,
    contracts: 3,
    research: 25,
    rent: 28,
  },
  {
    staff: 5,
    cost: 1_800_000,
    hours: 32,
    delivery: 6,
    tokens: 500,
    gpu: 92_160,
    deployment: 8,
    demand: 50,
    contracts: 3,
    research: 30,
    rent: 32,
  },
  {
    staff: 8,
    cost: 5_500_000,
    hours: 66,
    delivery: 12,
    tokens: 2_000,
    gpu: 368_640,
    deployment: 7,
    demand: 60,
    contracts: 4,
    research: 34,
    rent: 36,
  },
  {
    staff: 12,
    cost: 18_000_000,
    hours: 108,
    delivery: 20,
    tokens: 10_000,
    gpu: 2_949_120,
    deployment: 6,
    demand: 70,
    contracts: 5,
    research: 38,
    rent: 40,
  },
]
export const tier = (level: number) => tiers[Math.min(tiers.length, Math.max(1, level)) - 1]
export const names = [
  ['客户访谈', '产品原型', '交付流程', '并行交付', '客户成功', '跨区交付', '开发者生态'],
  ['模型小试', '实验记录', '训练流水线', '数据工坊', '自动评测', '分布式实验', '联合研究院'],
  ['单机开发', '集群监控', '作业调度', '故障恢复', '多租户集群', '跨区网络', '算力调度中心'],
]
export const members = (s: Game, d: number) => s.team.filter((i) => W.dept(s, i) === d)
export function leader(s: Game, d: number, handsOn = W.supported(s, d)) {
  const lane = W.deptFor[d],
    id = s.life.leaders[lane]
  const person = s.life.roster[id]
  const { fit, efficiency } =
    person && person.firm === 0
      ? W.leadership(s, person, s.life.mode[lane], handsOn)
      : { fit: 0, efficiency: 100 + (handsOn ? W.supportEffect(s, d) : 0) }
  return {
    person: fit ? person : undefined,
    fit,
    efficiency,
    delegated: fit >= 70 && s.life.mode[lane] === 0,
  }
}
// Stored reservations use half-person increments, including older saves.
// A run reserves its crew directly. Monthly tasks book labUsed separately.
export function trainingCrew(s: Game) {
  const p = s.project
  return p && !p.finished && p.cards > 0 ? (p.people ?? 0) : 0
}
export function staffing(s: Game, d: number) {
  const max = members(s, d).length * 2
  return { max, left: Math.max(0, max - s.life.labUsed[d] - (d === 1 ? trainingCrew(s) * 2 : 0)) }
}
export function canAssist(s: Game, d: number, delta: number) {
  if (
    ![0, 1, 2].includes(d) ||
    ![1, -1].includes(delta) ||
    s.review ||
    s.life.ready ||
    s.ending ||
    s.event !== -1
  )
    return false
  const n = s.life.assist?.[d] ?? 0
  return delta === 1 ? s.ap > 0 && n < 3 : n > 0
}
export function assist(s: Game, d: number, delta: number) {
  if (!canAssist(s, d, delta)) return false
  const help = (s.life.assist ??= [0, 0, 0])
  help[d] += delta
  s.ap -= delta
  return true
}
export function completedTokens(s: Game) {
  return s.archive.reduce((sum, r) => sum + r.tokens, 0) + (s.project?.finished ? s.project.tokens : 0)
}
export function criteria(s: Game, d: number, target: number) {
  const t = tier(target),
    head = leader(s, d)
  const count = members(s, d).length
  const checks = [
    { have: count, need: t.staff, label: '成员', go: 'candidates', reason: '需要 ' + t.staff + ' 人' },
  ]
  if (target >= 3) {
    if (d === 0)
      checks.push({
        have: s.done + s.org.stableMonths,
        need: t.delivery,
        label: '交付单数 + API 稳定月数',
        go: 'orders',
        reason: '交付或运营未达标',
      })
    if (d === 1)
      checks.push({
        have: completedTokens(s),
        need: t.tokens,
        label: '训练量',
        go: 'train',
        reason: '训练量未达标',
      })
    if (d === 2)
      checks.push({
        have: s.org.gpuHours,
        need: t.gpu,
        label: '已用卡时',
        go: 'train',
        reason: '累计卡时不足',
      })
  }
  if (target >= 5)
    checks.push(
      target === 5
        ? { have: Number(!!head.person), need: 1, label: '负责人', go: 'lead-' + d, reason: '待任命负责人' }
        : {
            have: head.fit,
            need: 70,
            label: '负责人契合度',
            go: 'lead-' + d,
            reason: head.person ? '契合度需 70%' : '待任命负责人',
          },
    )
  return checks
}
export function plan(s: Game, d: number) {
  const lv = s.levels[d],
    target = lv + 1
  if (target > tiers.length) return
  const next = tier(target),
    progress = s.org.work[d]
  const checks = criteria(s, d, target)
  const missing = checks.find((c) => c.have < c.need)
  const budget = staffing(s, d)
  const left = next.hours - (progress ?? 0)
  const rate = missing ? 0 : Math.min(left, budget.left)
  // The current month's R&D has already taken priority. Later months assume free staff time.
  const months = missing ? 0 : next.hours ? 1 + Math.ceil((left - rate) / budget.max) : 0
  return { target, next, name: names[d][lv], progress, checks, missing, budget, rate, months }
}
export function upgrade(s: Game): Action[] {
  return departments.map((name, d) => {
    const p = plan(s, d)
    const active = !!p && p.progress !== null
    return {
      id: 'dept' + d,
      type: '团队',
      title: name + ' · ' + (p?.name ?? '建设'),
      cost: !p || active ? 0 : p.next.cost,
      reason: !p ? '已建成' : active ? '建设中' : p.missing?.reason || '',
      complete: () => {
        if (!p) return ''
        if (!p.next.hours) {
          s.levels[d] = p.target
          return name + '升至 Lv.' + p.target + '。'
        }
        s.org.work[d] = 0
        return name + '启动「' + p.name + '」，月底由空闲成员推进。'
      },
    }
  })
}

// Run once after training settles and before staff time resets. No project can
// spend hours already used in the lab or borrow hours from another department.
export function advance(s: Game, gpuHours: number, stable: boolean) {
  s.org.gpuHours += gpuHours
  if (stable) s.org.stableMonths++
  const messages: string[] = []
  departments.forEach((name, d) => {
    if (s.org.work[d] === null) return
    const p = plan(s, d)
    if (!p || p.progress === null) return
    const done = p.progress + p.rate
    const title = name + ' · ' + p.name
    if (done >= p.next.hours) {
      s.org.work[d] = null
      s.levels[d] = p.target
      messages.push(title + '建成，升至 Lv.' + p.target + '。')
    } else {
      s.org.work[d] = done
      const status = p.missing?.reason || (!p.rate ? '全员已分配' : '本月 +' + p.rate / 2)
      messages.push(title + '　' + done / 2 + ' / ' + p.next.hours / 2 + ' 人月，' + status + '。')
    }
  })
  return messages
}
