import * as O from './offices.ts'
import * as W from './world.ts'
import * as G from './game.ts'
import * as T from './training.ts'
import { face } from './sprites.ts'
import { staffLayers } from './seating.ts'

const x = (n: number) => (n / 1881) * 100 + '%'
const y = (n: number) => (n / 836) * 100 + '%'
// Seat and foreground monitor coordinates in the original illustration.
// The fifth and sixth entries describe the near corner of a monitor's case.
type Place = [center: number, table: number, height: number, left?: boolean, edge?: number, top?: number]
const layouts: Record<string, Place[]> = {
  'hz-lab': [
    [263, 565, 212],
    [1648, 569, 207, true],
  ],
  'sf-lab': [
    [787, 581, 165, false, 799, 500],
    [1074, 581, 165, false, 1094, 500],
  ],
  'hz-hq': [
    [484, 403, 126],
    [750, 304, 108, true],
    [1195, 304, 110],
    [1324, 407, 130],
  ],
  'sf-hq': [
    [500, 381, 130],
    [1186, 363, 121],
    [1420, 398, 126],
    [1693, 461, 145, true],
  ],
  loft: [
    [364, 575, 289, true, 300, 465],
    [788, 575, 289, true, 736, 468],
    [1225, 575, 289, true, 1173, 468],
    [1660, 575, 289, true, 1614, 468],
  ],
  lab: [
    [347, 648, 224, true, 344, 541],
    [779, 648, 224, true, 767, 541],
    [1198, 648, 224, true, 1184, 541],
    [1632, 648, 224, true, 1622, 541],
    [626, 422, 171, true, 597, 343],
    [986, 422, 171, true, 964, 343],
    [1377, 422, 171, true, 1355, 343],
  ],
  hq: [
    [382, 644, 222, true, 292, 560],
    [812, 644, 222, true, 729, 560],
    [1218, 644, 222, true, 1151, 560],
    [1641, 644, 222, true, 1571, 560],
    [438, 405, 166, true, 367, 335],
    [791, 405, 166, true, 727, 335],
    [1168, 405, 166, true, 1104, 335],
    [1551, 405, 166, true, 1487, 335],
  ],
}
export function work(s: G.Game, member: number) {
  const p = W.getPerson(s, member)
  const run = s.project
  const pick = (lines: string[]) => lines[(p.id + s.turn) % lines.length]
  if (p.id === 0) return s.ap ? '在排本月日程' : '正在整理月报'
  if (s.life.leaders.includes(p.id))
    return ['在过组里的实验方案', '正在给需求排优先级', '在分配下月卡时'][p.field]
  if (p.field === 0) {
    if (run?.finished) return '在复核新模型的评测结果'
    if (run && T.reserved(s))
      return pick([
        '在盯 ' + T.scaleName(run.size) + ' 的损失曲线',
        '在核对训练进度 ' + T.percent(run) + '%',
        '正在抽检这轮训练数据',
      ])
    if (p.role.includes('评测')) return '在查评测集有没有泄漏'
    return pick(['在清洗重复的网页', '在找论文里的超参数', '在标注一道数学题', '在剔除语料里的广告'])
  }
  if (p.field === 1) {
    const order = s.orders.find((o) => o.accepted)
    if (order) return '在核对' + G.client(s, order.kind) + '的需求'
    if (s.orders.length) return '在给客户算报价'
    return pick(['在约用户访谈', '正在改演示稿第九版', '在画产品原型', '在汇总用户访谈'])
  }
  if (s.life.damage) return '在抢修集群'
  if (s.online && p.role.includes('推理')) return '在测首字延迟'
  if (run && !run.finished && T.reserved(s)) return '在查训练集群的通信开销'
  if (!s.gpu) return '在比对云厂商报价'
  return pick(['在核对 ' + s.gpu + ' 张卡的账单', '在调试并行策略', '在测跨机带宽', '在检查显存占用'])
}
function appearance(p: W.Person) {
  const index = p.face >= 9 ? p.face - 4 : p.face - 3
  return index >= 0 && index < 30 ? index : p.id % 30
}
function workstation(s: G.Game, layout: string, index: number, desk: number, member: number, live: boolean) {
  const [cx, base, h, flip, monitor, top] = layouts[layout][index]
  const hit = `left:${x(cx - h * 0.44)};top:${y(base - h)};width:${x(h * 0.88)};height:${y(h)}`
  if (member < 0)
    return `<button class="spot vacancy" style="${hit}" data-go="recruit-${desk}" data-desk="${desk}" aria-label="空工位 · 招人"><i aria-hidden="true">＋</i></button>`
  const p = W.getPerson(s, member)
  const a = appearance(p),
    sheet = Math.floor(a / 5)
  const mask =
    monitor && top
      ? `clip-path:polygon(0 0,100% 0,100% ${y(top)},${x(monitor)} ${y(top)},${x(monitor)} 100%,0 100%)`
      : ''
  const front =
    flip && monitor && top
      ? `clip-path:polygon(0 0,100% 0,100% 100%,${x(monitor)} 100%,${x(monitor)} ${y(top)},0 ${y(top)})`
      : mask
  const box = `left:${x(cx - h / 2)};top:${y(base - h)};width:${x(h)};height:${y(h)};${flip ? 'transform:scaleX(-1)' : ''}`
  const pose = `<div aria-hidden="true" class="staff-mask" style="${front}"><div class="staff-pose" style="${box}"><div class="staff-cel staff-sprites-${sheet} row-${a % 5}" data-sheet="${sheet}" data-pid="${p.id}" data-action="work" data-frame="0"></div></div></div>`
  return `${staffLayers(layout, index, pose)}
 <button class="spot person staff" style="${hit}" data-desk="${desk}" data-go="${live ? 'staff' : 'person'}-${p.id}" data-link="person-${p.id}" data-task="${work(s, member)}" data-name="${p.name}" aria-label="${p.name}"></button>`
}
export function workstations(s: G.Game, floor: O.Floor, live: boolean) {
  const layout = floor.index ? O.spaces[s.lease.site].scene : O.art(s)
  return (layouts[layout] || [])
    .map((_, i) => {
      const offset = i + (floor.index ? 0 : 4)
      return workstation(s, layout, i, floor.start + offset, floor.members[offset], live)
    })
    .join('')
}
import { outside } from './weather.ts'
export function annex(s: G.Game, floor: O.Floor, live: boolean) {
  const art = O.art(s).replace(/^hz-/, '')
  const night = art === 'loft' ? '<div class="wing-hz-night"></div>' : ''
  return `<div class="office-art annex wing-${art}${live ? ' living' : ''}">${night}${live ? outside('wing-' + O.art(s), s.turn) : ''}${workstations(s, floor, live)}</div>`
}
export function zoneNav(s: G.Game, floor: O.Floor) {
  const zones = O.floors(s)
  const arrow = (dir: number) => {
    const other = zones[(floor.index + dir + zones.length) % zones.length]
    return `<button class="zone-step" aria-label="前往${other.name}，${other.count} 人" title="${other.name}　${other.count}/${other.size}" data-go="zone-${other.index}"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="${dir < 0 ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`
  }
  if (zones.length === 2) {
    const other = zones[1 - floor.index]
    return `<nav class="zone-nav pair" aria-label="切换工区"><button class="zone-map" data-go="seats" title="工位图" aria-label="工位图 · ${floor.name} ${floor.count}/${floor.size}"><i aria-hidden="true"></i>${floor.name}</button><button class="zone-next" data-go="zone-${other.index}" aria-label="前往${other.name}，${other.count} 人">${other.name}<small>${other.count}/${other.size}</small><span aria-hidden="true">›</span></button></nav>`
  }
  return `<nav class="zone-nav" aria-label="切换工区">${arrow(-1)}<button class="zone-map" data-go="seats" title="工位图" aria-label="工位图 · ${floor.name} ${floor.count}/${floor.size}"><i aria-hidden="true"></i>${floor.name}<small>${floor.count}/${floor.size}</small></button>${arrow(1)}</nav>`
}
export function plan(s: G.Game) {
  const capacity = O.capacity(s),
    current = O.currentFloor(s).index
  return `<div class="seat-plan"><div class="strip"><b>${O.siteName(s)}</b><strong class="mint">${s.team.length} / ${capacity}</strong></div>
 ${O.floors(s)
   .map(
     (f) =>
       `<section class="desk-zone${f.index === current ? ' here' : ''}"><button class="strip" data-go="zone-${f.index}"><b>${f.name}</b><span>${f.count} / ${f.size}　›</span></button><div class="desk-list">${f.members
         .map((id, j) => {
           const n = f.start + j
           if (id < 0)
             return `<button class="free" data-go="recruit-${n}" aria-label="${f.name}空位 ${n + 1} · 招人"><i>＋</i>招人</button>`
           const p = W.getPerson(s, id)
           return `<button data-go="finddesk-${n}">${face(p.face)}<span>${p.name}</span></button>`
         })
         .join('')}</div></section>`,
   )
   .join('')}
 <div class="strip"><button class="basic" data-go="lease">办公室租赁</button><button class="primary" data-go="members">团队成员</button></div></div>`
}

