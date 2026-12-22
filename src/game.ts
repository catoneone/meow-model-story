import {
  contracts,
  staff,
  metrics,
  plans,
  stages,
  events,
  regional,
  origins,
  regions,
  responses,
  tech,
  departments,
  type Issue,
  type Choice,
} from './content.ts'
import { lanes } from './cards.ts'
import * as W from './world.ts'
import * as R from './research-plan.ts'
export {
  labWork,
  studyFor,
  experimentBoost,
  projection,
  estimate as studyEstimate,
  limits as studyLimits,
  reassign as adjustStudy,
  type Funding,
} from './research-plan.ts'
import * as D from './departments.ts'
export const { members, staffing, upgrade } = D
import * as O from './offices.ts'
import * as F from './finance.ts'
import * as B from './assessment.ts'
import * as Learning from './learning.ts'
export { rounds, shares } from './finance.ts'
import { incidents, offset } from './stories.ts'
import { headlines, unlock, turnOf } from './history.ts'
import { compact, money, legacyText } from './usd.ts'
import { defaultName } from './naming.ts'
export { compact, money }
export const signed = (n: number) => (n > 0 ? '+' : '') + money(n)
export const pad = (n: number) => String(n).padStart(2, '0')
const clamp = (n: number, high = 100) => Math.max(0, Math.min(n, high))
import * as T from './training.ts'
import { HOURS, severity, chipName, free, reserved } from './training.ts'
export { HOURS, severity, chipName, free } from './training.ts'
import * as End from './fates.ts'

export type Order = {
  id: number
  kind: number
  price: number
  need: number[]
  rep: number
  due: number
  accepted: boolean
  work: number
  source?: string
}
export type Feed = {
  turn: number
  text: string
  type: '公司' | '研发' | '财务' | '订单' | '行业' | '运营' | '团队' | '目标' | '算力'
}
export type Ledger = { label: string; amount: number; kind: 'sales' | 'outlay' | 'finance' | 'bonus' }
export type Study = {
  department: number
  staff: number
  progress: number
  elapsed: number
  plan: R.Funding
  paused?: boolean
  key: string
  response?: [Issue, number]
  target?: number
  cost: number
  hours: number
  stats: number[]
}
export type Report = {
  studies?: string[]
  ongoing?: { key: string; progress: number; delta: number }[]
  world?: ReturnType<typeof W.advanceWorld>
  turn: number
  start: number
  entries: Ledger[]
  profit: number
  balance: number
  failures: number
  api: string
  training?: string
}
export type Game = {
  coaching?: boolean
  tutorial?: import('./tutorial.ts').Tutorial
  version: 2
  lease: O.Lease
  life: W.Life
  insight: number
  risk: number[]
  support: { cost: number; end: number }[]
  region: number
  origin: number
  levels: number[]
  org: D.Organization
  tech: Record<string, number>
  trials?: string[]
  practiced?: string[]
  labScores?: Record<string, number>
  studies?: Study[]
  chip?: T.Chip
  project?: T.Project
  trained: number
  archive: T.RunRecord[]
  pending?: { gpu: number; at: number; chip?: T.Chip }
  issues: Partial<Record<Issue, number>>
  assisted: Issue[]
  name: string
  turn: number
  cash: number
  rep: number
  gpu: number
  used: number
  team: number[]
  desks: number[]
  floor?: number
  ap: number
  capacity: number
  model: number
  currentId?: number
  bias?: number[]
  demo?: boolean
  interviewedClient?: boolean // Honor an outstanding first-demo quote from an older save.
  rev: number
  stats: number[]
  plan: number
  online: number
  launched: boolean
  demand: number
  push: boolean
  round: number
  backing?: number
  proof?: number
  deals?: F.Deal[]
  contacts?: F.Contact[]
  frontier?: number
  researchSuccess?: boolean
  activeSize?: number
  premium?: number
  packs?: number
  grant?: boolean
  debt?: number
  orders: Order[]
  serial: number
  clients?: { kind: number; via: string; first: number; completed: number }[]
  exams?: B.TestResult[]
  trophies?: B.RecordNews[]
  leads?: { source: string; kind: number }[]
  secondIntro?: boolean
  done: number
  goalPath?: import('./roadmap.ts').Path
  stage: number
  log: Feed[]
  ledger: Ledger[]
  start: number
  reports: Report[]
  event: number
  review: boolean
  ending: '' | 'miss' | End.Ending
  endless: boolean
}
export function init(name = defaultName, region = 0, origin = 0, seed?: number): Game {
  const profile = origins[origin]
  const s: Game = {
    version: 2,
    lease: O.startingLease(4),
    life: W.createLife({ region, origin, team: [0, 1, 2, 3], turn: 1 }, seed),
    trained: 0,
    archive: [],
    insight: origin === 1 ? 6 : 4,
    risk: [0, 0, 0],
    support: [],
    region,
    origin,
    org: D.fresh(),
    levels: departments.map((_, i) => (i === profile.department ? profile.level : 1)),
    tech: origin === 1 ? { math: 1 } : {},
    issues: {},
    assisted: [],
    name,
    turn: 1,
    cash: profile.cash,
    rep: profile.rep,
    gpu: profile.cards,
    used: 0,
    team: [0, 1, 2, 3],
    desks: [0, 1, 2, 3, -1, -1, -1, -1],
    ap: 8,
    capacity: 8,
    model: 0,
    rev: 0,
    stats: [0, 0, 0],
    demo: false,
    plan: 1,
    online: 0,
    launched: false,
    demand: profile.demand * 4,
    push: false,
    round: 0,
    backing: profile.backing ?? 0,
    proof: 0,
    deals: [],
    contacts: F.initContacts(),
    orders: [],
    serial: 0,
    done: 0,
    stage: 0,
    log: [],
    ledger: [],
    start: profile.cash,
    reports: [],
    event: -1,
    review: false,
    ending: '',
    endless: false,
  }
  note(s, '公司', regions[region].city + ' · ' + W.founderTitle(s) + '，4 人团队成立。')
  note(s, '行业', 'ChatGPT 发布，企业开始探索对话助手。')
  note(
    s,
    '财务',
    s.backing
      ? '现金 ' + compact(s.cash) + '，另有 ' + compact(s.backing) + ' 训练专款。'
      : '创始资金 ' + money(s.cash) + ' 已到账。',
  )
  note(s, '研发', '林澈在白板上写下了第一个目标，训练自己的基础模型。')
  note(s, '团队', '方夏约你去吃面。日程里留 2 格赴约，月底见。')
  return s
}

// A playable startup starts before signing its first lease. The usual init()
// snapshot also supports established-company scenarios and balance simulations.
export function founding(...args: Parameters<typeof init>) {
  const s = init(...args)
  s.gpu = 0
  return s
}
export const firstFleet = (s: Game) => origins[s.origin].cards

const schoolRenames = new Map([
  ['北景大学', '北鲸大学'],
  ['上海胶大', '上海焦糖大学'],
  ['西安胶大', '西安焦糖大学'],
])

