import { roomFor, moodBonus, seating } from './offices.ts'
import type { Game, Action } from './game.ts'
import { staff, assignment, origins } from './content.ts'
import { drawCircle } from './connections.js'
import { tonight } from './evenings.js'
import { endings } from './stories.ts'

export const universities = [
  '清花大学 北鲸大学 浙里大学 复蛋大学 上海焦糖大学 南鲸大学 花中科大 哈工大鹅 中山大雪 西安焦糖大学 北邮电兔 中国科大喵',
  '斯坦福袋 麻薯理工 加州伯克梨 卡内基梅龙 哈福大学 耶噜大学 华盛顿大雪 普林甜顿 哥伦比鸭 康奈鹅 伊利诺伊香槟杯 加州理喵',
].map((t) => t.split(' '))
const pastCompanies = [
  '淘气巴巴 比特跳动 拼好好 鹅厂云 幻放量化 美团子 快爪 百渡 小米粒 京冬 菊厂 网易云朵',
  '谷鸽 脸谱喵 亚麻逊 软微云 西格喵量化 爱果 英伟喵 油管子 甲骨喵 赛富时光 星舰厂 奈飞鱼 深心实验室',
].map((t) => t.split(' '))
export function founderTitle(s: Game, i = s.origin) {
  const profile = origins[i]
  const company = pastCompanies[s.region][profile.employer]
  if (i === 1) return universities[s.region][profile.school[s.region]] + '研究员'
  if (i === 2) return company + '工程师'
  if (i === 3) return company + '创始人'
  return company + profile.role
}
const opponents = [
  ['浅度求索', '比特跳动', '鹅厂云', '月之暗喵'],
  ['开放爱', '谷鸽', '软微云', '羊驼实验室'],
]
export const firmName = (s: Game, id: number) => (id === 0 ? s.name : opponents[s.region][id - 1])
export const fields = ['模型', '产品', 'Infra']
export const deptFor = [1, 0, 2]
export const styles = [
  { name: '目标授权', agenda: 1, description: '你定目标，负责人拍板' },
  { name: '共同决策', agenda: 0, description: '一起复盘，培养负责人' },
]
export const modes = styles.map((style) => style.name)
export function supportBoost(s: Game, d: number) {
  const [expertise, management, communication] = s.life.roster[0].skills
  const capability = [
    expertise * 0.25 + management * 0.2 + communication * 0.55,
    expertise * 0.8 + management * 0.15 + communication * 0.05,
    expertise * 0.65 + management * 0.25 + communication * 0.1,
  ][d]
  return Math.round(35 * (capability / 100) * (origins[s.origin].familiarity[d] / 100))
}
export const personalities = [
  { name: '独立型', line: '给我目标就行。周报可以用提交记录代替吗？' },
  { name: '协作型', line: '大事一起拍板。别等上线了才说咱俩想的不是一个产品。' },
  { name: '实战型', line: '你来跟我一起跑一轮，比开三次会管用。' },
]
export const supportEffect = (s: Game, d: number) =>
  Math.round(supportBoost(s, d) * (1 + 0.25 * Math.max(0, (s.life.assist?.[d] ?? 0) - 1)))
