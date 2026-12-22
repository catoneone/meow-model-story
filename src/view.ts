import { needsBreak } from './fates.ts'
import { work, workstations, annex, zoneNav } from './workroom.ts'
import { capacity, currentFloor } from './offices.ts'
import { livingRoom, branch } from './loft.ts'
import { cast, spotFor } from './actors.ts'
import {
  ChevronRight,
  Settings,
  Pencil,
  Dices,
  Images,
  Maximize,
  Volume2,
  VolumeX,
  X,
  BookOpen,
  ScrollText,
  CalendarDays,
  Check,
  CircleAlert,
  ArrowRight,
  Coins,
  Save,
  Activity,
  BadgeCheck,
  Server,
  Cloud,
  Undo2,
  RotateCcw,
  Sparkles,
  Menu,
  Building2,
  ChevronsRight,
  TrendingUp,
  CircleHelp,
  LockKeyhole,
  Info,
  BriefcaseBusiness,
  Clock3,
  ChartNoAxesColumn,
  Cpu,
  Wallet,
  CheckCheck,
  MessageSquare,
  type IconNode,
} from 'lucide'
import { metrics } from './content.ts'
import { hasRoadmap, roadmap } from './roadmap.ts'
import { objective } from './objectives.ts'
import { dateOf } from './history.ts'
import * as G from './game.ts'
import * as W from './world.ts'
import { glyph } from './sprites.ts'
import * as T from './training.ts'
import type { Game, Feed } from './game.ts'
const paths = {
  right: ChevronRight,
  settings: Settings,
  pencil: Pencil,
  dice: Dices,
  album: Images,
  max: Maximize,
  on: Volume2,
  off: VolumeX,
  close: X,
  help: BookOpen,
  log: ScrollText,
  date: CalendarDays,
  check: Check,
  alert: CircleAlert,
  arrow: ArrowRight,
  money: Coins,
  save: Save,
  activity: Activity,
  award: BadgeCheck,
  server: Server,
  cloud: Cloud,
  undo: Undo2,
  reset: RotateCcw,
  spark: Sparkles,
  menu: Menu,
  building: Building2,
  next: ChevronsRight,
  trend: TrendingUp,
  question: CircleHelp,
  lock: LockKeyhole,
  info: Info,
  deal: BriefcaseBusiness,
  clock: Clock3,
  bars: ChartNoAxesColumn,
  cpu: Cpu,
  wallet: Wallet,
  checks: CheckCheck,
  chat: MessageSquare,
}
export type Icon = keyof typeof paths
export const icon = (name: Icon, size = 20) =>
  `<svg aria-hidden="true" class="line-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${(
    paths[name] as IconNode
  )
    .map(
      ([tag, attrs]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        ' />',
    )
    .join('')}</svg>`
export const esc = (t: string) =>
  t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const sprites = {
  coin: [193, 214, 304],
  gpu: [541, 204, 306],
  team: [896, 201, 351],
  rep: [1252, 206, 302],
  rd: [198, 552, 312],
  rent: [534, 546, 294],
  orders: [886, 546, 314],
  api: [1252, 548, 314],
  hire: [193, 891, 315],
  model: [534, 884, 351],
  goal: [877, 890, 320],
  chest: [1245, 890, 320],
}
export type Sprite = keyof typeof sprites
export function sprite(key: Sprite) {
  const [x, y, b] = sprites[key]
  return `<i class="sprite s-${key}" aria-hidden="true" style="background-size:${144800 / b}% ${108600 / b}%;background-position:${((x - b / 2) * 100) / (1448 - b)}% ${((y - b / 2) * 100) / (1086 - b)}%"></i>`
}
export const bolt = `<svg class="bolt" aria-hidden="true" viewBox="0 0 14 18" shape-rendering="crispEdges"><path fill="#ea863a" d="M6 1h7v3h-2v3h3v3h-2v2h-2v2H8v2H6v2H3v-4H4v-3H0V8h2V6h2V4h2z"/><path fill="#ffcf56" d="M6 0h6v2h-2v3H8v2h5v1h-2v2H9v2H7v2H5v2H3v-3h1v-3H0V8h2V6h2V3h2z"/><path fill="#fff6b0" d="M6 0h6v1H7v2H6v2H5V3h1zM1 8h5v1H1z"/></svg>`
const calendar = `<svg class="calendar" viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true"><path fill="#0b1025" d="M1 3h18v16H1z"/><path fill="#aaadd7" d="M2 4h16v14H2z"/><path fill="#fff5e4" d="M2 6h15v10H2z"/><path fill="#e24e6c" d="M2 3h16v5H2z"/><path fill="#ff8482" d="M2 3h15v4H2z"/><path fill="#364269" d="M5 2h2v3H5zm8 0h2v3h-2zM4 9h2v2H4zm4 0h2v2H8zm4 0h2v2h-2zm-8 4h2v2H4zm4 0h2v2H8z"/><path fill="#f47786" d="M12 13h2v2h-2z"/><path fill="#d4dfff" d="M5 1h2v3H5zm8 0h2v3h-2z"/></svg>`
export const control = (name: Icon, go: string, title: string) =>
  `<button class="control" data-go="${go}" aria-label="${title}" title="${title}">${icon(name)}</button>`