export function hydrate(s: Game) {
  // Refund time reserved by the retired first-month options, once per save.
  if ('kickoff' in s) {
    if (s.turn === 1 && Array.isArray(s.kickoff)) s.ap = Math.min(s.capacity, s.ap + 2 * s.kickoff.length)
    delete s.kickoff
  }
  if (s.project && !s.online) s.project.infra = 0
  // A missed calendar target in a v2 save no longer blocks the next month.
  if (s.ending === 'miss') s.ending = ''
  if (!s.lease) {
    s.lease = O.startingLease(s.team.length)
    note(s, '公司', '办公室改为自主租赁。按在职人数保留足够的工位，免收首次搬迁费。')
  }
  s.desks = O.seating(s)
  s.trained ??= 0
  s.archive ??= []
  if (s.exams?.some((r) => !r.stamp.startsWith('v3/'))) {
    s.exams = s.exams.filter((r) => r.stamp.startsWith('v3/'))
    note(s, '行业', '评测口径更新。旧版成绩退出公开榜，请在评测室重新送测。历史荣誉保留。')
  }
  s.proof ??= Math.max(0, ...s.archive.map(F.proof), s.project?.finished ? F.proof(s.project) : 0)
  // Earlier saves held a single deployed model outside the training history.
  if (s.demo === undefined) {
    s.demo = !!s.model
    for (const [i, r] of [...s.archive].reverse().entries()) {
      r.id = i + 1
      r.name = '实验-' + (i + 1) + '-' + T.scaleName(r.size)
    }
    if (s.model) {
      const prior = s.archive.find((r) => r.deployed && r.size === s.model)
      const record: T.RunRecord = prior ?? {
        id: s.archive.length + 1,
        route: 0,
        turn: 1,
        tokens: 0,
        months: 0,
        paid: 0,
        spend: 0,
        name: '',
        size: s.model,
        stats: [],
        deployed: true,
      }
      Object.assign(record, {
        name: 'Seed-' + T.scaleName(s.model),
        activated: s.activeSize,
        stats: [...s.stats],
        rev: s.rev,
        premium: s.premium,
      })
      if (!prior) s.archive.unshift(record)
      s.currentId = record.id
      if (s.project?.route && !s.project.source) s.project.source = record.id
    }
  }
  if (!s.org) {
    s.org = D.fresh()
    // Old runs store months, but no per-month card counts. Credit one card per recorded
    // training or API month as a lower bound without awarding idle rentals.
    const live = s.reports.filter((r) => r.api)
    s.org.stableMonths = live.filter((r) => r.api.includes('服务稳定')).length
    s.org.gpuHours =
      HOURS * (live.length + (s.project?.months ?? 0) + s.archive.reduce((n, r) => n + r.months, 0))
  }
  if (!s.clients && s.orders.length)
    s.clients = s.orders.map((o) => ({
      kind: o.kind,
      via: o.source ?? '既有客户',
      first: Math.max(1, o.due - 2),
      completed: 0,
    }))
  s.contacts ??= F.initContacts()
  s.deals ??= []
  for (const entry of s.log) entry.text = legacyText(entry.text)
  for (const d of s.deals) if (d.promise) d.promise.label = legacyText(d.promise.label)
  s.backing ??= origins[s.origin].backing ?? 0
  if (!s.life) {
    s.life = W.createLife(s, 0x202212 + s.turn * 137 + s.origin + s.region * 3)
    s.capacity += 5
    s.ap += 5
    note(s, '公司', '原进度已保留，新增日程、关系网和同行动态。')
  }
  s.life.labUsed ??= [0, 0, 0]
  W.upgradeContacts(s)
  T.reconcileCrew(s)
  R.migrate(s)
  s.life.trips ??= [-4, -4, -4]
  s.life.pitch ??= false
  for (const person of s.life.roster) {
    const school = schoolRenames.get(person.school)
    if (!school) continue
    person.school = school
    for (const link of person.links) if (link.kind === 0) link.via = school
  }
  return s
}
export function note(s: Game, type: Feed['type'], text: string) {
  s.log.unshift({ turn: s.turn, type, text })
  if (s.log.length > 180) s.log.pop()
}
function book(
  s: Game,
  label: string,
  amount: number,
  kind: Ledger['kind'] = amount > 0 ? 'sales' : 'outlay',
) {
  s.cash += amount
  if (amount) s.ledger.push({ label, amount, kind })
}
// Pay in the founder's committed funds only against an actual training bill.
// The corresponding cost stays in operating cash flow, with no duplicate GPU charge.
function drawBacking(s: Game, bill: number) {
  const amount = Math.min(s.backing ?? 0, bill)
  if (!amount) return
  s.backing = (s.backing ?? 0) - amount
  book(s, '量化自投 · 训练专款', amount, 'finance')
}
function newOrder(s: Game, source: string, preferred?: number, intro = false) {
  if (!s.model || s.orders.length >= contracts.length) return

  const id = s.serial++
  let kind = id < 3 ? id : (id * 7 + Math.floor(id / 12) * 5) % contracts.length
  if (preferred !== undefined) kind = preferred
  const clients = (s.clients ??= [])
  const known = (k: number) => clients.some((c) => c.kind === k)
  const free = Array.from(contracts, (_, i) => (kind + i) % contracts.length).filter(
    (k) => !s.orders.some((o) => o.kind === k),
  )
  kind = preferred === undefined ? (free.find((k) => !known(k)) ?? free[0]) : free[0]
  if (!known(kind)) clients.push({ kind, first: s.turn, via: source, completed: 0 })
  else if (source === '产品部走访') source = '老客户回访'
  const c = contracts[kind]
  const tier = Math.min(4, Math.floor((s.turn - 1) / 7) + (s.rep >= 45 ? 1 : 0))
  const difficulty = intro ? 0 : Math.max(0, tier - (id % 3 === 0 ? 1 : 0))
  const need = c.need.map((n, i) =>
    Math.min(
      97,
      (intro ? Math.min(n, [42, 48, 55][i]) : n) +
        [10, 8, 7][i] * difficulty +
        (s.life.waves[1] >= 0 ? 2 : 0),
    ),
  )
  const price =
    Math.round(
      ((c.price + 11000 * difficulty) *
        3.2 *
        regions[s.region].quote *
        (1 + (s.premium ?? 0) / 100) *
        (s.tech.domain ? 1.1 : 1) *
        (s.tech.enterprise ? 1.12 : 1) *
        (s.tech.vision ? 1.08 : 1) *
        (s.tech.grounding ? 1.06 : 1) *
        (s.life.waves[1] === 0 ? 1.12 : 1) *
        (s.turn >= 22 ? 1.1 : 1) *
        (s.team.includes(8) ? 1.15 : 1)) /
        100,
    ) * 100
  s.orders.push({
    source,
    id,
    kind,
    need,
    price: intro && s.interviewedClient ? Math.round(price * 1.15) : price,
    rep: c.rep + difficulty,
    work: price >= 460000 ? 1 : 0,
    due: s.turn + 2,
    accepted: false,
  })
  return client(s, kind)
}
function incoming(s: Game) {
  if (!s.model) return
  while (s.leads?.length) {
    const lead = s.leads[0]
    const name = newOrder(s, lead.source, lead.kind)
    if (!name) return
    note(s, '订单', lead.source + ' · ' + name + ' 发来了新需求。')
    s.leads.shift()
  }
}
export const deposit = (o: Order) => Math.round(o.price * 0.3)
export const penalty = (o: Order) => Math.round(o.price * 0.4)
export const deployment = (s: Game, o: Order) =>
  Math.round(
    ((o.price * D.tier(s.levels[0]).deployment) / 100) *
      (s.tech.rag ? 0.85 : 1) *
      (s.tech.rerank ? 0.9 : 1) *
      (s.life.waves[1] >= 0 ? 0.8 : 1),
  )
export const maintenance = (o: Order) => Math.round(o.price * (o.price >= 460000 ? 0.06 : 0.03))
export const upkeep = (s: Game) =>
  Math.round(s.support.reduce((n, p) => n + p.cost, 0) * (s.tech.support ? 0.75 : 1))
export const waiting = (s: Game, o: Order) =>
  o.accepted && o.price >= 300000 && o.due === s.turn + duration(o) - 1
export const duration = (o: Order) => (o.price >= 460000 ? 4 : 3)
export function qualifications(o: Order) {
  if (o.id < 9 || o.id % 3 === 0 || o.price < 460000) return []
  if ([1, 5, 10].includes(o.kind)) return ['math', 'trace', 'grpo', 'rl']
  if ([2, 3, 7].includes(o.kind)) return ['quant', 'cache', 'route']
  if ([4, 8, 9].includes(o.kind)) return ['context', 'domain']
  return ['rlhf', 'dpo', 'distill']
}
export const qualified = (s: Game, o: Order) =>
  !qualifications(o).length || qualifications(o).some((k) => s.tech[k])
export const issues = (s: Game) => Object.keys(s.issues) as Issue[]
export const activeIssues = (s: Game) => issues(s).filter((id) => severity(s, id))
export const effect = (s: Game, id: Issue) =>
  [responses[id].result, responses[id].partial, responses[id].impact][severity(s, id)]
export const salary = (s: Game, i: number) =>
  Math.round(W.salaryBase(s, i) * regions[s.region].wage * [1, 1.12, 1.25][severity(s, 'wage')])
export const payroll = (s: Game) => s.team.reduce((n, id) => n + salary(s, id), 0)
export const rentRate = (s: Game, chip = chipName(s)) =>
  Math.round(
    regions[s.region].rate *
      T.priceFactor(s, chip) *
      (1 - D.tier(s.levels[2]).rent / 100) *
      (s.life.waves[2] === 0 ? 0.85 : 1) *
      [1, 1.2, 1.4][severity(s, 'cloud')] *
      100,
  ) / 100
export const hardware = (s: Game, cards = s.gpu, chip = chipName(s)) =>
  Math.round(cards * rentRate(s, chip) * HOURS)
export const limit = (s: Game, i: number) =>
  i === 0 ? T.abilityLimit(s.model, !!s.tech.base, T.current(s)?.trace?.refinement) : 100
export const modelName = (s: Game) =>
  T.current(s)?.name ??
  (s.model
    ? 'Seed-' + T.scaleName(s.model)
    : s.project?.finished
      ? '待命名'
      : s.project
        ? '训练中'
        : '暂无模型')
export const modelVersion = (s: Game) =>
  s.model ? T.scaleName(s.model) : s.project ? T.percent(s.project) + '%' : ''
export const firstStep = (s: Game) =>
  !s.gpu
    ? '租第一批显卡'
    : !s.model
      ? s.project?.finished
        ? '命名基础模型'
        : s.project
          ? '查看训练进度'
          : s.archive.length
            ? '启用已有模型'
            : '训练基础模型'
      : !s.demo
        ? '认识第一位客户'
        : ''