export const supported = (s: Game, d: number) => (s.life.assist?.[d] ?? 0) > 0
export const values = ['坚持复现', '看重承诺', '乐于带教', '争分夺秒', '重视署名']
export const dimensions = ['专业', '管理', '沟通', '心态', '原则']
export const connections = ['校友', '前同事', '师徒', '同好']
export const lanes = [
  {
    name: '模型开源',
    icons: [19, 40, 28, 30],
    release: '开放模型权重',
    wave: '开源潮',
    impact: '研发费用 −10%。同行开始争夺开发者。',
    advantage: '社区交回错例，训练有效数据 +15%',
  },
  {
    name: '企业交付',
    icons: [36, 35, 34, 42],
    release: '公开接入标准',
    wave: '接口通用',
    impact: '客户换供应商更容易。新订单验收要求提高 2 点，部署成本 −20%。',
    advantage: '成为默认供应商，新单报价 +12%',
  },
  {
    name: '推理服务',
    icons: [25, 26, 33, 21],
    release: '发起价格战',
    wave: '推理平价',
    impact: 'API 收入单价 −20%，需求 +45%。同行转向推理优化。',
    advantage: '提前锁定机房，月租再降 15%',
  },
]
export type Link = { id: number; kind: number; via: string; student: boolean }
export type Rank = 'R' | 'SR' | 'SSR'
export type Person = {
  rank?: Rank
  id: number
  face: number
  name: string
  role: string
  firm: number
  field: number
  school: string
  last: string
  years: number
  links: Link[]
  skills: number[]
  pref: number
  value: number
  trust: number
  bond: number
  met: number
  via?: number
  decline?: number
  questions: number
  onboarding?: 5 | 6
  interviewOrder?: number[]
  insight?: number
  pay: number
  since: number
  protected: number
}
export type Rival = {
  points: number[]
  focus: number
  effort: number
  released: number[]
  delay: number[]
}
type Notice = { id: number; from: number; followers: number[] }
export type Memory = {
  turn: number
  kind: '下班以后' | '创业插曲'
  title: string
  photo: number
  text: string
  choice: string
  result: string
  line?: string
}
export function remember(s: Game, page: Memory) {
  const pages = (s.life.journal ??= [])
  pages.unshift(page)
}
export type Life = {
  journal?: Memory[]
  seed: number
  roster: Person[]
  friends: number[]
  meetups: number[]
  lastIntro?: number
  lastInvite?: number
  leaders: number[]
  mode: number[]
  assist?: number[]
  labUsed: number[]
  hr: boolean
  founderInterviews?: number
  hrInterviews?: number
  hiringMonth?: number
  hp: number
  plan: number[]
  outings: number
  tales: number
  flags: Record<string, boolean | number>
  ready: boolean
  buff: number[]
  firms: Rival[]
  waves: number[]
  news: { turn: number; msg: string; personal?: boolean }[]
  offer: Notice | null
  lastOffer: number
  marked: number[]
  damage: boolean
  scandal: number
  exposed: boolean
  trips: number[]
  pitch: boolean
}
export type NightOption = {
  caption: string
  gain: string
  thanks: string
  flag?: string
  friends?: number[]
  hp?: number
  field?: number
  stash?: number
  amount?: number
}
export type Night = {
  id: number
  name: string
  series: string
  titles: string[]
  scene: string
  art: string
  line: string
  text: string
  penalty?: number
  options: NightOption[]
}
const zeros = () => [0, 0, 0]
const int = (seed: number, n: number, limit: number) => {
  let x = Math.imul(seed ^ (n * 374761393), 0x45d9f3b)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return ((x ^ (x >>> 16)) >>> 0) % limit
}
export const rankBonus = { R: 0, SR: 5, SSR: 11 }
function assignRank(seed: number, p: Person) {
  if (!p.id || p.rank) return
  const recurring: Record<number, Rank> = { 1: 'SR', 2: 'R', 3: 'R', 4: 'SSR', 5: 'R', 7: 'SR' }
  const roll = int(seed, 50000 + p.id, 100)
  p.rank = recurring[p.id] ?? (roll < 7 ? 'SSR' : roll < 35 ? 'SR' : 'R')
  for (let i = 0; i < 3; i++) p.skills[i] = Math.min(99, p.skills[i] + rankBonus[p.rank])
}
export function interviewer(s: Game, p: Person) {
  const w = s.life
  const [expertise, management, communication] = w.roster[0].skills
  const familiarity = origins[s.origin].familiarity[deptFor[p.field]] / 100
  const founder = Math.min(
    95,
    Math.round(management * 0.4 + communication * 0.3 + expertise * familiarity * 0.3) +
      Math.min(15, w.founderInterviews ?? 0),
  )
  const hr = w.hr ? Math.min(95, 80 + (w.hrInterviews ?? 0)) : 0
  return hr >= founder && w.hr ? { name: 'HR', skill: hr } : { name: '创始人', skill: founder }
}
// Keep bits 0–2 compatible with interviews in existing saves.
export const interviewLimit = 3
export const interviewTopics = [
  { title: '项目', prompt: '哪部分是你亲手做的？', evidence: 32 },
  { title: '原则', prompt: '榜单刷到第一，发现考题泄漏了呢？', evidence: 20 },
  { title: '管理', prompt: '团队意见不合，你怎么带？', evidence: 23 },
  { title: '动机', prompt: '下一份工作，最想换来什么？', evidence: 8 },
]
export const terms = [
  { id: 4, name: '专项经费', reply: '这笔钱够我把搁置的想法跑一遍了。' },
  { id: 5, name: '部门带队', reply: '那我把前三个月的招人计划也带上。' },
  { id: 6, name: '创始人带教', reply: '说好了，第一轮复盘咱俩一起。' },
] as const
export const asked = (p: Person, i: number) => !!(p.questions & (1 << i))
export const dialogue = (p: Person) => p.interviewOrder ?? [0, 1, 2, 3, 4, 5, 6].filter((i) => asked(p, i))
export const agreedTerm = (p: Person) => terms.find((t) => asked(p, t.id))
export function motivation(s: Game, p: Person) {
  const index = p.id === 4 ? 1 : p.id === 5 ? 0 : int(s.life.seed, 82000 + p.id, terms.length)
  const openness = int(s.life.seed, 83000 + p.id, 33) - 16
  const reason = openness < -6 ? '还有一笔年终奖没拿。' : openness > 6 ? '组散了，想早点走。' : '换工作不急。'
  const wish = [
    ['有笔钱试自己的想法，比多发一张工牌强。', '上个组连试错都要写 ROI，我想有点自己的预算。'],
    ['我想自己带一支队，不想再当影子组长。', '上次说让我带队，最后只带了个微信群。'],
    ['想跟创始人一起干，别只在年会上见。', '上个老板只在群里发问号。这次想有人带我跑一轮。'],
  ][index][p.id % 2]
  return { term: terms[index], openness, line: reason + wish }
}
export function pitchBonus(s: Game, p: Person) {
  const promise = agreedTerm(p)
  return !promise ? 0 : promise.id === motivation(s, p).term.id ? 26 : -8
}
export function onboardingStatus(s: Game, p: Person) {
  if (!p.onboarding || p.firm) return
  const leader = p.onboarding === 5
  const kept = leader ? s.life.leaders[p.field] === p.id : supported(s, deptFor[p.field])
  const task = leader
    ? '让' + p.name + '带领' + fields[p.field] + '部'
    : '带教' + p.name + ' · 支援' + fields[p.field] + '部'
  return { kept, task, change: kept ? 10 : -20 }
}
const questionsAsked = (p: Person) =>
  interviewTopics.filter((_, i) => asked(p, i)).length + Number(!!agreedTerm(p))