export function energy(s: Game) {
  return `<span class="energy" aria-label="日程剩余 ${s.ap} 格，共 ${s.capacity} 格">${bolt}<b>${s.ap}<span>/${s.capacity}</span></b></span>`
}
function resources(s: Game) {
  const item = (kind: Sprite, go: string, label: string, value: string) =>
    `<button class="resource ${kind}" data-go="${go}">${sprite(kind)}<span>${label}<strong>${value}</strong></span></button>`
  return `<nav class="resources" aria-label="公司资源">
    ${item('coin', 'finance', '可用资金', Math.abs(s.cash) >= 100_000_000 ? G.compact(s.cash) : G.money(s.cash))}
    ${item('gpu', 'rent', '可用 / 在租', `${T.idle(s)}/${s.gpu} <small>${T.chipName(s)}</small>`)}
    ${item('team', 'hire', '团队工位', `${s.team.length}<small> / ${capacity(s)}</small>`)}
    ${item('rep', 'goal', '公司声望', `${s.rep}<small> / 100</small>`)}
  </nav>`
}
const racks: Record<string, number[]> = {
  'hz-loft': [89.5, 18, 10.5, 39],
  'sf-loft': [92, 20, 7, 40],
  'hz-lab': [90, 20, 10, 27],
  'sf-lab': [93, 14, 7, 42],
  'hz-hq': [88, 18, 12, 31],
  'sf-hq': [0, 19, 10, 32],
}
function trainingButton(s: Game) {
  const p = s.project
  const label = !p
    ? '新建训练'
    : p.finished
      ? '命名新模型'
      : !T.reserved(s)
        ? '训练暂停'
        : T.scaleName(p.size) + ' · ' + T.percent(p) + '%'
  return `<button class="run-chip${p?.finished ? ' ready' : ''}" data-go="train">${icon(p?.finished ? 'award' : p ? 'activity' : 'cpu', 17)}<b>${label}</b>${icon('right', 14)}${p ? `<i style="width:${T.percent(p)}%"></i>` : ''}</button>`
}
export function office(s: Game, expanded = false, classic = false) {
  const scene = T.scene(s)
  const rack = racks[scene]
  const floor = currentFloor(s)
  const live = !classic
  const pos = (i: number) => {
    if (i !== 4) return spotFor(scene, i === 5 ? 4 : i)
    if (!rack) return ''
    const [x, y, w, h] = rack
    return `style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"`
  }
  const lights = Array.from({ length: 12 }, (_, i) => [
    rack[0] + rack[2] * (0.17 + (i % 3) * 0.36),
    rack[1] + rack[3] * (0.1 + 0.21 * Math.floor(i / 3)),
  ])
  const done = s.done > 0
  const roomSpot = (i: number, action: string, content = '') =>
    `<button data-go="${live ? 'actor-' + i : action}" ${live ? `data-link="${action}"` : ''} class="spot person p${i + 1}" data-desk="${i}" data-task="${W.getPerson(s, i).name}${work(s, i)}" ${pos(i)} aria-label="${W.getPerson(s, i).name}">${content}</button>`
  const hall = `<div class="office-art ${scene}${T.reserved(s) ? ' busy' : ''}${live ? ' living' : ''}">
      ${live ? (scene === 'hz-loft' ? livingRoom(s.turn) : branch(scene, s.turn)) : cast(scene)}
      ${lights.map(([x, y], i) => `<i class="led" style="left:${x}%;top:${y}%;--i:${i}"></i>`).join('')}
      ${[
        [30, 3.4],
        [43, 13],
        [62, 8],
        [76, 6],
        [55, 11],
        [67, 16],
      ]
        .map(([x, y], i) => `<i class="twinkle" style="left:${x}%;top:${y}%;--i:${i}"></i>`)
        .join('')}
      ${roomSpot(0, 'rd')}
      ${roomSpot(1, 'orders', s.orders.length ? `<i class="bubble exclaim${done ? ' quiet' : ''}">${done ? '$' : '!'}</i>` : '')}
      ${roomSpot(2, 'calendar', '<i class="bubble speech"><i></i><i></i><i></i></i>')}
      ${roomSpot(3, 'rent')}
      <button data-go="rent" class="spot rack" ${pos(4)} aria-label="进入算力中心"></button>
      <button data-go="cat" class="spot cat" ${pos(5)} aria-label="摸摸橘猫"><span>Z<span>z</span></span></button>
      ${workstations(s, floor, live)}
    </div>`
  return `<div class="scene${expanded ? ' enlarged' : ''}">
    ${floor.index ? annex(s, floor, live) : hall}
    ${zoneNav(s, floor)}
    ${!expanded ? trainingButton(s) : ''}
    <div class="scene-tools"><button class="company" data-go="name" title="编辑公司名称"><i class="online-dot"></i>${esc(s.name)}${icon('pencil', 14)}</button>
      <button data-go="lease" class="location" title="办公室租赁">${T.officeName(s)}${' ' + icon('right', 13)}</button>
      ${control(expanded ? 'close' : 'max', expanded ? 'back' : 'office', expanded ? '退出大图' : '放大办公室')}
    </div>
    ${W.issueCount(s) && !expanded ? `<button class="trouble" data-go="fix">${icon('alert', 16)} 待攻关 · ${W.issueCount(s)} ${icon('right', 14)}</button>` : ''}
  </div>`
}
function mission(s: Game) {
  if (s.tech.rsi || needsBreak(s))
    return `<button class="mission" data-go="${s.tech.rsi ? 'rsi' : 'goal'}">${sprite('goal')}<b>创业目标</b><i></i><strong>${s.tech.rsi ? '第一封合并请求' : '许晴送来的假条'}</strong>${icon('right', 17)}</button>`
  if (hasRoadmap(s))
    return `<button class="mission" data-go="goal">${sprite('goal')}<b>创业目标</b><i></i><strong>${esc(roadmap(s).next.title)}</strong>${icon('right', 17)}</button>`
  const g = objective(s)
  const step = G.firstStep(s)
  if (step)
    return `<button class="mission" data-go="${g.page}">${sprite('goal')}<b>创业目标</b><i></i><strong>${step}</strong>${icon('right', 17)}</button>`
  return `<button class="mission" data-go="goal">${sprite('goal')}<b>创业目标</b><i></i><strong>${g.title}</strong>
    <span class="goal-fraction">${g.progress ? g.progress.join(' / ') : dateOf(s.turn)}</span>
    ${g.reward ? `<span class="prize">${sprite('chest')}+${G.money(g.reward)}</span>` : ''}${icon('right', 17)}
  </button>`
}
export const stats = (s: Game) =>
  !s.model
    ? `<div class="stat-list empty-rack"><b>${G.firstStep(s)}</b><span>${s.project ? T.scaleName(s.project.size) + '　' + T.percent(s.project) + '%' : T.corpus(s) + 'B 语料　·　' + s.gpu + ' 张 ' + T.chipName(s)}</span></div>`
    : `<div class="stat-list">${s.stats.map((n, i) => `<div class="stat m${i}"><span>${metrics[i]}</span><div class="gauge" role="meter" aria-label="${metrics[i]}" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="100"><i style="width:${n}%"></i></div><b>${n}<em> / 100</em></b></div>`).join('')}</div>`