export const orderField = (o: Order) => [0, 2, 5, 4, 0, 1, 4, 0, 3, 5, 0, 5][o.kind]
export const orderSkills = (s: Game, o: Order) => [T.scores(s)[orderField(o)], s.stats[1], s.stats[2]]
export const orderCriteria = (o: Order) => [T.fields[orderField(o)], metrics[1], metrics[2]]
export function introduction(s: Game, follow = false) {
  const source = follow
    ? '老客户转介绍'
    : s.life.tales > 0
      ? '方夏的饭局'
      : ['前同事牵线', '校友群求助', '机房老朋友', '量化老客户'][s.origin]
  const kind = follow
    ? s.clients?.some((c) => c.kind === 2)
      ? 1
      : 2
    : [0, 0, 5, 1, 8, 3, 2][T.current(s)?.focus ?? 0]
  const title = follow ? '发票还没开，客户先拉了个群' : '第一个愿意付钱的人'
  const text = follow
    ? kind === 2
      ? '许晴收到一条语音。「你们那个助手能读运单吗？隔壁做物流的朋友，每天要从群里复制三千条地址。」'
      : '许晴转来一段语音。「我们群里有位数学老师，想问问你们的模型会不会给学生讲错题。」'
    : (s.life.tales > 0
        ? '方夏把面碗往旁边一推。「群里那位刚给我回消息了。」'
        : [
            '老同事把你拉进一个只有三个人的群，群名叫「这个月一定上线」。',
            '导师发来一张截图。校友群里有人问，谁家的模型能处理一点真实业务。',
            '机房值班的老朋友说，楼上的客户天天来问那几张卡到底在跑什么。',
            '以前一起核对净值的客户打来电话。「你们现在除了算收益，还能算点别的吗？」',
          ][s.origin]) + ' 对方说，别做 PPT 了，拿一份真实样本试试。'
  if (!follow && s.interviewedClient)
    return {
      source: '许晴的客户访谈',
      kind,
      title,
      text: '上回聊过的客户又发来一份样本。「之前说的那套流程，能现场跑一遍吗？跑通了，试用预算多给 15%。」',
    }
  return { source, kind, title, text }
}
export function showcase(s: Game, follow = false): Action {
  const t = introduction(s, follow)
  return {
    id: follow ? 'referral' : 'showcase',
    title: follow ? '接下引荐' : '演示模型',
    type: '订单',
    reason: !s.model
      ? '请先启用模型'
      : s.orders.length >= contracts.length
        ? '客户均在洽谈'
        : follow
          ? !s.demo || !s.done
            ? '先交付首单'
            : s.secondIntro
              ? '已引荐'
              : ''
          : s.demo
            ? '已演示'
            : '',
    complete: () => {
      if (follow) s.secondIntro = true
      else s.demo = true
      const name = newOrder(s, t.source, t.kind, true)
      if (!follow) delete s.interviewedClient
      const message = (name ?? '客户') + ' 看完 ' + modelName(s) + ' 的演示，发来了试用需求。'
      W.remember(s, {
        turn: s.turn,
        kind: '创业插曲',
        photo: follow ? 4 : 7,
        title: t.title,
        text: t.text,
        choice: follow ? '把许晴拉进群' : '带着模型做现场演示',
        result: message,
      })
      return message
    },
  }
}
export function prospect(s: Game): Action {
  const full = s.orders.filter((o) => !o.accepted).length >= 3
  return {
    id: 'prospect',
    title: '走访新客户',
    type: '订单',
    labor: [0, 0.5],
    reason: !s.demo ? '先认识第一位客户' : full ? '待签项目已满' : '',
    complete: () => {
      const name = newOrder(s, '产品部走访')
      return '产品部带回了 ' + name + ' 的需求。'
    },
  }
}
function measurement(s: Game, id: string): Action | undefined {
  const matched = /^(test|share)-(\d+)-([a-z]+)$/.exec(id)
  if (!matched) return
  const [, action, model, key] = matched
  const publish = action === 'share'
  const tests = (
    key === 'all' && !publish
      ? B.available(s)
          .map((e) => B.evaluate(s, +model, e.key, false))
          .filter((p) => p && !p.fresh && p.reason !== '需编程智能体')
      : [B.evaluate(s, +model, key, publish)]
  ).filter((p): p is NonNullable<typeof p> => !!p)
  if (!tests.length) return
  const plan = tests[0]
  return {
    id,
    title: publish ? '公开成绩' : '模型评测',
    type: publish ? '行业' : '研发',
    hours: publish ? 0 : tests.reduce((sum, x) => sum + x.hours, 0),
    reason: tests.find((x) => x.reason)?.reason,
    complete: () => {
      if (!publish) {
        for (const t of tests) {
          const records = (s.exams ??= [])
          records.unshift({
            model: t.run.id,
            key: t.e.key,
            turn: s.turn,
            stamp: t.signature,
            value: B.grade(t.row, t.e, s),
            hours: t.hours,
          })
        }
        return plan.run.name + ' 完成 ' + tests.length + ' 项评测，成绩仅内部可见。'
      }
      const { e, previous, preview, run } = plan
      if (!previous || !preview) return ''
      previous.published = s.turn
      previous.place = preview.place
      const before = s.rep
      s.rep = clamp(s.rep + preview.rep)
      const msg =
        run.name +
        ' · ' +
        e.name +
        ' ' +
        B.formatted(previous.value, e) +
        '，公开榜第 ' +
        preview.place +
        ' 名。'
      if (preview.lead) {
        const source = e.name + ' 榜首来函'
        const name = newOrder(s, source, e.client)
        if (!name) (s.leads ??= []).push({ source, kind: e.client })
        const order = name ? name + ' 看完榜单，发来了试用需求。' : '有客户来函，启用模型后可在商务订单查看。'
        const news = (s.trophies ??= [])
        news.unshift({
          model: run.id,
          key: e.key,
          turn: s.turn,
          value: previous.value,
          order,
          round: s.round,
          rep: s.rep - before,
        })
        W.addNews(s, msg + order)
        W.remember(s, {
          kind: '创业插曲',
          turn: s.turn,
          title: run.name + ' 登顶 ' + e.name,
          text: msg,
          photo: 1,
          choice: '公开评测成绩',
          result: order + (s.round < 4 ? ' 本轮融资报价加成持续三个月。' : ''),
        })
        note(s, '订单', order)
      }
      return msg
    },
  }
}
export const progress = (s: Game) =>
  [s.done, Number(s.launched), s.done, s.rep, Number(s.model >= 14)][s.stage]
export function service(s: Game, online = s.online, plan = s.plan) {
  const p = plans[plan]
  const throughput = Math.round(
    4 *
      (90 + s.stats[1] * 3) *
      (s.tech.cache ? 1.2 : 1) *
      (s.tech.route ? 1.25 : 1) *
      (s.tech.spec ? 1.2 : 1) *
      (s.tech.paged ? 1.15 : 1) *
      (s.tech.batch ? 1.18 : 1) *
      (s.tech.kvpress ? 1.1 : 1) *
      (online >= 8 && s.tech.split ? 1.2 : 1) *
      (T.current(s)?.trace?.methods.includes('gqa') ? 1.08 : 1) *
      [1, 0.9, 0.7][severity(s, 'ascend')] *
      [1, 0.9, 0.75][severity(s, 'power')] *
      (s.team.includes(6) ? 1.4 : 1) *
      T.apiScale(s.activeSize ?? s.model) *
      (s.activeSize ? 0.8 : 1) *
      T.speed(s) *
      (reserved(s) && s.project!.infra === 1 ? 1.25 : 1),
  )
  const capacity = online < T.minOnline(s) ? 0 : throughput * online
  const wanted = Math.round(
    s.demand *
      p.demand *
      (s.tech.context ? 1.15 : 1) *
      (s.tech.sdk ? 1.15 : 1) *
      (s.tech.pilot ? 1.08 : 1) *
      (s.tech.consensus ? 1.06 : 1) *
      (s.life.waves[2] >= 0 ? 1.45 : 1) *
      (1 + D.tier(s.levels[0]).demand / 100) *
      ((T.scores(s)[0] * 0.6 + T.scores(s)[4] * 0.4) / 42) *
      (0.85 + s.rep / 100),
  )
  const volume = Math.min(capacity, wanted)
  const income = Math.round(volume * (0.8 * p.input + 0.2 * p.output) * (s.life.waves[2] >= 0 ? 0.8 : 1))
  const overload = online > 0 && wanted > capacity * 1.2
  const rep =
    !online || !s.model
      ? 0
      : overload
        ? s.tech.monitor
          ? -1
          : -2
        : s.stats[2] >= 90
          ? 2
          : s.stats[2] < 50
            ? s.tech.canary
              ? 0
              : -1
            : 1
  return { throughput, capacity, wanted, volume, income, rep, overload }
}

export function forecast(s: Game) {
  const api = service(s)
  const due = s.orders.filter((o) => o.accepted && o.due <= s.turn)
  const fees = due.reduce((n, o) => n + penalty(o), 0)
  const burn = payment(s) + payroll(s) + O.rent(s) + hardware(s) + upkeep(s) - api.income
  const afterRep = clamp(clamp(s.rep + api.rep) - 5 * due.length)
  const migration = R.studyFor(s, '14b')
  const large =
    s.model >= 14 ||
    !!(migration?.target && migration.target === s.currentId && R.projection(s, migration).months === 1)
  const bonus =
    s.stage === 3 && afterRep >= 60
      ? stages[3].reward + (large ? stages[4].reward : 0)
      : s.stage === 4 && large
        ? stages[4].reward
        : 0
  const draw = Math.min(s.backing ?? 0, hardware(s, reserved(s)))
  const delta = bonus + draw - burn - fees
  return { api, due, fees, burn, draw, bonus, delta, end: s.cash + delta }
}
// Keep prices, API volume and workload fixed. The full cluster is paid once per month.
// For a draft, quote the smallest sufficient lease without changing the current one.
export function trainingBudget(s: Game, plan: T.Plan) {
  const { months } = T.estimate(s, plan, s.project?.done ?? 0)
  const needed = plan.cards + s.online + Math.ceil(s.used / HOURS)
  const fleet = T.sizes.find((n) => n >= Math.max(s.gpu, needed))
  if (!fleet || !Number.isFinite(months) || months <= 0) return
  const paid = s.project ? 0 : T.dataCost(s, plan)
  const rent = hardware(s, plan.cards) * months
  const cost = paid + rent
  const draw = Math.min(s.backing ?? 0, cost)
  const f = forecast(s)
  const monthly = payroll(s) + O.rent(s) + hardware(s, fleet) - f.api.income
  const support = s.support.reduce((sum, item) => sum + item.cost * clamp(item.end - s.turn + 1, months), 0)
  const bills =
    monthly * months +
    Math.round(support * (s.tech.support ? 0.75 : 1)) +
    Math.min(months, s.debt ?? 0) * payment(s) +
    f.fees -
    f.bonus
  return { paid, rent, cost, draw, fleet, months, balance: s.cash - bills - paid + draw }
}

export function runway(s: Game) {
  const { burn, draw } = forecast(s)
  if (burn <= 0) return Infinity
  const remaining = s.project && draw ? (trainingBudget(s, s.project)?.draw ?? 0) : 0
  const whileTraining = burn > draw ? s.cash / (burn - draw) : Infinity
  return Math.min(whileTraining, (s.cash + remaining) / burn)
}
export const reserveGoal = (s: Game) =>
  6 * (payroll(s) + hardware(s) + O.rent(s) + upkeep(s)) + (s.debt ?? 0) * payment(s)