// Persist the best reading of the answers. Changing interviewers alone reveals nothing new.
export function assessment(s: Game, p: Person) {
  const count = questionsAsked(p)
  const examiner = interviewer(s, p)
  const skill = p.insight ?? examiner.skill
  const possible: Rank[] = []
  if (p.rank) {
    const difficulty = int(s.life.seed, 80000 + p.id, 21)
    const evidence =
      skill + interviewTopics.reduce((v, t, i) => v + (asked(p, i) ? t.evidence : 0), 0) - difficulty
    if (!p.firm || p.since > 0 || (count >= 2 && evidence >= 121)) {
      possible.push(p.rank)
    } else if (p.questions & 15 && evidence >= 72) {
      // The middle tier can appear in either pair. Neither order nor colour singles out the answer.
      const upper = p.rank === 'SSR' || (p.rank === 'SR' && int(s.life.seed, 81000 + p.id, 2) === 1)
      if (upper) possible.push('SR', 'SSR')
      else possible.push('R', 'SR')
    }
  }
  return { count, skill, examiner, possible, confirmed: possible.length === 1 ? possible[0] : undefined }
}
export const visibleRank = (s: Game, p: Person) => assessment(s, p).confirmed
const core = [1, 2, 0, 3, 5, 10, 11, 4, 7, 12]
export const pid = (i: number) => core[i] ?? i - 100
export const sid = (id: number) => (core.includes(id) ? core.indexOf(id) : id + 100)
export const getPerson = (s: Game, i: number) => s.life.roster[pid(i)]
export const dept = (s: Game, i: number) =>
  i === 2 ? origins[s.origin].department : (assignment[i] ?? deptFor[getPerson(s, i).field])
