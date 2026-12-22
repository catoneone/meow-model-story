import * as G from './game.ts'
import * as T from './training.ts'
import * as W from './world.ts'
import * as Fate from './fates.ts'
import { milestones } from './finance.ts'
import { tech } from './content.ts'
import { apiStep } from './objectives.ts'

// Only the player's preference is saved. Live checks may change with the
// active model, rent, staff or the three-month accounting window.
export const paths = {
  business: ['经营', '让公司靠业务养活团队', 'orders'],
  lab: ['研究', '打造可信的前沿模型', 'rd'],
  team: ['团队', '让合伙人能独当一面', 'team'],
  autonomy: ['探索', '让模型参与下一代研发', 'model'],
} as const
export type Path = keyof typeof paths
export const pathOptions = (s: G.Game) =>
  (Object.keys(paths) as Path[]).filter((k) => k !== 'autonomy' || s.frontier || s.tech.rsi)
export const hasRoadmap = (s: G.Game) =>
  !!(
    s.demo &&
    !s.coaching &&
    !s.tutorial?.launch &&
    (s.done || s.tutorial?.seen.includes('launch-done') || s.launched)
  )
// Returning to the office after either a shortcut or the meeting starts the
// same lesson. Earlier players who already picked a direction keep playing.
export function goalLesson(s: G.Game) {
  const t = s.tutorial
  if (!t || t.quiet || !hasRoadmap(s) || !t.seen.includes('launch-done') || t.seen.includes('goals-2'))
    return false
  return (
    t.seen.includes('goals-0') ||
    t.seen.includes('goals-start') ||
    (!s.goalPath && s.archive.length === 1 && !s.endless && !s.frontier)
  )
}
export const currentPath = (s: G.Game): Path =>
  s.goalPath && pathOptions(s).includes(s.goalPath) ? s.goalPath : s.tech.rsi ? 'autonomy' : 'business'