export const researchWin = (s: Game) => !!s.frontier && !!s.tech.audit && s.cash >= reserveGoal(s)
export const lastQuarter = (s: Game) => s.reports.slice(-3).reduce((n, r) => n + r.profit, 0)
export const businessWin = (s: Game) => s.rep >= 60 && s.reports.length >= 3 && lastQuarter(s) > 0
export function rsiRequirement(s: Game) {
  if (!s.frontier) return '需 1T × 10T 预训练'
  if (s.model < 1000) return '需启用 1T 模型'
  if (T.scores(s)[1] < 80) return '需编程 80'
  return ''
}
export function finishReason(s: Game, choice: End.Decision) {
  const profit = s.reports.length >= 3 && lastQuarter(s) > 0
  switch (choice) {
    case 'rest':
      return End.needsBreak(s) ? '' : '心态 ≤ 25 或连续两月透支'
    case 'handover':
      return !End.successors(s).length ? '负责人信任 ≥ 75' : profit ? '' : '近三月经营净现金流为正'
    case 'sale':
      return s.done < 8
        ? '交付 ' + s.done + ' / 8 单'
        : s.rep < 65
          ? '声望 ' + s.rep + ' / 65'
          : !profit
            ? '近三月经营净现金流为正'
            : W.issueCount(s)
              ? '需解决长期问题'
              : End.buyout(s).proceeds
                ? ''
                : '需销售收入'
    case 'win':
      return W.issueCount(s) ? '需解决长期问题' : businessWin(s) || researchWin(s) ? '' : '经营或研究达标'
    case 'control':
    case 'share':
    case 'space':
      if (!s.tech.rsi) return '尚未掌握 RSI'
      if (rsiRequirement(s)) return rsiRequirement(s)
      if (choice === 'space') {
        if (End.checks(s, choice).length) return '需完成五项对齐研究'
        if (End.idleCards(s) < 256) return '空闲旗舰卡折算 ' + End.idleCards(s) + ' / 256'
      }
      return ''
    default:
      return '无此选项'
  }
}
export function finish(s: Game, choice: End.Decision) {
  if (s.ending || s.review || s.life.ready || s.event !== -1 || finishReason(s, choice)) return false
  if (choice === 'win') s.researchSuccess = researchWin(s)
  s.ending =
    choice === 'share' || choice === 'space' || choice === 'control' ? End.outcome(s, choice) : choice
  note(s, '目标', End.cards[s.ending].title + ' · ' + End.cards[s.ending].line)
  return true
}
export function award(s: Game) {
  const awards = []
  while (s.stage < stages.length && progress(s) >= stages[s.stage].target) {
    const g = stages[s.stage++]
    book(s, '里程碑奖励', g.reward, 'bonus')
    note(s, '目标', g.title + '，奖励 ' + money(g.reward) + '！')
    awards.push(g.reward)
  }
  return awards.reduce((v, n) => v + n, 0)
}
export type Action = {
  charge?: boolean
  id: string
  title: string
  labor?: [number, number]
  cost?: number
  hours?: number
  reason?: string
  type: Feed['type']
  complete: () => string
  stats?: number[]
}
function adjust(s: Game, stats: number[]) {
  s.stats = s.stats.map((n, i) => clamp(n + stats[i], limit(s, i)))
}
// Empirical progress is independent of the historical release calendar.
export const knowledge = (s: Game) => s.insight + 3 * (s.levels[1] - 1) + 2 * (members(s, 1).length - 1)
const thresholds: Record<string, number> = {
  dpo: 18,
  '14b': 25,
  context: 28,
  grpo: 46,
  mid: 52,
  rl: 60,
  trace: 66,
  route: 74,
  autolab: 68,
  reward: 28,
  council: 44,
  veto: 38,
  redteam: 50,
  interpret: 64,
  rsi: 96,
}
export const known = (s: Game, key: string) => {
  const m = unlock(key)
  return m !== undefined && s.turn >= turnOf(m.date)
}
export const threshold = (s: Game, key: string) =>
  Math.max(0, (thresholds[key] ?? techByKey.get(key)?.insight ?? 0) - (known(s, key) ? 8 : 0))
const techByKey = new Map(tech.map((t) => [t.key, t]))
export function prerequisites(key: string) {
  const t = techByKey.get(key)
  return [t?.requires, t?.also].filter((v): v is string => !!v)
}
// Discovery depends on research progress. Monthly shortages only disable the action.
export function catalog(s: Game) {
  return lanes
    .map(([title, items], id) => {
      const keys = items.split(' ')
      return {
        id,
        title,
        stage: techByKey.get(keys[0])!.stage,
        keys: keys.filter((key) => discovered(s, key)),
      }
    })
    .filter((row) => row.keys.length)
}
export function trackOpen(s: Game, stage: number) {
  if (stage === 4) return W.issueCount(s) > 0
  return tech.some((t) => t.stage === stage && discovered(s, t.key))
}
export function discovered(s: Game, key: string) {
  const t = techByKey.get(key)
  if (!t) return false
  if (s.tech[key] || R.studyFor(s, key)) return true
  if (
    !s.model &&
    (![0, 5, 7].includes(t.stage) ||
      ['base', '14b', 'moe', 'context', 'domain', 'mid', 'synth', 'rope'].includes(key))
  )
    return false
  if (t.stage === 6 && !s.tech.pilot && !s.tech.repo) return false
  if ((t.dept && s.levels[1] < t.dept) || (t.min && (t.stage === 6 ? T.scores(s)[1] : s.stats[0]) < t.min))
    return false
  return knowledge(s) >= threshold(s, key) && prerequisites(key).every((pre) => !!s.tech[pre])
}
export const monthlyInsight = (s: Game) =>
  1 + (s.tech.autolab ? 2 : 0) + (s.tech.ablate ? 2 : 0) + (s.tech.replicate ? 2 : 0)
// Links from an incident or an order can lead to an undiscovered project. Offer
// the first actionable prerequisite without revealing the rest of the branch.
export function researchStep(s: Game, key: string): string | undefined {
  if (discovered(s, key)) return key
  for (const pre of prerequisites(key)) {
    if (s.tech[pre]) continue
    const step = researchStep(s, pre)
    if (step) return step
  }
}
function pendingResearch(s: Game) {
  return tech.filter((t) => !discovered(s, t.key))
}
function newResearch(s: Game, before: typeof tech) {
  const fresh = before.filter((t) => discovered(s, t.key))
  if (!fresh.length) return ''
  const names = fresh
    .slice(0, 2)
    .map((t) => t.name)
    .join('、')
  return '新方向 · ' + names + (fresh.length > 2 ? '等 ' + fresh.length + ' 项' : '')
}
export const gain = (key: string) =>
  key.startsWith('fix-')
    ? 0
    : ['eval', 'quant'].includes(key)
      ? 1
      : ['base', 'grpo', 'rl', '14b', 'trace'].includes(key)
        ? 4
        : 2