export const salaryBase = (s: Game, i: number) => staff[i]?.pay * 4 || getPerson(s, i).pay
export const united = (s: Game, id: number) => s.life.friends.includes(id)
const addFriend = (s: Game, id: number) => {
  if (!united(s, id)) {
    s.life.friends.push(id)
    const p = s.life.roster[id]
    p.bond = 28
    p.met = s.turn
  }
}
export function befriend(s: Game, id: number, amount: number) {
  if (!id || !s.life.roster[id]) return
  addFriend(s, id)
  const p = s.life.roster[id]
  p.bond = clamp100(p.bond + amount)
}
function initialBond(p: Person) {
  return !p.id ? 100 : !p.firm ? 72 : p.id === 4 ? 70 : p.id === 7 ? 48 : 35
}
export function upgradeContacts(s: Game) {
  const w = s.life
  // Old saves stored hands-on leadership as a standing order. Never book time on load.
  w.mode = w.mode.map((mode) => (mode === 2 ? 1 : mode))
  if (!w.meetups) {
    s.ap += w.plan[0]
    w.plan[0] = 0
    w.meetups = []
    player(s).points = []
    player(s).focus = -1
    for (const key of ['first', 'monthPoints', 'equityBid']) Reflect.deleteProperty(w, key)
    for (const c of w.firms) Reflect.deleteProperty(c, 'reserve')
  }
  for (const p of w.roster) {
    assignRank(w.seed, p)
    if (p.firm && p.questions && !p.since) p.insight ??= interviewer(s, p).skill
    p.bond ??= united(s, p.id) ? initialBond(p) : 0
    p.met ??= 0
  }
}
export const time = (hp: number) => (hp < 42 ? 6 : hp < 85 ? 8 : 9)
export const clamp100 = (n: number) => Math.max(0, Math.min(100, n))
export function createLife(
  s: Pick<Game, 'region' | 'team' | 'origin' | 'turn'>,
  seed = Math.floor(Math.random() * 0x100000000),
  size = 192,
): Life {
  const r = s.region,
    other = 1 - r
  const blend = (list: string[][]) => [...list[r], ...list[r], ...list[other]]
  const profile = origins[s.origin]
  const roster = drawCircle(seed, {
    size,
    founderSchool: profile.school[r],
    founderLast: profile.employer,
    founderField: deptFor[profile.department],
    schools: blend(universities),
    alumni: blend(pastCompanies),
    extra: [
      ['宋屿', 11, 2, 1, 2, 2, 8, '交付经理'],
      ['顾言', 14, 3, 2, 5, 3, 8, '推理工程师'],
      ['沈欢', 16, 4, 1, 0, 7, 11, '运营负责人'],
    ],
  }) as unknown as Person[]
  const friends = [0, 1, 2, 3, 4, 7]
  for (const p of roster) {
    const roll = (i: number, l: number) => int(seed, p.id * 100 + i, l)
    const hired = s.team.includes(sid(p.id))
    const ability = Math.min(97, 48 + p.years * 2 + roll(1, 24))
    p.skills = [
      ability,
      Math.min(98, 28 + p.years * 3 + roll(2, 30)),
      42 + roll(3, 54),
      66 + roll(4, 34),
      45 + roll(5, 52),
    ]
    p.value = roll(6, 5)
    p.pref = roll(7, 3)
    p.trust = hired ? 78 : 48 + roll(8, 21)
    p.questions = hired ? 7 : 0
    p.since = hired ? 1 : 0
    p.protected = 0
    p.met = 0
    p.pay = Math.round((9600 + p.years * 1750 + ability * 115) / 500) * 500
    if (hired) {
      p.firm = 0
      if (!friends.includes(p.id)) friends.push(p.id)
    }
    p.bond = friends.includes(p.id) ? initialBond(p) : 0
  }
  roster[0].role = profile.role + '出身'
  roster[0].skills = [...profile.skills]
  roster[4].pref = 0
  roster[4].value = 2
  roster[4].skills = [93, 94, 85, 82, 92]
  roster[5].pref = 2
  roster[5].value = 0
  roster[5].skills = [81, 48, 64, 85, 87]
  roster[7].pref = 1
  roster[7].value = 1
  for (const p of roster) assignRank(seed, p)
  const firms = [-1, 0, 1, 2, 0].map((focus, id) => ({
    focus,
    points: id ? zeros().map((_, f) => (f === focus ? 4 : 1)) : [],
    effort: 1 + int(seed, id + 93, 3),
    released: zeros(),
    delay: zeros(),
  }))
  return {
    seed,
    roster,
    friends,
    meetups: [],
    leaders: [-1, -1, -1],
    mode: [1, 1, 1],
    labUsed: zeros(),
    hr: false,
    hp: 74,
    plan: zeros(),
    outings: 0,
    tales: 0,
    flags: {},
    ready: false,
    buff: zeros(),
    firms,
    waves: [-1, -1, -1],
    news: [],
    offer: null,
    lastOffer: 0,
    marked: [],
    damage: false,
    scandal: 0,
    exposed: false,
    trips: [-4, -4, -4],
    pitch: false,
  }
}
export const night = (s: Game): Night => {
  const w = s.life
  const t = tonight({ ...w, friends: new Set(w.friends) }) as Night
  if (w.tales === 0) {
    const profile = origins[s.origin]
    t.line = profile.nightLine
    t.text = profile.firstNight
  }
  if (s.region) {
    t.scene = t.art === 'noodles' ? '湾区夜市' : t.scene
    t.text = t.text.replaceAll('西湖边', '海湾边')
    t.options.forEach((o) => (o.thanks = o.thanks.replaceAll('西湖边', '海湾边')))
    t.art = t.art === 'office' ? 'sf-loft' : t.art.replace('hz-', 'sf-')
  }
  return t
}
export const nextNight = (s: Game) => 2 + 3 * s.life.tales
export const addNews = (s: Game, msg: string, personal = false) => {
  const w = s.life
  w.news.unshift({ turn: s.turn, msg, personal })
  w.news.length = Math.min(w.news.length, 100)
}
export function afterHours(s: Game, index: number) {
  const w = s.life,
    t = night(s),
    o = t.options[index]
  if (!w.ready || s.review || !o) return
  befriend(s, t.id, o.stash === 1 ? -6 : o.friends?.length || o.field !== undefined ? 9 : 4)
  for (const id of o.friends ?? []) befriend(s, id, 6)
  if (o.field !== undefined) w.buff[o.field]++
  if (o.stash === 0) s.insight += o.amount ?? 0
  if (o.stash === 1 || t.penalty)
    s.rep = clamp100(s.rep + (o.stash === 1 ? (o.amount ?? 0) : 0) - (t.penalty ?? 0))
  if (o.stash === 2) w.buff[2] += o.amount ?? 0
  if (o.flag) w.flags[o.flag] = true
  if (o.flag === 'share' && o.friends?.length) w.flags.guest = o.friends[0]
  const hp = clamp100(w.hp + (o.hp || 0))
  const gained = time(hp) - time(w.hp)
  if (s.ending !== 'broke') {
    s.ap += gained
    s.capacity += gained
  }
  w.hp = hp
  w.roster[0].skills[3] = clamp100(w.roster[0].skills[3] + (o.hp || 0))
  remember(s, {
    kind: '下班以后',
    turn: Math.max(1, s.turn - 1),
    title: t.name,
    photo: [7, 8, 7, 4, 7, 1, 6, 5, 7][w.tales] ?? 7,
    line: t.line,
    text: t.text,
    choice: o.caption,
    result: o.thanks + '　' + o.gain,
  })
  w.ready = false
  w.tales++
  const msg = t.name + ' · ' + o.caption + '。' + o.thanks
  addNews(s, msg, true)
  return msg
}
export const timeUsed = (s: Game) => Math.max(0, s.capacity - s.ap - s.life.plan.reduce((a, b) => a + b, 0))
export const energyAfter = (s: Game) => {
  const [work, meet, run] = s.life.plan
  return clamp100(s.life.hp - timeUsed(s) * 3 - work * 5 - meet * 2 + run * 8 + s.ap * 4)
}
// Energy determines next month's action budget. Morale and chronic overwork
// affect the founder's state of mind separately, even when energy recovers.
export function moodAfter(s: Game) {
  const [work, meet, run] = s.life.plan
  const energy = energyAfter(s)
  const overload = (energy <= 25 ? 10 : energy < 42 ? 3 : 0) + (work === 3 ? 4 : 0) + (s.ap === 0 ? 3 : 0)
  const recovery = 2 * (Math.min(3, s.ap) + meet + run)
  return clamp100(s.life.roster[0].skills[3] + recovery - overload + moodBonus(s.lease.morale))
}
export const teamActions = (s: Game) =>
  s.life.leaders.reduce((n, id, i) => (id < 0 ? n : n + styles[s.life.mode[i]].agenda), 0)
export const player = (s: Game) => s.life.firms[0]
export const introductionBond = 65
export const canRefer = (s: Game, p: Person) =>
  p.id !== 0 && united(s, p.id) && p.bond >= introductionBond && p.met < s.turn