function task(title: string, page: string, info: string, done = false) {
  return { title, page, info, done }
}
export type Step = ReturnType<typeof task>
function chapter(title: string, steps: Step[], hint = '') {
  return { title, steps, hint, complete: steps.every((r) => r.done) }
}
function training(s: G.Game) {
  const p = s.project!
  if (p.finished) return task('命名并启用新模型', 'train', T.scaleName(p.size) + ' · 训练完成')
  if (T.stalled(s)) return task('处理教师数据限制', 'fix', '蒸馏暂停')
  if (!T.reserved(s)) {
    if (!T.crewLimit(s)) return task('释放模型部人手', 'rd', '训练暂停')
    if (!T.slots(s)) return task('释放或增租显卡', 'rent', '训练暂停')
    return task('恢复训练', 'train', T.scaleName(p.size) + ' · 已暂停')
  }
  return s.ap > 0 && s.ap === s.capacity
    ? task('安排本月日程', 'calendar', '剩 ' + s.ap + ' 格')
    : task('核对月末账单', 'settle', '结算后推进训练')
}
function sales(s: G.Game, target: number) {
  const completed = s.done >= target
  const info = `${s.done} / ${target} 单`
  if (completed) return task('累计交付 ' + target + ' 单', 'orders', info, true)
  const order = s.orders.find((o) => o.accepted && !G.waiting(s, o))
  if (order) {
    const short = G.orderSkills(s, order).findIndex((v, i) => v < order.need[i])
    const title = order.work
      ? '安排客户联调'
      : short >= 0
        ? '补足' + G.orderCriteria(order)[short] + '指标'
        : !G.qualified(s, order)
          ? '核对专项技术'
          : '交付并收尾款'
    return task(title, 'orders', info)
  }
  if (s.orders.some((o) => !o.accepted)) return task('核对新合同要求', 'orders', info)
  if (!s.secondIntro && s.done) return task('跟进老客户引荐', 'orders', info)
  if (s.orders.length) return task('等待客户验收', 'orders', info)
  return task('派产品部走访客户', 'orders', info)
}
function cashflow(s: G.Game) {
  const n = Math.min(3, s.reports.length)
  const profit = G.lastQuarter(s)
  return [
    task('完成三次月末结算', 'settle', n + ' / 3 月', n >= 3),
    task('近三个月合计盈利', 'finance', G.signed(profit), n >= 3 && profit > 0),
  ]
}
function income(s: G.Game) {
  return s.online && G.service(s).overload
    ? task('处理 API 过载', 'api', '降低排队压力')
    : s.online
      ? task('检查报价与卡租', 'api', '核对月收入')
      : task('增加项目回款', 'orders', '查看客户需求')
}
function reputation(s: G.Game, n: number) {
  return task(
    s.rep >= n ? '声望达到 ' + n : '参加行业活动',
    'visits',
    '声望 ' + s.rep + ' / ' + n,
    s.rep >= n,
  )
}
function problems(s: G.Game) {
  const n = W.issueCount(s)
  return task('解决长期问题', 'fix', n ? '剩余 ' + n + ' 项' : '已解决', !n)
}
function business(s: G.Game) {
  const step = apiStep(s)
  const ready = s.stats[0] >= 40 && s.stats[2] >= 60
  const projected = G.lastQuarter(s)
  const test = s.exams?.some((e) => e.model === s.currentId)
  const service = chapter(
    '上线模型 API',
    [
      task('模型能力', step.page, s.stats[0] + ' / 40', s.stats[0] >= 40),
      task('可靠性', step.page, s.stats[2] + ' / 60', s.stats[2] >= 60),
      task('开通付费调用', 'api', s.launched ? '已上线' : '查看定价', !!s.launched),
    ],
    step.detail,
  )
  service.complete = !!s.launched
  const clients = chapter(
    '累计交付 5 笔订单',
    [sales(s, 1), sales(s, 3), sales(s, 5)],
    '先接老客户的引荐，也可以派产品部走访新客户。',
  )
  const brand = chapter(
    '让公司声望达到 60',
    [reputation(s, 30), reputation(s, 60)],
    '按期交付能积累口碑。榜单名次靠前时也可以公开成绩。',
  )
  const profit = chapter(
    '靠业务覆盖开支',
    cashflow(s),
    '最近三个月的经营净现金流合计要大于零，融资和奖金不计入。',
  )
  const list = [service, clients, brand, profit]
  if (W.issueCount(s)) list.push(chapter('消除经营风险', [problems(s)]))
  if (s.endless) {
    const extra = chapter('准备下一次商务谈判', [
      sales(s, 8),
      reputation(s, 65),
      ...cashflow(s).slice(1),
      problems(s),
    ])
    if (!Fate.buyout(s).proceeds) extra.steps.push(task('增加最近三个月销售回款', 'orders', '核对销售收入'))
    extra.complete = !G.finishReason(s, 'sale')
    list.push(extra)
  }
  const finished = !G.finishReason(s, 'win') && G.businessWin(s) && !s.endless
  const sale = !G.finishReason(s, 'sale') && !finished
  const current =
    finished || sale ? list.length : s.endless ? list.length - 1 : list.findIndex((c) => !c.complete)
  if (finished || sale)
    return finishList(
      list.filter((c) => c.complete),
      finished ? '团队想和你庆祝一下' : '收到新的商务邀约',
    )
  const result = pick(list, current)
  const more = result.items
  if (current === 1 && s.done < 3) more.pop()
  if (current === 2 && s.rep < 30) more.pop()
  if (current === 0 && !s.launched) {
    const action =
      s.project && !ready
        ? training(s)
        : task(
            step.action,
            step.page,
            ready
              ? '上线准备'
              : s.stats[0] < 40
                ? '能力 ' + s.stats[0] + ' / 40'
                : '可靠性 ' + s.stats[2] + ' / 60',
          )
    result.items = more.filter((x) => x.done)
    result.items.unshift(action)
    if (!ready) result.items.push(task('查看上线门槛', 'api', '定价与用卡'))
    result.items.push(sales(s, s.done + 1))
  } else if (current === 1) {
    more.push(
      task(
        '检查线上服务',
        'api',
        s.online ? (G.service(s).overload ? '需求过高' : '服务稳定') : '尚未开启',
        !!s.online && !G.service(s).overload,
      ),
    )
  } else if (current === 2) {
    more.push(
      task(test ? '查看模型榜' : '跑一次模型评测', 'rank-lab', test ? '自主选择公开' : '先看内部成绩'),
    )
    more.push(sales(s, s.done + 1))
  } else if (!result.stage.complete && projected <= 0 && current >= 3) more.push(income(s))
  return result
}
type Chapter = ReturnType<typeof chapter>
function pick(list: Chapter[], i: number) {
  const stage = list[i < 0 ? list.length - 1 : i]
  return { list, stage, items: [...stage.steps] }
}
function finishList(list: Chapter[], title: string) {
  return pick([...list, chapter(title, [task('阅读团队来信', 'letters', '由你决定')])], list.length)
}
function team(s: G.Game) {
  const leaders = s.life.leaders.map((id) => s.life.roster[id]).filter((p) => p && p.firm === 0)
  const trust = Math.max(0, ...leaders.map((p) => p.trust))
  const list = [
    chapter(
      '让一位同事带队',
      [task('任命一位负责人', 'hire', leaders.length + ' / 1 人', leaders.length > 0)],
      '展开部门里的「负责人」，选一位同事试试带队。',
    ),
    chapter(
      '磨合带队方式',
      [task('负责人信任达到 75', 'hire', trust + ' / 75', Fate.successors(s).length > 0)],
      '根据负责人的性格调整决策方式，月底观察信任变化。',
    ),
    chapter('留给团队稳定的生意', cashflow(s), '近三个月经营净现金流合计为正，合伙人才能放心接手。'),
  ]
  if (!G.finishReason(s, 'handover')) return finishList(list, '合伙人想跟你聊聊')
  const i = list.findIndex((x) => !x.complete)
  const result = pick(list, i)
  if (i === 0)
    result.items.push(
      task('扩充团队', 'road-recruit', s.team.length + ' 人在职'),
      task('约人叙旧', 'calendar', '经营人脉'),
    )
  else if (i === 1)
    result.items.push(
      task('支援负责人', 'stafftime', '按性格选择分工'),
      task('调节工作节奏', 'calendar', '体力 ' + s.life.hp),
    )
  else result.items.push(income(s), sales(s, s.done + 1))
  return result
}