function startStudy(
  s: Game,
  name: string,
  study: Pick<Study, 'key' | 'stats' | 'target' | 'cost' | 'response'>,
  funding: R.Funding,
) {
  const job: Study = {
    ...study,
    ...funding,
    department: R.needs(s, study.key).d,
    progress: 0,
    elapsed: 0,
    plan: { ...funding },
  }
  ;(s.studies ??= []).push(job)
  const eta = R.projection(s, job).months
  return name + '已立项，' + (eta === 1 ? '月底完成。' : '预计 ' + eta + ' 个月。')
}
export function research(s: Game, custom?: { key: string; plan: R.Funding }): Action[] {
  return tech.map((t) => {
    const n = s.tech[t.key] || 0
    const limitPlan = R.limits(s, t.key)
    const lab = limitPlan.ref
    const funding = custom?.key === t.key ? custom.plan : limitPlan.defaultPlan
    const distill = t.key === 'distill' || t.key === 'trace'
    const reason =
      !s.model && (t.stage === 2 || ['base', '14b', 'quant', 'context', 'domain', 'mid'].includes(t.key))
        ? '先启用底座'
        : t.key === '14b' && s.model >= 14
          ? '已有大底座'
          : n >= t.times
            ? '已完成'
            : knowledge(s) < threshold(s, t.key)
              ? '需积累 ' + threshold(s, t.key)
              : distill && severity(s, 'teacher') === 2
                ? '蒸馏受限'
                : prerequisites(t.key).some((key) => !s.tech[key])
                  ? '需前置技术'
                  : t.dept && s.levels[1] < t.dept
                    ? '需模型部 Lv.' + t.dept
                    : t.min && (t.stage === 6 ? T.scores(s)[1] : s.stats[0]) < t.min
                      ? (t.stage === 6 ? '需编程 ' : '需模型能力 ') + t.min
                      : ''
    const stats = t.effects.map((d, i) => {
      if (t.key === 'sft' && s.team.includes(4) && i === 0) d += 3
      if (t.key === 'eval' && s.team.includes(7) && i === 2) d += 4
      if (distill && severity(s, 'teacher') === 1 && d > 0) d = Math.floor(d / 2)
      if (!s.model) return 0
      const cap =
        t.key === '14b'
          ? 100
          : t.key === 'base' && i === 0
            ? T.abilityLimit(s.model, true, T.current(s)?.trace?.refinement)
            : limit(s, i)
      return clamp(s.stats[i] + d, cap) - s.stats[i]
    })
    const cost = Math.round(
      t.cost *
        (n === 0 && s.trials?.includes(t.key) ? 0.8 : 1) *
        (s.life.waves[0] >= 0 ? 0.9 : 1) *
        (s.life.flags.open ? 0.92 : 1) *
        (s.tech.repo ? 0.95 : 1) *
        (1 - D.tier(s.levels[1]).research / 100) *
        ((t.key === 'base' && s.turn >= 3) || known(s, t.key) ? 0.8 : 1),
    )
    const maxed = (n > 0 || (t.times === 99 && !!s.model)) && !stats.some((n) => n > 0)
    return {
      id: 'rd-' + t.key,
      title: t.name,
      type: '研发',
      stats,
      cost,
      hours: funding.hours,
      labor: [lab.d, funding.staff] as [number, number],
      reason:
        (R.studyFor(s, t.key) ? '研发中' : '') ||
        reason ||
        (!discovered(s, t.key) ? '尚未解锁' : '') ||
        (t.key === 'rsi' ? rsiRequirement(s) : '') ||
        (maxed
          ? '已达上限'
          : !limitPlan.staff
            ? departments[lab.d] + '本月已满'
            : lab.hours && !funding.hours
              ? '算力不足'
              : custom?.key === t.key && !R.valid(s, t.key, funding)
                ? '分配超额'
                : ''),
      complete: () => startStudy(s, t.name, { key: t.key, target: s.currentId, cost, stats }, funding),
    }
  })
}
// Only funding that has not reached a month-end settlement can be refunded.
export function supportPreview(s: Game, job: Study) {
  const next = (on: boolean) => R.estimate(s, job.key, job, D.leader(s, job.department, on).efficiency).next
  return { base: next(false), boost: next(true) }
}
export function withdrawStudy(s: Game, key: string) {
  const job = R.studyFor(s, key)
  if (!job || job.elapsed || s.review || s.ending || s.event !== -1 || s.life.ready) return
  const response = job.response && responses[job.response[0]].steps[job.response[1]]
  const title = response ? response[0] : techByKey.get(key)!.name
  R.reserve(s, job, { staff: 0, hours: 0 })
  s.studies = s.studies!.filter((x) => x !== job)
  book(s, '撤回 · ' + title, job.cost, 'outlay')
  const message = title + '已撤回，退还经费和卡时，释放人力。'
  note(s, '研发', message)
  return message
}
function finishStudies(s: Game) {
  const jobs: Study[] = [],
    ongoing: NonNullable<Report['ongoing']> = []
  const all = s.studies ?? []
  for (const job of all) {
    const { next, progress } = R.projection(s, job)
    job.progress = next
    if (next > progress) job.elapsed++
    if (next >= 100) jobs.push(job)
    else ongoing.push({ key: job.key, progress: next, delta: next - progress })
  }
  s.studies = all.filter((job) => job.progress < 100)
  // Bind improvements to the model at kickoff even if another model is deployed.
  // A migration copies the improved source once the other studies have landed.
  for (const job of [...jobs].sort((a, b) => Number(a.key === '14b') - Number(b.key === '14b'))) {
    const { key, target, stats, cost } = job
    if (job.response) {
      const [id, index] = job.response
      s.issues[id] = index + 1
      note(s, '研发', responses[id].steps[index][0] + '完成，' + effect(s, id) + '。')
      continue
    }
    const t = techByKey.get(key)!
    s.tech[key] = (s.tech[key] || 0) + 1
    if (key === 'guard') s.life.damage = false
    if (key === 'audit') s.life.scandal = 0
    if (!s.region && ['distill', 'trace'].includes(key)) s.risk[1] = clamp(s.risk[1] + 32)
    s.insight += gain(key)
    let run = s.archive.find((x) => x.id === target)
    if (run) {
      const active = target === s.currentId
      if (key === '14b') {
        run = {
          id: nextId(s),
          name: uniqueName(s, '开放底座-14B'),
          size: 14,
          stats: [...run.stats],
          bias: run.bias,
          route: 0,
          months: 0,
          tokens: 0,
          spend: 0,
          paid: cost,
          turn: s.turn,
          deployed: active,
        }
        s.archive.unshift(run)
        if (active) {
          s.currentId = run.id
          s.model = 14
          delete s.activeSize
          delete s.premium
        }
      }
      Learning.applyTrial(s, key, run)
      if (active) {
        adjust(s, stats)
        s.rev++
        syncCurrent(s)
      } else {
        const cap = T.abilityLimit(run.size, !!s.tech.base, run.trace?.refinement)
        run.stats = run.stats.map((v, i) => clamp(v + stats[i], i ? 100 : cap))
        run.rev = (run.rev ?? 10) + 1
      }
    }
    note(s, '研发', t.name + '完成' + (run ? '，已应用到 ' + run.name : '') + '。')
  }
  return { studies: jobs.map((job) => job.key), ongoing }
}
export function dataPack(s: Game): Action | undefined {
  const d = T.datasetPacks[s.packs ?? 0]
  if (!d) return
  return {
    id: 'dataset',
    labor: [1, 1],
    title: '扩充 ' + T.scaleName(d.volume) + ' 语料',
    type: '研发',
    cost: d.cost,
    reason: !s.tech.corpus ? '需多源数据管线' : !s.tech[d.requires] ? '需' + d.need : '',
    complete: () => {
      s.packs = (s.packs ?? 0) + 1
      return '自有语料库扩充至 ' + T.scaleName(T.corpus(s)) + ' Token。'
    },
  }
}
export function recovery(s: Game, custom?: { key: string; plan: R.Funding }): Action[] {
  return issues(s).flatMap((id) =>
    responses[id].steps.map(([name, cost, , dept], i): Action => {
      const step = s.issues[id]!
      const key = 'fix-' + id + i
      const limitPlan = R.limits(s, key)
      const funding = custom?.key === key ? custom.plan : limitPlan.defaultPlan
      return {
        id: key,
        labor: [dept, funding.staff],
        title: name,
        type: '研发',
        cost,
        hours: funding.hours,
        reason: R.studyFor(s, key)
          ? '研发中'
          : step > i
            ? '已完成'
            : step < i
              ? '需前置技术'
              : i === 1 && s.levels[dept] < 2
                ? '需' + departments[dept] + ' Lv.2'
                : !limitPlan.staff
                  ? departments[dept] + '本月已满'
                  : limitPlan.ref.hours && !funding.hours
                    ? '算力不足'
                    : custom?.key === key && !R.valid(s, key, funding)
                      ? '分配超额'
                      : '',
        complete: () => startStudy(s, name, { key, response: [id, i], cost, stats: [] }, funding),
      }
    }),
  )
}
export function expansion(s: Game): Action {
  const extra = regions[s.region].office * 9
  return {
    id: 'expandHQ',
    type: '公司',
    title: '扩租总部',
    cost: extra / 2,
    reason: s.lease.site !== 2 ? '需云端总部' : O.capacity(s) >= 192 ? '已租满' : '',
    complete: () => {
      s.lease.wings = (s.lease.wings ?? 0) + 1
      s.desks = O.seating(s)
      W.expandNetwork(s)
      return '新增 48 个工位，现有 ' + O.capacity(s) + ' 席。'
    },
  }
}
export function recruiting(s: Game, d: number) {
  const vacant = O.capacity(s) - s.team.length
  const accepted = W.shortlist(s, d, Math.min(10, vacant))
  const monthly = accepted.reduce((n, p) => n + salary(s, W.sid(p.id)), 0)
  const action: Action = {
    id: 'recruitTeam-' + d,
    type: '团队',
    title: departments[d] + '集中招聘',
    cost: Math.round(monthly / 2),
    reason: !s.life.hr
      ? '需 HR'
      : s.lease.site !== 2
        ? '需云端总部'
        : s.life.hiringMonth === s.turn
          ? '本月已招'
          : !vacant
            ? '需扩租'
            : !accepted.length
              ? '暂无意向'
              : '',
    complete: () => {
      for (const p of accepted) W.join(s, p.id, true)
      s.life.hiringMonth = s.turn
      s.life.roster[0].skills[1] = W.clamp100(s.life.roster[0].skills[1] + 1)
      return departments[d] + '新入职 ' + accepted.length + ' 人，月薪合计 ' + money(monthly) + '。'
    },
  }
  return { action, monthly, accepted }
}
export function hire(s: Game): Action[] {
  return staff.map((_, i) => W.offerAction(s, W.getPerson(s, i), salary(s, i), 'hire' + i)).slice(4)
}
export const delay = (s: Game, gpu: number) =>
  s.region === 0 && gpu > s.gpu && gpu >= 8 && (s.gpu > 0 || gpu > firstFleet(s)) ? (gpu === 8 ? 1 : 2) : 0
export function clusterQuote(s: Game, chip: T.Chip, gpu: number) {
  const switching = chip !== chipName(s)
  const wait = Math.max(delay(s, gpu), switching ? (s.region === 0 ? 2 : 1) : 0)
  const minimum = reserved(s) + s.online + Math.ceil(s.used / HOURS)
  const reason = s.pending
    ? '已有待交付租约'
    : !s.gpu && gpu > firstFleet(s)
      ? '超过首租现货'
      : !T.sizes.includes(gpu) || !T.available(s).includes(chip)
        ? '暂不可租'
        : !switching && gpu === s.gpu
          ? '当前配置'
          : gpu < minimum
            ? '本月已占用 ' + minimum + ' 张'
            : gpu >= 2048 && !s.tech.zero
              ? discovered(s, 'zero')
                ? '需状态分片'
                : '需激活重计算'
              : gpu >= 512 && s.levels[2] < 3
                ? '需 Infra Lv.3'
                : gpu >= 512 && !s.tech.mesh
                  ? discovered(s, 'mesh')
                    ? '需拓扑感知并行'
                    : '需激活重计算'
                  : gpu >= 128 && s.levels[2] < 2
                    ? '需 Infra Lv.2'
                    : ''
  const rent = hardware(s, gpu, chip)
  const action: Action = {
    id: !switching ? 'gpu' + gpu : gpu === s.gpu ? 'switch-' + chip : 'fleet-' + gpu + '-' + chip,
    type: '算力',
    title: '租用 ' + gpu + ' 张 ' + chip,
    reason,
    complete: () => {
      if (wait) {
        s.pending = { gpu, at: s.turn + wait, ...(switching ? { chip } : {}) }
        return gpu + ' 张 ' + chip + ' 已签约，' + wait + ' 个月后整批交付。'
      }
      const first = !s.gpu
      s.gpu = gpu
      if (first) return '陈川签下 ' + gpu + ' 张 ' + chip + '，月租 ' + money(rent) + '，本月即可开训。'
      return '已调整为 ' + gpu + ' 张 ' + chip + '，月租 ' + money(rent) + '。'
    },
  }
  return { action, wait, rent, delta: rent - hardware(s), minimum }
}
export function rent(s: Game): Action[] {
  const list = T.sizes.map((n) => clusterQuote(s, chipName(s), n).action)
  for (const chip of T.available(s)) if (chip !== chipName(s)) list.push(clusterQuote(s, chip, s.gpu).action)
  if (s.pending)
    list.push({
      id: 'cancelGPU',
      title: '取消排期',
      type: '算力',
      complete: () => {
        delete s.pending
        return '已取消集群排期。'
      },
    })
  return list
}
const usClients =
  '亚麻逊 多邻鹅 联邦快喵 油管子 宜佳家居 章鱼猫代码社 趣图钉 爱彼迎宾 卡特点点 软微会议 猫途鹰旅行 优步熊'.split(
    ' ',
  )