export function pathTo(s: Game, id: number, via = -1) {
  if (!s.life.roster[id]) return []
  if (united(s, id)) return [id]
  for (const sponsor of via < 0 ? s.life.friends : [via]) {
    const p = s.life.roster[sponsor]
    if (p && canRefer(s, p) && p.links.some((e) => e.id === id)) return [sponsor, id]
  }
  return []
}
export function applicants(s: Game) {
  const w = s.life
  if (!w.hr) return []
  return w.roster
    .filter((p) => p.id >= 13)
    .sort((a, b) => int(w.seed, a.id + s.turn * 731, 9999) - int(w.seed, b.id + s.turn * 731, 9999))
    .slice(0, 6)
    .filter((p) => p.firm !== 0)
}
export const fromHR = (s: Game, p: Person) => applicants(s).includes(p)
export const market = (p: Person) => core.slice(4).includes(p.id)
export function offerChance(s: Game, p: Person, premium = false) {
  const hr = fromHR(s, p)
  const raw =
    32 +
    (hr ? 30 : market(p) ? 17 : 0) +
    p.bond * 0.4 +
    s.rep * 0.25 +
    (s.lease.morale - 65) * 0.55 +
    motivation(s, p).openness -
    Math.min(18, Math.max(0, p.years - 6) * 3) +
    pitchBonus(s, p) +
    (s.life.hr ? 5 : 0) +
    (premium ? 15 : 0) -
    Math.max(0, p.trust - 55) * 0.4
  return Math.min(97, Math.max(12, Math.round(raw)))
}
export function offerAction(s: Game, p: Person, pay: number, key: string, premium = false): Action {
  const w = s.life,
    hr = fromHR(s, p),
    personal = united(s, p.id) && !hr
  const chance = offerChance(s, p, premium)
  // One private decision per person and month. Reopening the profile cannot reroll it.
  const accept = int(w.seed, 77383 + 257 * s.turn + p.id, 100) < chance
  const reason = !p.firm
    ? '已入职'
    : p.protected >= s.turn
      ? '已留任'
      : !roomFor(s)
        ? '工位已满'
        : p.decline && p.decline + 2 > s.turn
          ? p.decline === s.turn
            ? '已婉拒'
            : '下月再约'
          : personal && w.lastInvite === s.turn
            ? '本月已邀约'
            : ''
  return {
    id: key,
    title: premium ? '加签字费' : '发出邀约',
    type: '团队',
    reason,
    cost: Math.round(pay * ((united(s, p.id) ? 0.4 : 0.5) + (premium ? 1 : 0) + (asked(p, 4) ? 1 : 0))),
    charge: accept,
    complete: () => {
      if (personal) w.lastInvite = s.turn
      if (!accept) {
        p.decline = s.turn
        const why =
          s.lease.morale < 60
            ? '听说你们最近有点累。'
            : s.rep < 30
              ? '想再看看你们的产品。'
              : '手上的项目还没收尾。'
        return p.name + '婉拒了邀约。“' + why + '”'
      }
      join(s, p.id)
      befriend(s, p.id, 5)
      return p.name + ' 加入团队，担任' + p.role + '。'
    },
  }
}
// The same interview preference drives the preview, available hours and month-end growth.
function reaction(p: Person, mode: number, handsOn: boolean) {
  const joint = mode === 1
  if (p.pref === 0)
    return joint ? { affinity: 24, trust: -1, management: 2 } : { affinity: 44, trust: 3, management: 1 }
  if (p.pref === 1)
    return joint ? { affinity: 44, trust: 3, management: 2 } : { affinity: 19, trust: -3, management: 0 }
  if (handsOn)
    return joint ? { affinity: 44, trust: 3, management: 3 } : { affinity: 39, trust: 2, management: 2 }
  return joint ? { affinity: 32, trust: 1, management: 1 } : { affinity: 19, trust: -2, management: 0 }
}
export function fit(p: Person, mode: number, handsOn = false) {
  const { affinity } = reaction(p, mode, handsOn)
  return Math.min(100, Math.round((p.trust + p.skills[1]) * 0.28 + affinity))
}
export function leadership(s: Game, p: Person, mode: number, handsOn = supported(s, deptFor[p.field])) {
  const compatibility = fit(p, mode, handsOn)
  const expertise = p.skills[0] * 0.6 + p.skills[1] * 0.4
  const efficiency =
    100 + Math.round((expertise * compatibility) / 200) + (handsOn ? supportEffect(s, deptFor[p.field]) : 0)
  const { trust, management } = reaction(p, mode, handsOn)
  return { fit: compatibility, efficiency, trust, management }
}
export function join(s: Game, id: number, batch = false) {
  const w = s.life,
    p = w.roster[id]
  if (!p.firm || !roomFor(s)) return
  const old = p.firm
  p.since = s.turn
  p.trust = Math.min(98, p.trust + 12)
  const term = agreedTerm(p)
  if (term?.id === 5 || term?.id === 6) p.onboarding = term.id
  if (term?.id === 4) p.skills[0] = Math.min(99, p.skills[0] + 2)
  p.questions = 7
  delete p.interviewOrder
  p.firm = 0
  p.protected = s.turn + 2
  addFriend(s, id)
  s.team.push(sid(id))
  s.desks = seating(s)
  w.firms[old].delay[p.field] = Math.min(4, w.firms[old].delay[p.field] + 1)
  if (!batch) w.roster[0].skills[1] = clamp100(w.roster[0].skills[1] + 1)
}
// Keep the original network and append only new people and their reciprocal links.
export function expandNetwork(s: Game) {
  const w = s.life,
    before = w.roster.length
  if (before >= 540) return
  const expanded = createLife(s, w.seed, 540).roster
  for (const p of expanded.slice(0, before)) {
    w.roster[p.id].links.push(...p.links.filter((e) => e.id >= before))
  }
  w.roster.push(...expanded.slice(before))
}
export function shortlist(s: Game, d: number, limit: number) {
  const w = s.life
  if (!w.hr || w.hiringMonth === s.turn || limit < 1) return []
  const willing = (p: Person) =>
    int(w.seed, 77383 + 257 * s.turn + p.id, 100) <
    Math.min(95, 55 + s.rep * 0.25 + (s.lease.morale - 65) * 0.55)
  return w.roster
    .filter(
      (p) =>
        p.id >= 13 &&
        !agreedTerm(p) &&
        p.firm &&
        deptFor[p.field] === d &&
        p.protected < s.turn &&
        (!p.decline || p.decline + 2 <= s.turn) &&
        willing(p),
    )
    .sort((a, b) => int(w.seed, a.id + s.turn * 731, 9999) - int(w.seed, b.id + s.turn * 731, 9999))
    .slice(0, limit)
}
export function signable(s: Game, p: Person) {
  return united(s, p.id) || fromHR(s, p)
}
export const historyCount = (s: Game) => s.life.waves.filter((v) => v === 0).length
export const techRisks = (s: Game) => Number(!!s.life.scandal) + Number(s.life.damage)
export const issueCount = (s: Game) => Object.values(s.issues).filter((v) => v !== 2).length + techRisks(s)
// Public decisions depend on the actual product, technology and customers.
export function gate(s: Game, l: number) {
  const t = s.tech
  const missing = [
    [!s.trained ? '训练基座' : !s.model && '启用基座', !t.eval && '回归评测', s.stats[0] < 45 && '能力 45'],
    [!t.sdk && 'SDK', !t.rag && 'RAG', s.done < 2 && '交付 2 单'],
    [!t.quant && '模型量化', s.gpu < 8 && '8 张卡', !s.online && '上线 API'],
  ][l]
  return missing.filter(Boolean).join('、')
}
export function release(s: Game, id: number, l: number) {
  const w = s.life,
    c = w.firms[id],
    line = lanes[l]
  c.released[l] = s.turn
  const first = w.waves[l] === -1
  if (first) w.waves[l] = id
  if (!id) {
    s.rep = clamp100(s.rep + (first ? 9 : 3))
    s.demand = Math.min(40000, Math.round(s.demand * (first ? 1.3 : 1.1)))
  }
  const msg = firmName(s, id) + (first ? '率先' : '跟进') + line.release + '。' + (first ? line.impact : '')
  addNews(s, msg)
  return msg
}
// Rivals build the capabilities used by their models on the comparison board.
function advanceRivals(s: Game) {
  const w = s.life
  for (const [id, c] of w.firms.entries()) {
    if (!id) continue
    for (let l = 0; l < 3; l++) {
      if (c.delay[l] > 0) {
        c.delay[l]--
        continue
      }
      const burst = int(w.seed, s.turn * 217 + id * 19 + l, 3)
      c.points[l] += c.focus === l ? c.effort + burst + 1 : burst
    }
    const l = c.focus
    if (s.turn >= 9 + int(w.seed, 921 + id * 17 + l, 9) && c.points[l] >= 48 && !c.released[l]) {
      release(s, id, l)
      c.focus = (l + 1 + int(w.seed, 221 + s.turn * 10 + id, 2)) % 3
    } else if (c.released[l] && s.turn % 6 === 0) c.focus = (l + 1) % 3
  }
  if (s.turn < 10 || s.turn < w.lastOffer + 5 || w.offer) return
  const pool = w.roster
    .filter((p) => !p.firm && p.id >= 4 && p.protected < s.turn && p.trust < 92)
    .sort(
      (a, b) =>
        a.trust - b.trust + (Number(w.leaders.includes(b.id)) - Number(w.leaders.includes(a.id))) * 20,
    )
  for (const p of pool) {
    const from = w.firms.findIndex((c, i) => i > 0 && c.focus === p.field && !c.delay[p.field])
    if (from < 1) continue
    const followers = p.links
      .filter((e) => e.student || e.kind === 1)
      .map((e) => w.roster[e.id])
      .filter((q) => q.id >= 4 && !q.firm && q.protected < s.turn && q.trust < 85)
      .slice(0, 2)
      .map((q) => q.id)
    w.offer = { id: p.id, from, followers }
    w.lastOffer = s.turn
    addNews(s, firmName(s, from) + ' 接触了' + p.name + '，下月可以在团队管理里谈留任。')
    break
  }
}
export function retain(s: Game, id: number) {
  const w = s.life
  w.roster[id].protected = s.turn + 5
  const offer = w.offer!
  w.offer = offer.id === id ? null : { ...offer, followers: offer.followers.filter((i) => i !== id) }
}
function departures(s: Game) {
  const w = s.life,
    o = w.offer
  if (!o) return
  const ids = [o.id, ...o.followers].filter((i) => w.roster[i].firm === 0 && w.roster[i].protected < s.turn)
  if (ids.includes(o.id)) {
    for (const id of ids) {
      const p = w.roster[id]
      p.firm = o.from
      p.protected = s.turn + 2
      p.trust = 42
      s.team = s.team.filter((i) => i !== sid(id))
      w.leaders = w.leaders.map((i) => (i === id ? -1 : i))
      befriend(s, p.id, -8)
    }
    s.desks = seating(s)
    addNews(s, ids.map((i) => w.roster[i].name).join('、') + ' 加入了' + firmName(s, o.from) + '。')
  }
  w.offer = null
}
export function advanceWorld(s: Game) {
  const w = s.life,
    [work, meet, run] = w.plan
  const before = w.hp
  const mood = moodAfter(s)
  w.hp = energyAfter(s)
  w.outings += meet
  w.ready = w.outings >= nextNight(s)
  w.roster[0].skills[3] = mood
  advanceRivals(s)
  for (const id of w.meetups) befriend(s, id, 15)
  if (w.meetups.length)
    addNews(s, '和' + w.meetups.map((id) => w.roster[id].name).join('、') + '叙了旧，交情 +15。', true)
  w.meetups = []
  for (const i of s.team) {
    if (pid(i) === 0) continue
    const p = getPerson(s, i),
      f = p.field
    const collaborated = w.labUsed[deptFor[f]] > 0
    p.skills[3] = clamp100(p.skills[3] + 2 + moodBonus(s.lease.morale))
    befriend(s, p.id, p.trust < 40 ? -2 : collaborated ? 5 : 2)
    if (p.skills[3] < 45) p.trust = clamp100(p.trust - 3)
    if (w.leaders[f] === p.id) {
      const { trust, management } = leadership(s, p, w.mode[f])
      p.trust = clamp100(p.trust + trust)
      p.skills[1] = Math.min(99, p.skills[1] + management)
    }
    if (collaborated) p.skills[0] = Math.min(99, p.skills[0] + 1)
    const promise = onboardingStatus(s, p)
    if (promise) {
      const was = p.trust
      p.trust = clamp100(was + promise.change)
      const delta = p.trust - was
      addNews(
        s,
        (promise.kept ? '兑现' : '未兑现') +
          '入职承诺「' +
          promise.task +
          '」，信任 ' +
          (delta > 0 ? '+' : '') +
          delta +
          '。',
        true,
      )
      delete p.onboarding
    }
  }
  if (work) w.roster[0].skills[2] = Math.min(99, w.roster[0].skills[2] + 1)
  // Working alongside a busy team grows the founder after this month's research has settled.
  if (w.assist?.some((slots, d) => slots > 0 && w.labUsed[d] > 0))
    w.roster[0].skills[0] = clamp100(w.roster[0].skills[0] + 1)
  w.assist = zeros()
  w.labUsed = zeros()
  w.plan = zeros()
  const messages = w.news
    .filter((n) => n.turn === s.turn)
    .slice(0, 8)
    .map((n) => n.msg)
  return { before, hp: w.hp, mood, meet, run, work, messages }
}
export function finishOffer(s: Game) {
  if (s.life.offer) departures(s)
}
// A company may have a distinct epilogue (e.g. the frontier lab) in its group photo.
export const storyEnd = (s: Game) =>
  s.ending && s.ending !== 'win' && s.ending !== 'broke' ? s.ending : companyStory(s)