// The animation clock advances only while this room is visible. A visit reads
// the same pose that was last painted, so clicking cannot roll a new activity.
type Routine = {
  elapsed: number
  due: number
  cycle: number
  look: number
  caughtUntil: number
  quietUntil: number
}
const routines = new Map<number, Routine>()
export function resetStaff() {
  routines.clear()
}
const surprised = [
  '这把打完就提 PR！',
  '我在做多指操作评测。',
  '薯片不是我拆的。',
  '刚在看猫的直播。',
  '再抽一次就出金了！',
  '这关得用强化学习。',
]
function show(el: HTMLElement, frame: number) {
  if (el.dataset.frame === String(frame)) return
  el.dataset.frame = String(frame)
  el.dataset.action = frame === 4 ? 'caught' : frame >= 2 ? 'break' : 'work'
}
export function tickStaff(room: Element, dt: number, leadBusy = false) {
  const people = Array.from(room.querySelectorAll<HTMLElement>('.staff-cel'))
  let resting = false
  people.forEach((el, i) => {
    const id = Number(el.dataset.pid)
    let r = routines.get(id)
    if (!r) {
      r = {
        elapsed: 0,
        due: 6100 + i * 10900 + Math.random() * 2250,
        cycle: 8900 + ((id * 179) % 3500),
        look: (id * 1397) % 5500,
        caughtUntil: 0,
        quietUntil: 0,
      }
      routines.set(id, r)
    }
    // A hire can take an earlier seat than an existing worker. Check the
    // actual neighbours again before the prop appears, including after a move.
    if (r.elapsed < r.due && r.elapsed + dt >= r.due) {
      const nearby = people.some((other) => {
        const otherTrack = routines.get(Number(other.dataset.pid))
        return otherTrack && otherTrack.quietUntil > otherTrack.elapsed
      })
      if (leadBusy || nearby) r.due += 3600 + Math.random() * 3000
      else r.quietUntil = r.elapsed + 9600
    }
    r.elapsed += dt
    const t = r.elapsed - r.due
    if (t >= 0 || r.elapsed < r.caughtUntil) resting = true
    if (r.elapsed < r.caughtUntil) show(el, 4)
    else if (t < 0) show(el, t > -600 || (r.elapsed + r.look) % r.cycle < 1980 ? 1 : 0)
    else if (t < 690) show(el, 2)
    else if (t < 4190) show(el, 3)
    else if (t < 4930) show(el, 2)
    else if (t < 5600) show(el, 1)
    else {
      show(el, 0)
      r.due = r.elapsed + 43500 + Math.random() * 19300
    }
  })
  return resting
}
export function inspectEmployee(room: HTMLElement, button: HTMLButtonElement) {
  const pid = Number(button.dataset.go!.slice(6))
  const el = room.querySelector<HTMLElement>('.staff-cel[data-pid="' + pid + '"]')!
  const r = routines.get(pid)
  const name = button.dataset.name
  if (r && el.dataset.action === 'break') {
    show(el, 4)
    r.caughtUntil = r.elapsed + 2280
    r.due = r.elapsed + 46500 + Math.random() * 15500
    return name + '「' + surprised[Number(el.dataset.sheet)] + '」'
  }
  if (el.dataset.action === 'caught') return name + '「我这就切回来！」'
  return name + (button.dataset.task ?? '')
}