export const client = (s: Game, kind: number) => (s.region ? usClients[kind] : contracts[kind].client)
export function orders(s: Game): Action[] {
  return s.orders.map((o) => {
    const name = client(s, o.kind)
    const active = s.orders.filter((x) => x.accepted).length
    const rating = orderSkills(s, o)
    const short = o.need
      .map((n, i) => (n > rating[i] ? orderCriteria(o)[i] + '差 ' + (n - rating[i]) : ''))
      .filter(Boolean)
    if (!o.accepted)
      return {
        id: 'order' + o.id,
        title: '签订合同',
        type: '订单',
        labor: [0, 0.5],
        reason: active >= D.tier(s.levels[0]).contracts ? '项目已满' : undefined,
        complete: () => {
          o.accepted = true
          o.due = s.turn + duration(o) - 1
          book(s, name + ' · 预付款', deposit(o))
          return name + ' 签约，收到预付款 ' + money(deposit(o)) + '。'
        },
      }
    if (o.work > 0)
      return {
        id: 'order' + o.id,
        title: '项目联调',
        type: '订单',
        labor: [0, 0.5],
        complete: () => {
          o.work--
          return name + ' 联调完成，可以准备验收。'
        },
      }
    return {
      id: 'order' + o.id,
      title: '交付验收',
      type: '订单',
      labor: [0, 0.5],
      reason: waiting(s, o)
        ? '下月可验收'
        : short.length
          ? '未达标'
          : !qualified(s, o)
            ? '需专项技术'
            : undefined,
      complete: () => {
        s.orders = s.orders.filter((x) => x.id !== o.id)
        s.done++
        const buyer = s.clients?.find((c) => c.kind === o.kind)
        if (buyer) buyer.completed++
        s.rep = clamp(s.rep + o.rep)
        book(s, name + ' · 尾款', o.price - deposit(o))
        book(s, name + ' · 部署成本', -deployment(s, o))
        s.support.push({ cost: maintenance(o), end: s.turn + 5 })
        return name + ' 验收通过，扣除部署费后到账 ' + money(o.price - deposit(o) - deployment(s, o)) + '。'
      },
    }
  })
}
export const funding = (s: Game, lab = false) => F.terms(s, Number(lab)).amount
export const payment = (s: Game) => (s.debt ? 106000 : 0)
export function fund(s: Game, lab = false, investor = Number(lab)): Action {
  const q = F.terms(s, investor)
  const name = F.investors[investor].name
  const title = (F.rounds[s.round] || '') + ' · ' + name
  return {
    id: ['fund', 'fund-lab', 'fund-cloud', 'fund-growth'][investor],
    title,
    type: '财务',
    reason: q.reason,
    complete: () => {
      book(s, title, q.amount, 'finance')
      s.deals ??= []
      s.deals.push({
        turn: s.turn,
        round: s.round,
        lab: q.lab,
        amount: q.amount,
        dilution: q.dilution,
        investor,
        promise: q.goal,
      })
      s.life.pitch = false
      s.round++
      return (
        title +
        ' 到账 ' +
        compact(q.amount) +
        '，创始团队持股 ' +
        F.shares(s) +
        '%。' +
        (q.goal ? '承诺' + q.goal.label + '。' : '')
      )
    },
  }
}
export function meetInvestor(s: Game, id: number, bold: boolean): Action {
  return {
    id: 'meet-' + id + '-' + Number(bold),
    title: '会面 · ' + F.investors[id].name,
    type: '财务',
    reason: F.meetingReason(s, id),
    complete: () => F.meet(s, id, bold),
  }
}
export function capital(s: Game): Action[] {
  return [
    fund(s),
    fund(s, true),
    fund(s, true, 2),
    fund(s, false, 3),
    ...F.investors.flatMap((_, id) => [meetInvestor(s, id, false), meetInvestor(s, id, true)]),
    {
      id: 'grant',
      title: '研发资助',
      type: '财务',
      reason: s.grant
        ? '已领取'
        : s.trained < 1
          ? '需完成 1 次训练'
          : knowledge(s) < 18
            ? '需技术积累 18'
            : '',
      complete: () => {
        s.grant = true
        book(s, '研发资助', 350000, 'finance')
        return '一次性研发资助到账 ' + money(350000) + '，无需出让股权。'
      },
    },
    {
      id: 'bridge',
      title: '过桥贷款',
      type: '财务',
      reason: s.debt ? '贷款偿还中' : s.done < 1 ? '需交付 1 单' : '',
      complete: () => {
        s.debt = 6
        book(s, '过桥贷款', 600000, 'finance')
        return '过桥贷款到账 ' + money(600000) + '，从本月末起分 6 期还本付息。'
      },
    },
  ]
}
export const apiLaunchFee = 15000
export function apiActions(s: Game): Action[] {
  const opts: Action[] = []
  for (let k = 0; k < plans.length; k++) {
    for (const n of [0, 1, ...T.sizes]) {
      const launch = !s.launched && n > 0
      const reason = !s.model
        ? '先启用底座'
        : n === 0 && s.online === 0
          ? '尚未上线'
          : (s.gpu - n - reserved(s)) * HOURS < s.used
            ? '可用算力不足'
            : s.pending && n + reserved(s) > s.pending.gpu
              ? '新租约仅有 ' + s.pending.gpu + ' 张卡'
              : n === s.online && s.plan === k
                ? '当前配置'
                : n > 0 && n < T.minOnline(s)
                  ? '至少需 ' + T.minOnline(s) + ' 张卡'
                  : n > 0 && s.stats[0] < 40
                    ? '需模型能力 40'
                    : n > 0 && s.stats[2] < 60
                      ? '需可靠性 60'
                      : ''
      opts.push({
        id: 'api' + n + '-' + k,
        title: n === 0 ? '暂停服务' : launch ? '上线 API' : '更新配置',
        type: '运营',
        labor: n > 0 ? [2, 1] : undefined,
        cost: launch ? apiLaunchFee : 0,
        reason,
        complete: () => {
          s.plan = k
          s.online = n
          if (!n && s.project) s.project.infra = 0
          if (n > 0) s.launched = true
          return n ? 'API ' + plans[k].name + ' 已上线，分配 ' + n + ' 张卡。' : 'API 已暂停，已释放算力。'
        },
      })
    }
  }
  opts.push({
    id: 'campaign',
    title: '开发者推广',
    type: '运营',
    labor: [0, 0.5],
    cost: 10000,
    reason: !s.online ? '需先上线' : s.push ? '本月已推广' : '',
    complete: () => {
      s.push = true
      s.rep = clamp(s.rep + 2)
      s.demand = Math.round(s.demand * 1.3)
      return '开发者推广完成，基础需求 +30%，声望 +2。'
    },
  })
  return opts
}
export function blocked(s: Game, a: Action) {
  if (a.reason) return a.reason
  if (a.labor && staffing(s, a.labor[0]).left < a.labor[1]) return departments[a.labor[0]] + '人手不足'
  if (s.cash < (a.cost || 0)) return '资金不足'
  if (free(s) < (a.hours || 0)) return '算力不足'
  return ''
}
export function initiative(s: Game, id: string) {
  if (id === 'expandHQ') return expansion(s)
  if (/^recruitTeam-[012]$/.test(id)) return recruiting(s, Number(id.slice(-1))).action
  return W.initiative(s, id, (i) => salary(s, i))
}
export function act(s: Game, id: string, allocation?: R.Funding) {
  const custom = allocation ? { key: id.replace(/^rd-/, ''), plan: allocation } : undefined
  if (s.review || s.ending || s.event !== -1 || s.life.ready) return
  const requested = /^fleet-(\d+)-(.+)$/.exec(id)
  const combined = requested && T.available(s).find((chip) => chip === requested[2])
  const a =
    (combined && requested ? clusterQuote(s, combined, Number(requested[1])).action : undefined) ??
    measurement(s, id) ??
    (id === 'dataset' ? dataPack(s) : initiative(s, id)) ??
    [
      ...research(s, custom),
      ...recovery(s, custom),
      ...upgrade(s),
      ...hire(s),
      ...O.offers(s),
      showcase(s),
      showcase(s, true),
      prospect(s),
      ...orders(s),
      ...rent(s),
      ...apiActions(s),
      ...capital(s),
    ].find((x) => x.id === id)
  if (!a || blocked(s, a)) return
  if (a.cost && a.charge !== false) book(s, a.title, -a.cost)
  if (a.labor) s.life.labUsed[a.labor[0]] += a.labor[1]
  s.used += a.hours || 0
  const pending = pendingResearch(s)
  const message = a.complete()
  if (id.startsWith('rd-') || id.startsWith('fix-')) {
    note(s, a.type, message)
    return { message, gift: 0, discovery: '' }
  }
  const discovery = newResearch(s, pending)
  note(s, a.type, discovery ? message + ' ' + discovery : message)
  const gift = award(s)
  return { message, gift, discovery }
}