export const companyStory = (s: Game): keyof typeof endings => {
  const w = s.life
  if (s.ending === 'acquired') return 'acquired'
  if (s.ending === 'broke') return s.issues.ascend !== undefined && s.issues.ascend < 2 ? 'stranded' : 'broke'
  if (w.scandal && !s.tech.audit) return 'scandal'
  if (s.ending === 'miss') return 'miss'
  if (s.researchSuccess) return 'frontier'
  if (s.tech.swarm && s.tech.moe && s.tech.mesh && s.trained >= 3) return 'moon'
  if (s.tech.swarm && s.tech.support) return 'future'
  if (historyCount(s) >= 2) return 'standard'
  if (s.tech.loop && s.tech.agent && s.team.length <= 6) return 'co_op'
  if (s.tech.loop && s.tech.feedback) return 'agent'
  if (s.online >= 8 && s.life.waves[2] === 0) return 'platform'
  if (w.flags.open || (w.waves[0] === 0 && s.trained >= 2)) return 'open'
  if (s.trained >= 3 && s.model >= 14) return 'research'
  if (s.round === 0 && s.team.length <= 6) return 'indie'
  if (s.done >= 12 && s.tech.enterprise) return 'enterprise'
  return 'win'
}

export function initiative(s: Game, key: string, pay: (sid: number) => number): Action | undefined {
  const [cmd, num, extra] = key.split('-')
  const id = Number(num),
    arg = Number(extra)
  const w = s.life,
    p = w.roster[id],
    me = player(s)
  const make = (
    title: string,
    cost: number,
    reason: string,
    complete: () => string,
    type: Action['type'] = '团队',
  ): Action => ({ id: key, title, cost, reason, complete, type })
  if (cmd === 'publish' && lanes[id]) {
    const late = w.waves[id] !== -1
    return make(
      lanes[id].release,
      late ? 24000 : 48000,
      me.released[id] ? '已发布' : gate(s, id) ? '需' + gate(s, id) : '',
      () => release(s, 0, id),
      '行业',
    )
  }
  if (cmd === 'reclaim' && [0, 1, 2].includes(id) && w.leaders[deptFor[id]] >= 0) {
    return make('由我兼管', 0, '', () => {
      w.leaders[deptFor[id]] = -1
      w.mode[deptFor[id]] = 1
      return fields[deptFor[id]] + '部由我兼管。'
    })
  }
  if (cmd === 'coach' && p?.firm === 0 && id !== 0 && modes[arg] && s.team.includes(sid(id))) {
    return make('安排带队', 0, w.leaders[p.field] === id && w.mode[p.field] === arg ? '已在任' : '', () => {
      w.leaders[p.field] = id
      w.mode[p.field] = arg
      return p.name + '接手' + fields[p.field] + '部 · ' + modes[arg] + '。'
    })
  }
  if (cmd === 'retain' && w.offer && [w.offer.id, ...w.offer.followers].includes(id)) {
    return make('留住' + p.name, Math.round(pay(sid(id)) * 1.5), '', () => {
      p.trust = clamp100(p.trust + 16)
      befriend(s, id, 8)
      retain(s, id)
      return p.name + '决定留下，五个月内不再收到挖角。'
    })
  }
  if (cmd === 'hr') {
    return make('聘请 HR 顾问', 42000, w.hr ? '已聘请' : '', () => {
      w.hr = true
      return 'HR 顾问将自动初筛每位候选人，并负责日后的面试安排。'
    })
  }
  if (cmd === 'visit' && [0, 1, 2].includes(id)) {
    const trip = visits(s)[id]
    const reason = w.trips.includes(s.turn)
      ? '本月已外出'
      : trip.reason || (w.trips[id] + 4 > s.turn ? '再等 ' + (w.trips[id] + 4 - s.turn) + ' 个月' : '')
    return make(
      trip.action,
      trip.fee,
      reason,
      () => {
        w.trips[id] = s.turn
        w.roster[0].skills[2] = clamp100(w.roster[0].skills[2] + 2)
        if (id === 0) w.pitch = true
        if (id === 1) {
          s.rep = clamp100(s.rep + 3)
          s.demand = Math.round(s.demand * 1.15)
        }
        for (const person of trip.contacts) addFriend(s, person.id)
        if (id === 2) s.insight++
        const msg = trip.name + ' · ' + trip.gain
        addNews(s, msg, id !== 1)
        return msg
      },
      '行业',
    )
  }
  if (!p?.firm) return
  const eligible = signable(s, p),
    resume = market(p) && !united(s, id)
  if (cmd === 'intro') {
    const path = pathTo(s, id, arg)
    if (path.length !== 2) return
    return make('请' + w.roster[path[0]].name + '引荐', 0, w.lastIntro === s.turn ? '本月已请托' : '', () => {
      w.lastIntro = s.turn
      addFriend(s, id)
      p.via = path[0]
      w.roster[0].skills[2] = clamp100(w.roster[0].skills[2] + 1)
      return w.roster[path[0]].name + '拉了个三人群。' + p.name + '已加入通讯录。'
    })
  }
  if ((cmd === 'ask' && eligible) || (cmd === 'screen' && resume)) {
    const term = terms.find((t) => t.id === arg)
    if (!Number.isInteger(arg) || (!term && !interviewTopics[arg])) return
    if (questionsAsked(p) >= interviewLimit || asked(p, arg) || (term && agreedTerm(p))) return
    return make('面试' + p.name, 0, '', () => {
      const before = offerChance(s, p)
      befriend(s, id, arg === 3 ? 4 : 1)
      const examiner = interviewer(s, p)
      p.insight = Math.max(p.insight ?? 0, examiner.skill)
      p.interviewOrder = [...dialogue(p), arg]
      p.questions |= 1 << arg
      if (questionsAsked(p) === interviewLimit) {
        const key = examiner.name === 'HR' ? 'hrInterviews' : 'founderInterviews'
        w[key] = Math.min(15, (w[key] ?? 0) + 1)
      }
      const after = offerChance(s, p)
      return (
        p.name +
        ' · ' +
        (term?.name ?? interviewTopics[arg].title) +
        '　邀约 ' +
        before +
        '% → ' +
        after +
        '%'
      )
    })
  }
  if (cmd === 'sign' && eligible && [0, 2].includes(arg))
    return offerAction(s, p, pay(sid(id)), key, arg === 2)
}
export function visits(s: Game) {
  const w = s.life,
    me = w.roster[0]
  const people = w.roster.filter((p) => p.id > 3 && !united(s, p.id) && p.school === me.school).slice(0, 2)
  return [
    {
      name: '投资人会客厅',
      action: '约投资人',
      icon: 43,
      fee: 0,
      quote: '只想聊十分钟。带上你们过去六个月的留存表。',
      gain: '每月可约一位',
      contacts: [],
      reason:
        s.round >= 4
          ? '已完成四轮融资'
          : w.pitch
            ? '已获引荐'
            : !s.launched && !s.done && !s.trained
              ? '先交付、上线或完成训练'
              : '',
    },
    {
      name: s.region ? '湾区开发者周' : '云栖喵大会',
      action: '参展演示',
      icon: 42,
      fee: 36000,
      quote: '演示机昨天没出错。今天台下坐了三百个人。',
      gain: '声望 +3　需求 +15%',
      contacts: [],
      reason: s.launched || s.done >= 2 ? '' : '需交付 2 单或上线 API',
    },
    {
      name: me.school + ' · 返校日',
      action: '回校分享',
      icon: 40,
      fee: 12000,
      quote: '老师说讲讲创业就行。最后一排坐着当年的答辩委员会。',
      gain: (people.length ? '结识 ' + people.map((p) => p.name).join('、') + '　' : '') + '研究积累 +1',
      contacts: people,
      reason: s.trained || s.tech.eval ? '' : '需完成评测或训练',
    },
  ]
}
export function schedule(s: Game, i: number, change: number, person?: number) {
  if (
    s.review ||
    s.ending ||
    s.event >= 0 ||
    s.life.ready ||
    ![1, -1].includes(change) ||
    ![0, 1, 2].includes(i)
  )
    return false
  const w = s.life,
    n = w.plan[i] + change
  if (n < 0 || n > [3, 3, 2][i] || s.ap < change) return false
  if (i === 0) {
    if (change > 0) {
      const id =
        person ??
        w.friends
          .filter((id) => id !== 0 && !w.meetups.includes(id) && w.roster[id].bond < 100)
          .sort((a, b) => w.roster[a].bond - w.roster[b].bond)[0]
      if (!id || !united(s, id) || w.meetups.includes(id) || w.roster[id].bond >= 100) return false
      w.meetups.push(id)
    } else {
      const pos = person === undefined ? w.meetups.length - 1 : w.meetups.indexOf(person)
      if (pos < 0) return false
      w.meetups.splice(pos, 1)
    }
  }
  s.ap -= change
  w.plan[i] = n
  return true
}