// Only name a technology when its card is visible. Otherwise lead to the
// nearest available prerequisite or the resource preventing discovery.
function science(s: G.Game, key: string): Step {
  const next = G.researchStep(s, key)
  if (next) {
    const t = tech.find((x) => x.key === next)!
    const job = G.studyFor(s, next)
    if (job) {
      const { next: end, months } = G.projection(s, job)
      const note = job.paused
        ? '暂停中'
        : !job.staff
          ? '待分配'
          : months === 1
            ? '月底完成'
            : `${Math.floor(job.progress)}% → ${Math.floor(end)}%`
      return task('在研 · ' + t.name, 'node-' + next, note)
    }
    return task('研发 · ' + t.name, 'node-' + next, s.tech[next] ? '已掌握' : '查看技术', !!s.tech[next])
  }
  const pre = G.prerequisites(key).find((x) => !s.tech[x])
  if (pre) return science(s, pre)
  const t = tech.find((x) => x.key === key)!
  if (t.dept && s.levels[1] < t.dept)
    return task('建设模型部', 'model-growth', `等级 ${s.levels[1]} / ${t.dept}`)
  if (t.min && (t.stage === 6 ? T.scores(s)[1] : s.stats[0]) < t.min)
    return task(t.stage === 6 ? '提高编程能力' : '提升模型能力', 'train', `目标 ${t.min}`)
  return task('积累研发经验', 'rd', `技术积累 ${G.knowledge(s)} / ${G.threshold(s, key)}`)
}
const scales = [...milestones.slice(1), { size: 1000, tokens: 10000 }]
function scaleIndex(s: G.Game) {
  return Math.min(3, Math.max(0, (s.proof ?? 0) - 1))
}
export function scaleDraft(s: G.Game): T.Plan {
  const { size, tokens } = scales[scaleIndex(s)]
  return {
    ...T.planFor(s),
    size,
    tokens,
    cards: Math.max(1, Math.min(T.slots(s), size < 14 ? 16 : size < 70 ? 128 : size < 1000 ? 512 : 2048)),
    activated: s.tech.moe && size >= 1000 ? 32 : undefined,
  }
}
function prepareLab(s: G.Game): Step[] {
  const p = scaleDraft(s)
  const corpus = T.corpus(s)
  const needed = p.tokens / 2
  const ready = corpus >= needed
  const list: Step[] = []
  if (s.project) list.push(training(s))
  if (!ready) {
    const pack = T.datasetPacks[s.packs ?? 0]
    const cause = !s.tech.corpus ? 'corpus' : pack && !s.tech[pack.requires] ? pack.requires : ''
    if (cause) list.push(science(s, cause))
    else if (pack && s.cash < pack.cost) list.push(task('筹措语料采购款', 'finance', G.compact(pack.cost)))
  }
  list.push(task('储备训练语料', 'data', T.scaleName(corpus) + ' / ' + T.scaleName(needed), ready))
  if (p.size >= 1000)
    list.push(task('扩建模型部', 'model-growth', `等级 ${s.levels[1]} / 3`, s.levels[1] >= 3))
  if (!s.project) {
    if (!T.slots(s)) list.push(task('释放或增租显卡', 'rent', '可用整卡 0'))
    if (!T.crewLimit(s)) list.push(task('给训练留出人手', 'hire', '模型部需 0.5 人'))
    if (T.dataCost(s, p) > s.cash + (s.backing ?? 0))
      list.push(task('筹措训练资金', 'finance', '数据费 ' + G.compact(T.dataCost(s, p))))
    const estimate = T.estimate(s, p)
    if (ready && estimate.months > 6 && Number.isFinite(estimate.months))
      list.push(task('比较扩容报价', 'rent', '现有卡需 ' + estimate.months + ' 月'))
    list.push(
      task('预览 ' + T.scaleName(p.size) + ' 预训练', 'scale-draft', T.scaleName(p.tokens) + ' Token'),
    )
  }
  return list
}
function lab(s: G.Game) {
  const n = scaleIndex(s)
  const list = scales.map(({ size, tokens }, i) =>
    chapter(
      `完成 ${T.scaleName(size)} × ${T.scaleName(tokens)} 预训练`,
      i === n && !s.frontier ? prepareLab(s) : [task('预训练', 'train', '', !!s.frontier || i < n)],
      T.corpus(s) < tokens / 2
        ? `同一份语料最多用两轮，训练 ${T.scaleName(tokens)} Token 至少需要 ${T.scaleName(tokens / 2)} 语料。`
        : '参数量和数据量要在同一次预训练中达标。先看预算和预计工期。',
    ),
  )
  if (!s.frontier) return pick(list, n)
  const needed = G.reserveGoal(s)
  list.push(
    chapter('完成独立复核', [
      science(s, 'audit'),
      task(
        '留出半年开支和应还贷款',
        'finance',
        s.cash >= needed ? '储备充足' : '还差 ' + G.compact(needed - s.cash),
        s.cash >= needed,
      ),
    ]),
  )
  if (W.issueCount(s)) list.push(chapter('解决未结问题', [problems(s)]))
  if (G.researchWin(s) && !W.issueCount(s)) {
    if (s.endless)
      return pick(
        [...list, chapter('继续探索', [task('转向自主研发', 'path-autonomy', '切换方向')])],
        list.length,
      )
    return finishList(list, '团队想和你庆祝一下')
  }
  return pick(
    list,
    list.findIndex((x) => !x.complete),
  )
}
function explore(s: G.Game) {
  const code = T.scores(s)[1]
  const list = [
    chapter('给研究助手准备底座', [
      task('启用万亿参数模型', 'library', T.scaleName(s.model) + ' / 1T', s.model >= 1000),
      task('训练编程能力', 'train', code + ' / 80', code >= 80),
    ]),
    chapter('让助手独立做实验', [science(s, 'autolab'), science(s, 'swarm')]),
    chapter('尝试改进下一代模型', [science(s, 'rsi')]),
  ]
  if (s.project?.finished && s.model < 1000) list[0].steps.unshift(training(s))
  const i = list.findIndex((c) => !c.complete)
  if (i >= 0) return pick(list, i)
  const gaps = Fate.checks(s, 'control')
  list.push(
    chapter('复核助手的权限', [
      task('阅读第一封合并请求', 'rsi', '由你决定'),
      ...gaps.slice(0, 2).map(([k]) => science(s, k)),
      task('独立复核与安全措施', 'tree', 5 - gaps.length + ' / 5', !gaps.length),
    ]),
  )
  return pick(list, list.length - 1)
}
// One parallel research goal. Resolve each branch through the same discovery
// rules as the atlas. An investment in progress takes priority over a new one.
const benefits: Record<string, string> = {
  data: '解锁语料侧重',
  rights: '可用语料 +160B',
  corpus: '可用语料 +760B',
  filter: '有效数据 +20%',
  tokenizer: '有效数据 +8%',
  eval: '改善可靠性',
  sdk: 'API 需求 +15%',
  feedback: '加强产品推广',
  domain: '新单报价 +10%',
  rag: '部署费 −15%',
  enterprise: '新单报价 +12%',
  support: '运维费 −25%',
  quant: '降低推理开销',
  paged: 'API 吞吐 +15%',
  cache: '单卡吞吐 +20%',
  sft: '改善指令跟随',
  checkpoint: '缓解显存不足',
  mesh: '通信开销减半',
  zero: '减少显存占用',
  bf16: '训练吞吐 +12%',
  pack: '预训练吞吐 +8%',
  pilot: '解锁智能体工程',
  repo: '研发预算 −5%',
  runner: '联调卡时减半',
  guard: '减少集群损失',
  audit: '发现评测泄漏',
  ablate: '每月积累 +2',
}
function recommend(s: G.Game, path: Path, stage: number) {
  const routes = {
    business: [
      ...(s.online && G.service(s).overload ? ['paged', 'cache'] : []),
      ...(stage === 0 && s.stats[2] < 60 ? ['eval'] : []),
      ...(stage === 0 ? ['sdk', 'quant'] : []),
      'enterprise',
      'support',
      'paged',
      'cache',
      'pilot',
    ],
    lab: [
      'data',
      'rights',
      'filter',
      'corpus',
      'bf16',
      'mesh',
      'zero',
      'pack',
      'audit',
      'synth',
      'mid',
      'moe',
      'ablate',
    ],
    team: ['feedback', 'pilot', 'repo', 'runner', 'support', 'guard', 'ablate'],
    autonomy: ['autolab', 'swarm', 'audit', 'guard', 'ablate'],
  }
  const actions = G.research(s)
  for (const target of routes[path]) {
    const key = G.researchStep(s, target)
    if (!key || s.tech[key]) continue
    const action = actions.find((a) => a.id === 'rd-' + key)
    if (!action || G.blocked(s, action)) continue
    return science(s, key)
  }
}
export function roadmap(s: G.Game) {
  const path = currentPath(s)
  const { list, stage, items } = { business, team, lab, autonomy: explore }[path](s)
  const goals = items.filter((x, i) => items.findIndex((o) => o.title === x.title) === i)
  const index = list.indexOf(stage)
  const requiredTech = goals.find((g) => !g.done && g.page.startsWith('node-'))
  const current = s.studies?.find((j) => !j.response)
  const showResearch = !goals.some((g) => g.page === 'letters') && !s.ending
  const research =
    current && showResearch
      ? (goals.find((g) => g.page === 'node-' + current.key) ?? science(s, current.key))
      : (requiredTech ?? (showResearch && !s.tech.rsi ? recommend(s, path, index) : undefined))
  const focus = research?.page.slice(5)
  if (research && focus) {
    if (!current) research.info = benefits[focus] || '查看技术'
    if (!goals.includes(research)) {
      // Leave the first actionable milestone in front of optional work.
      const main = goals.findIndex((g) => !g.done)
      const priority = !current && !s.project && path === 'lab' && !s.frontier
      goals.splice(priority ? 0 : main + 1, 0, research)
    }
  }
  // A running job is background work. Let the founder schedule the month
  // and go to the settlement preview without re-opening the same project.
  const running = T.reserved(s) > 0
  const workingOnModel =
    running &&
    ((path === 'lab' && !s.frontier) ||
      (path === 'business' && stage === list[0] && !s.launched && (s.stats[0] < 40 || s.stats[2] < 60)))
  if (workingOnModel && !goals.some((x) => x.page === 'settle'))
    goals.push(task('核对月末账单', 'settle', '推进训练'))
  if (current?.staff && !goals.some((x) => x.page === 'settle'))
    goals.push(task('核对月末账单', 'settle', '推进研发'))
  const promise = s.deals
    ?.map((x) => x.promise)
    .filter((p) => p && !p.result)
    .sort((a, b) => a!.due - b!.due)[0]
  const urgent = s.orders.some((o) => o.accepted && o.due <= s.turn)
    ? task('检查本月到期订单', 'orders', '即将到期')
    : G.runway(s) < 2
      ? task('检查月底资金', 'finance', '现金紧张')
      : promise && promise.due <= s.turn + 1
        ? task('核对融资承诺', 'finance', promise.due === s.turn ? '本月到期' : '下月到期')
        : undefined
  if (promise && !urgent) goals.push(task('核对融资承诺', 'finance', '剩 ' + (promise.due - s.turn) + ' 月'))
  const next =
    urgent ??
    goals.find((x) => !x.done && !(x.page.startsWith('node-') && G.studyFor(s, x.page.slice(5))?.staff)) ??
    task('查看团队来信', 'letters', '新的来信')
  return {
    path,
    focus,
    stage: stage.title,
    hint: workingOnModel ? '训练在月底推进。可以先安排日程，空下的时间会用来休息。' : stage.hint,
    completed: list.map((c) => c.complete),
    steps: goals,
    next,
    urgent,
    index,
    total: list.length,
    past: list
      .slice(0, index)
      .filter((c) => c.complete)
      .map((c) => c.title),
  }
}