export function settle(s: Game) {
  if (s.review || s.ending || s.event !== -1 || s.life.ready) return
  const pending = pendingResearch(s)
  const increase = riskIncrease(s)
  const { due, api } = forecast(s)
  if (s.online) {
    book(s, 'API 用量收入', api.income)
    s.rep = clamp(s.rep + api.rep)
    s.demand = Math.min(40000, Math.round(s.demand * (api.overload ? 0.94 : plans[s.plan].growth)))
    note(
      s,
      '运营',
      api.overload
        ? '线上请求过载，部分客户流失，声望 −2。'
        : api.rep < 0
          ? '服务不稳定，声望 −1。'
          : 'API 服务稳定，声望 +' + api.rep + '。',
    )
  }
  for (const o of due) {
    book(s, client(s, o.kind) + ' · 退款与违约金', -penalty(o))
    s.rep = clamp(s.rep - 5)
    note(s, '订单', client(s, o.kind) + ' 订单逾期，退赔 ' + money(penalty(o)) + '，声望 −5。')
  }
  if (s.debt) {
    book(s, '过桥贷款 · 偿还本金', -100000, 'finance')
    book(s, '过桥贷款 · 利息', -6000)
    s.debt--
  }
  book(s, '团队薪酬', -payroll(s))
  drawBacking(s, hardware(s, reserved(s)))
  book(s, 'GPU 租金', -hardware(s))
  book(s, '办公室月租', -O.rent(s))
  book(s, '项目运维', -upkeep(s))
  s.support = s.support.filter((p) => p.end > s.turn)
  award(s)
  const assigned = s.used + (reserved(s) + s.online) * HOURS
  const training = advanceProject(s)
  const { studies, ongoing } = finishStudies(s)
  if (studies.length) award(s)
  const profit = s.ledger.reduce((n, e) => n + (['sales', 'outlay'].includes(e.kind) ? e.amount : 0), 0)
  const construction = D.advance(s, assigned, !!s.online && api.volume > 0 && api.rep >= 0)
  W.finishOffer(s)
  const world = W.advanceWorld(s)
  const previous = s.lease.morale
  s.lease.morale = O.nextMorale(s)
  if (previous !== s.lease.morale) {
    world.messages.unshift('团队士气 ' + previous + ' → ' + s.lease.morale + '。')
  }
  for (const msg of F.reviewPromises(s)) {
    world.messages.unshift(msg)
    note(s, '财务', msg)
    W.addNews(s, msg, true)
  }
  if (s.life.scandal && s.turn >= s.life.scandal && !s.tech.audit && !s.life.exposed) {
    s.life.exposed = true
    s.rep = clamp(s.rep - 22)
    s.demand = Math.round(s.demand * 0.75)
    const msg = '评测污染被复现，声望 −22，需求 −25%。完成独立盲测后可恢复融资。'
    world.messages.unshift(msg)
    W.addNews(s, msg)
  }
  for (const msg of world.messages.slice(0, 3).reverse()) note(s, '行业', msg)
  for (const text of construction) note(s, '团队', text)
  world.messages.unshift(...construction)
  s.reports.push({
    studies,
    ongoing,
    world,
    training,
    turn: s.turn,
    start: s.start,
    entries: s.ledger,
    profit,
    balance: s.cash,
    failures: due.length,
    api: s.online
      ? `服务 ${api.volume} 百万 Token，${api.overload ? '过载流失，声望 −2' : '运行稳定，声望 +1'}`
      : '',
  })
  if (s.reports.length > 52) s.reports.shift()
  note(s, '财务', '月结算完成，经营净现金流 ' + signed(profit) + '。')
  if (s.cash >= 0 && End.needsBreak(s)) {
    const message = '许晴发来一张空白的日程表。「这个月，能给自己留几天吗？」'
    world.messages.unshift(message)
    note(s, '团队', message)
  }
  s.ledger = []
  s.start = s.cash
  s.orders = s.orders.filter((o) => o.due > s.turn)
  if (s.cash < 0) s.ending = 'broke'

  s.review = true
  if (s.ending === 'broke') return
  s.risk = s.risk.map((v, i) => clamp(v + increase[i]))
  const prevFlagship = T.flagship(s)
  s.turn++
  if (prevFlagship !== T.flagship(s))
    note(s, '算力', T.flagship(s) + ' 成为算力对比基准，已有租约不会自动升级。')
  s.insight += monthlyInsight(s)
  s.used = 0
  if (s.pending && s.pending.at <= s.turn) {
    s.gpu = s.pending.gpu
    if (s.pending.chip) s.chip = s.pending.chip
    delete s.pending
    note(s, '算力', chipName(s) + ' 集群共 ' + s.gpu + ' 张卡已交付，开始按新规模计费。')
  }
  T.reconcileCrew(s)
  R.renew(s)
  s.capacity =
    W.time(s.life.hp) +
    W.teamActions(s) +
    T.extraActions(s) +
    Number(s.team.includes(5)) +
    Number(s.team.includes(9)) -
    Number(severity(s, 'tools') === 2) +
    Number(s.turn === 27)
  s.ap = s.capacity
  s.push = false
  incoming(s)
  for (const h of headlines(s.turn)) {
    note(s, '行业', h.title + '。' + h.effect)
    if (h.date === '2023-03-14') s.demand = Math.round(s.demand * 1.2)
    if (h.date === '2025-08-07') {
      if (s.tech.route) s.rep = clamp(s.rep + 5)
      else s.demand = Math.round(s.demand * 0.9)
    }
    if (h.date === '2025-11-20' && s.model) {
      s.stats[2] = clamp(s.stats[2] + 4)
      syncCurrent(s)
    }
    s.insight += h.insight ?? 0
    award(s)
  }
  const discovery = newResearch(s, pending)
  if (discovery) {
    world.messages.push(discovery)
    note(s, '研发', discovery)
  }
  s.event = eventAt(s)
}
export const riskIds = (s: Game): Issue[] =>
  s.region === 0 ? ['tools', 'teacher', 'ascend'] : ['cloud', 'wage', 'power']
export const riskLabels = (s: Game) =>
  s.region === 0
    ? ['编程工具依赖', '教师数据依赖', '英伟达断供风险']
    : ['云额度消耗', '人才竞争', '机房用电压力']
export const supplyReputation = 40
export function exposedToCutoff(s: Game) {
  return s.gpu > 0 && !s.region && s.issues.ascend === undefined && T.nvidia(s) && s.rep >= supplyReputation
}
export function riskIncrease(s: Game) {
  const load = s.used / HOURS + reserved(s)
  return s.region === 0
    ? [
        // The vendor-specific risk begins only after the product exists.
        s.turn >= turnOf('2025-02-24') ? s.team.length * 3 + Math.min(8, s.done) : 0,
        (s.tech.distill ? 5 : 0) + (s.tech.sft ? 3 : 0) + (s.tech.trace ? 4 : 0),
        exposedToCutoff(s)
          ? Math.min(
              20,
              Math.ceil(
                3 + (s.rep - supplyReputation) / 8 + Math.log2(s.gpu) + (3 * (load + s.online)) / s.gpu,
              ),
            )
          : 0,
      ]
    : [
        Math.ceil(s.gpu * 3.5 + load),
        Math.ceil(payroll(s) / 34000) + Math.max(s.team.length - 4, 0) * 2,
        Math.ceil(s.gpu * 1.4 + load + s.online * 3),
      ]
}
export function eventAt(s: Game) {
  const idx = riskIds(s).findIndex(
    (id, i) => s.issues[id] === undefined && s.risk[i] >= 100 && (id !== 'ascend' || exposedToCutoff(s)),
  )
  if (idx >= 0) return events.length + idx
  if (s.turn === 8 || s.turn === 25) return events.length + (s.turn === 8 ? 3 : 4)
  const w = s.life
  if (s.turn === 2) return 0
  if (s.turn < 4) return -1
  const pool = [
    s.gpu >= 8 && !!s.trained,
    !!s.tech.eval && s.rep >= 18,
    !W.gate(s, 0) && !W.player(s).released[0],
    true,
    !!s.done,
    !!T.reserved(s),
    !!s.round,
    s.done >= 2,
    !!s.tech.distill,
    !!s.tech.agent,
    !!s.online,
    s.team.length >= 5,
    !!s.tech.swarm,
    s.done >= 7 && s.rep >= 50,
    !!T.reserved(s) && !s.tech.guard,
    s.gpu >= 4 && s.turn >= 5,
    !!s.model && (s.demo || !!s.tech.sft),
    !!s.tech.pilot,
    s.team.length >= 5 && !!s.tech.eval,
    !!s.demo && s.rep >= 10,
  ].flatMap((eligible, i) => (eligible && !w.marked.includes(i) ? [i] : []))
  const roll = (Math.imul(w.seed + s.turn * 7411, 2654435761) >>> 8) % 1009
  if (pool.length && (s.turn % 3 === 1 || roll % 7 < 2)) return offset + pool[roll % pool.length]
  if (s.turn > 34) return s.turn % 4 === 0 ? Math.floor(s.turn / 4) % events.length : -1
  if (s.turn === 5 && w.waves[2] < 0) return -1
  return [2, 5, 9, 13, 16, 21, 24, 29, 34].indexOf(s.turn)
}
export const currentEvent = (
  s: Game,
): { title: string; text: string; choices: Choice[]; art?: number; photo?: number } =>
  s.turn === 2 && s.event === 0
    ? {
        ...events[0],
        ...origins[s.origin].pitch,
        choices: !s.model
          ? [
              { title: '带着计划书去路演', rep: 5 },
              { title: s.project?.finished ? '给候选模型补测' : '留在办公室做实验', metric: 2, gain: 3 },
            ]
          : events[0].choices,
      }
    : s.event === offset && s.life.flags.backup
      ? {
          ...incidents[0],
          choices: incidents[0].choices.map((c, i) =>
            i === 1
              ? {
                  title: '用独立告警定位故障，切换到备机',
                  rep: 2,
                  consequence: '上次买的备机派上了用场，训练没有中断。',
                }
              : c,
          ),
        }
      : s.event >= offset
        ? incidents[s.event - offset]
        : s.event < events.length
          ? events[s.event]
          : regional[s.region][s.event - events.length]