const tags: Record<Feed['type'], string> = {
  公司: 'violet',
  订单: 'gold',
  算力: 'violet',
  研发: 'mint',
  目标: 'gold',
  财务: 'blue',
  运营: 'blue',
  行业: 'orange',
  团队: 'mint',
}
export const logs = (items: Feed[]) =>
  `<div class="logs">${items.map((l) => `<div class="entry"><time>M${G.pad(l.turn)}</time><span class="tag ${tags[l.type]}">${l.type}</span><p>${esc(l.text)}</p></div>`).join('')}</div>`
const link = (text: string) => `<span class="more">${text} ${icon('right', 15)}</span>`
function dashboard(s: Game) {
  return `<div class="insights">
      <button data-go="${s.archive.length ? 'library' : 'train'}" class="panel model">
        <span class="head">${sprite('model')}<span class="model-name">${esc(G.modelName(s))}</span><span class="tag mint">${G.modelVersion(s)}</span>${link(s.archive.length ? '模型库' : '训练')}</span>
        ${stats(s)}
      </button>
      <button data-go="log" class="panel journal">
        <span class="head">${icon('log', 22)}<span>经营日志</span>${link('全部')}</span>
        ${logs(s.log.slice(0, 4))}
      </button>
    </div>`
}
function operations(s: Game) {
  const { delta, due } = G.forecast(s)
  const count = s.orders.filter((o) => !o.accepted).length
  const nav = (key: Sprite, title: string, badge = '') => `<button class="op op-${key}" data-go="${key}">
    ${sprite(key)}<span class="op-txt"><strong>${title}${badge ? ' <i class="badge">' + badge + '</i>' : ''}</strong></span>${icon('right', 19)}
  </button>`
  return `<aside class="panel operations">
      <button class="date" data-go="history" title="查看行业年表">${calendar}<strong>${dateOf(s.turn)}</strong><span>第 <b>${G.pad(s.turn)}</b> 月</span></button>
      <div class="action-label"><b>本月日程</b>${energy(s)}</div>
      <div class="office-hub">
        <button data-go="calendar">${glyph('rest')}日程</button>
        <button data-go="circle">${glyph('meet')}人脉${s.life.offer ? '<i>!</i>' : ''}</button>
        <button data-go="race">${glyph('star')}同行${W.lanes.some((_, i) => !W.gate(s, i) && !W.player(s).released[i]) ? '<i>!</i>' : ''}</button>
      </div>
      <nav aria-label="经营操作" class="op-list">
        ${nav('rd', '模型研发')}
        ${nav('rent', '算力中心')}
        ${nav('orders', '商务订单', due.length ? '!' : count ? String(count) : '')}
        ${nav('hire', '团队管理')}
        ${nav('api', '产品运营')}
      </nav>
      <button data-go="finance" class="cashflow"><span>${icon('trend', 16)}${delta > 0 ? '预计月底入账' : '预计月底支出'}</span><b class="${delta > 0 ? 'positive' : ''}">${G.signed(delta)}</b></button>
      <button class="advance" data-go="settle">结束本月 <svg width="24" height="20" viewBox="0 0 24 20" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 2h4v2h2v2h2v2h2v4h-2v2H8v2H6v2H2zM13 2h4v2h2v2h2v2h2v4h-2v2h-2v2h-2v2h-4z" fill="currentColor"/></svg></button>
  </aside>`
}
export function main(s: Game, sound: boolean, classic = false) {
  return `<header class="topbar"><div class="shell">
    <div class="brand"><i class="brand-mark"></i><h1>大模型<span>物语</span></h1></div>
    ${resources(s)}
    <div class="tools">${control('help', 'help', '玩法手册')}${control(sound ? 'on' : 'off', 'sound', sound ? '关闭音效' : '开启音效')}${control('settings', 'settings', '游戏设置')}</div>
  </div></header>
  <main class="shell board">
    <div class="panel workplace">${office(s, false, classic)}${mission(s)}</div>
    ${operations(s)}
    ${dashboard(s)}
  </main>`
}