export function eventPhoto(s: Game) {
  const event = currentEvent(s)
  if (event.photo !== undefined) return event.photo
  if (s.event >= offset) return [6, 3, 2, 7, 8, 5, 1, 3, 4, 4, 5, 7, 4, 1][s.event - offset] ?? 8
  if (s.event >= events.length) return [4, 3, 0, 5, 1][s.event - events.length] ?? 5
  return [1, 3, 2, 4, 0, 5, 7, 1, 8][s.event] ?? 8
}
export function decide(s: Game, index: number) {
  const e = currentEvent(s),
    c = e?.choices[index]
  if (
    !c ||
    s.review ||
    s.ending ||
    s.life.ready ||
    s.cash + (c.cash || 0) < 0 ||
    (c.require && !s.tech[c.require])
  )
    return
  const before = {
    rep: s.rep,
    demand: s.demand,
    insight: s.insight,
    stats: [...(s.model ? s.stats : s.project?.finished ? s.project.stats : [])],
  }
  if (c.cash) book(s, e.title, c.cash)
  s.rep = clamp(s.rep + (c.rep || 0))
  if (c.metric !== undefined) {
    if (s.model) {
      s.stats[c.metric] = Math.min(limit(s, c.metric), s.stats[c.metric] + (c.gain || 0))
      syncCurrent(s)
    } else if (s.project?.finished)
      s.project.stats[c.metric] = clamp(s.project.stats[c.metric] + (c.gain || 0))
    else s.insight += c.gain || 0
  }
  if (c.demand) s.demand = Math.round(s.demand * (1 + c.demand / 100))
  const w = s.life
  if (s.event >= offset) w.marked.push(s.event - offset)
  switch (c.flag) {
    case 'backup':
      w.flags.backup = true
      w.damage = false
      break
    case 'damage':
      w.damage = !s.tech.guard && !w.flags.backup
      break
    case 'trust':
      for (const id of s.team) {
        const p = W.getPerson(s, id)
        p.trust = clamp(p.trust + 1)
        W.befriend(s, p.id, 4)
      }
      break
    case 'scandal':
      if (!s.tech.audit) {
        w.scandal = s.turn + 2
        for (const id of s.team) {
          const p = W.getPerson(s, id)
          if (p.skills[4] >= 75) {
            p.trust = clamp(p.trust - 12)
            W.befriend(s, p.id, -10)
          }
        }
      }
      break
    case 'open':
      w.flags.open = true
      if (!W.player(s).released[0]) W.release(s, 0, 0)
      break
    case 'pause':
      if (s.project) s.project.cards = 0
      break
    case 'loaned':
      s.ending = 'acquired'
      break
  }
  if (c.issue) {
    s.issues[c.issue] = 0
    if (c.issue === 'ascend') {
      s.chip = '昇腾 910B'
      if (s.pending && !s.pending.chip?.startsWith('昇腾')) delete s.pending
      note(s, '算力', '英伟达租约和待交付订单已终止。现有集群迁至昇腾 910B，保留训练进度。')
    }
    if (T.stalled(s) && s.project) {
      s.project.cards = 0
      note(s, '研发', '蒸馏因教师数据受限暂停，完成首项攻关后可重新分卡。')
    }
    if (c.assist) s.assisted.push(c.issue)
    note(s, '研发', '长期课题已开启 · ' + responses[c.issue].title + '。')
  }
  const actual = (label: string, delta: number) => (delta ? label + ' ' + (delta > 0 ? '+' : '') + delta : '')
  const values = s.model ? s.stats : s.project?.finished ? s.project.stats : undefined
  const change =
    c.metric !== undefined && values
      ? actual(metrics[c.metric], values[c.metric] - before.stats[c.metric]) || metrics[c.metric] + '已达上限'
      : ''
  const result = [
    c.consequence,
    c.issue && (c.assist ? responses[c.issue].partial : responses[c.issue].impact),
    c.cash && signed(c.cash),
    actual('声望', s.rep - before.rep),
    actual('需求', s.demand - before.demand),
    actual('技术积累', s.insight - before.insight),
    change,
  ]
    .filter(Boolean)
    .join('　')
  W.remember(s, {
    kind: '创业插曲',
    turn: s.turn,
    title: e.title,
    photo: eventPhoto(s),
    text: e.text,
    choice: c.title,
    result: result || '这件事暂时告一段落。',
  })
  s.event = -1
  note(s, '行业', e.title + ' · ' + c.title + '。')
  return award(s)
}

function nextId(s: Game) {
  return 1 + Math.max(0, ...s.archive.map((x) => x.id))
}
function uniqueName(s: Game, prefix: string) {
  let name = prefix
  for (let n = 2; s.archive.some((x) => x.name.toLowerCase() === name.toLowerCase()); n++)
    name = prefix.slice(0, 12) + '-' + n
  return name
}
export function proposedName(s: Game, p: T.Plan) {
  const base = T.sourceModel(s, p)
  const brand = s.name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2) || '喵算'
  return uniqueName(
    s,
    base
      ? base.name.slice(0, 10) + '-' + ['', '续训', 'Lite', 'RL', 'Chat'][p.route]
      : brand + '-' + String(nextId(s)).padStart(2, '0'),
  )
}
export function nameError(s: Game, name: string) {
  if (!name.trim()) return '给模型起个名字'
  if (!/^[\p{L}\p{N} .·_-]{1,16}$/u.test(name.trim())) return '限 16 字，可用中英文、数字、空格和 . · _ -'
  return s.archive.some((m) => m.name.toLowerCase() === name.trim().toLowerCase())
    ? '已有同名模型，换一个名字吧'
    : ''
}
function syncCurrent(s: Game) {
  const m = T.current(s)
  if (m) {
    m.stats = [...s.stats]
    m.rev = s.rev
  }
}
function equip(s: Game, r: T.RunRecord) {
  s.currentId = r.id
  s.model = r.size
  s.activeSize = r.activated
  s.bias = r.bias
  s.premium = r.premium ?? 0
  s.rev = r.rev ?? 10
  s.stats = [...r.stats]
  r.deployed = true
  incoming(s)
  const pause = s.online && (s.online < T.minOnline(s) || s.stats[0] < 40 || s.stats[2] < 60)
  if (pause) {
    s.online = 0
    if (s.project) s.project.infra = 0
    note(s, '运营', '新模型未满足上线条件，API 已暂停。')
  }
  return r.name + ' · ' + T.scaleName(r.size) + ' 已启用。' + (pause ? 'API 已暂停。' : '')
}
export function projectCommand(s: Game, command: string, plan?: T.Plan, name?: string) {
  if (s.review || s.ending || s.event !== -1 || s.life.ready) return
  const p = s.project
  let message = ''
  if (/^equip-\d+$/.test(command)) {
    const m = s.archive.find((x) => x.id === Number(command.slice(6)))
    if (!m || m.id === s.currentId) return
    message = equip(s, m)
  } else if (command === 'launch' && plan && !T.reason(s, plan)) {
    const paid = T.dataCost(s, plan)
    drawBacking(s, paid)
    book(s, '训练 · 数据准备', -paid)
    s.project = {
      size: plan.size,
      activated: plan.activated,
      route: plan.route,
      cards: plan.cards,
      people: T.crewFor(s, plan),
      tokens: plan.tokens,
      done: 0,
      start: s.turn,
      months: 0,
      spend: 0,
      paid,
      stats: T.quality(s, plan),
      trace: Learning.capture(s, plan),
      source: T.sourceModel(s, plan)?.id,
      focus: plan.focus ?? 0,
      bias: T.specialty(s, plan),
      premium: T.premium(s, plan),
      product: 0,
      infra: 0,
    }
    if (s.region === 0 && plan.route === 2) s.risk[1] = clamp(s.risk[1] + 32)
    message = `${T.scaleName(plan.size)} ${T.routeName(s, plan.route)}已开工，${s.project.people} 人 · ${plan.cards} 卡，预计 ${T.estimate(s, s.project).months} 个月。`
  } else if (!p) return
  else if (command === 'cancel' && !p.finished) {
    delete s.project
    message = '训练已终止。已释放人力和显卡，前期投入不退还。'
  } else if (p.finished && (command === 'publish' || command === 'archive')) {
    const deployed = command === 'publish'
    const { route, size, activated, tokens, months, spend, paid, stats, finished } = p
    const label = name === undefined ? proposedName(s, p) : name.trim()
    if (nameError(s, label)) return
    const record: T.RunRecord = {
      id: nextId(s),
      name: label,
      source: p.source,
      trace: p.trace,
      focus: p.focus,
      bias: p.bias,
      premium: p.premium ?? T.premium(s, p),
      route,
      size,
      activated,
      tokens,
      months,
      spend,
      paid,
      stats: [...stats],
      turn: finished,
      deployed,
    }
    s.archive.unshift(record)
    message = deployed ? equip(s, record) : label + ' 已存入模型库，随时可以启用或继续训练。'
    delete s.project
  } else if (p.finished) return
  else if (
    command === 'allocate' &&
    plan &&
    Number.isInteger(plan.cards) &&
    plan.cards >= 0 &&
    plan.cards <= T.slots(s) &&
    (!plan.cards || !T.crewError(s, plan)) &&
    !T.stalled(s)
  ) {
    p.cards = plan.cards
    p.people = plan.cards ? T.crewFor(s, plan) : 0
    message = p.cards
      ? `训练调整为 ${p.people} 人 · ${p.cards} 张卡。`
      : '训练已暂停，保留进度并释放人力和显卡。'
  } else if (/^(infra|product)-[01]$/.test(command)) {
    const dept = command.startsWith('infra') ? 'infra' : 'product'
    if (command === 'infra-1' && !s.online) return
    p[dept] = Number(command.slice(-1))
    message =
      dept === 'infra'
        ? p.infra
          ? '现有 API 每月处理上限提高 25%。'
          : '在训模型的训练速度提高 12%。'
        : '产品部已调整本月工作。'
  } else return
  note(s, '研发', message)
  const gift = award(s)
  return { message, gift }
}
export const outreach = (s: Game) => 2 + s.levels[0] + (s.tech.feedback ? 3 : 0)
function advanceProject(s: Game) {
  const p = s.project
  if (!p || p.finished) return
  if (!reserved(s)) return T.stalled(s) ? '教师数据受限，蒸馏暂停。' : '训练已暂停，检查点已保留。'
  const before = p.done
  const { rate } = T.throughput(s, p)
  p.done = Math.min(p.tokens, p.done + rate)
  p.spend += hardware(s, p.cards)
  p.months++
  p.lastTrain = s.turn
  if (p.product === 0) s.demand = Math.min(40000, Math.round(s.demand * (1 + outreach(s) / 100)))
  else p.stats[2] = clamp(p.stats[2] + 1)
  if (p.done >= p.tokens) {
    p.finished = s.turn
    s.proof = Math.max(s.proof ?? 0, F.proof(p))
    if (p.route === 0 && p.size >= 1000 && p.tokens >= 10000 && T.activeParams(p) >= 32) s.frontier = s.turn
    s.trained++
    const gain =
      Math.min(12, 2 + Math.floor(Math.log2(1 + (p.size * p.tokens) / 30))) +
      (T.points(p.stats[0], p.bias)[3] >= 60 ? 2 : 0)
    s.insight += gain
    note(s, '研发', `${T.scaleName(p.size)} 训练完成，积累 +${gain}。请命名并入库。`)
  }
  const added = p.done - before
  return `${T.scaleName(p.size)} ${T.routeName(s, p.route)} · ${p.people} 人 · ${p.cards} 张 ${chipName(s)} 训练了 ${added < 0.01 ? '<0.01' : +added.toFixed(2)}B Token，${p.finished ? '已完成，等待命名' : '进度 ' + T.percent(p) + '%'}。产品部${p.product ? '帮候选模型查错，可靠性 +1' : '推广，基础需求 +' + outreach(s) + '%'}。Infra 部${p.infra ? '优化在线推理' : '加速训练'}。`
}
