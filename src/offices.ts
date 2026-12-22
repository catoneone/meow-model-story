import type { Game, Action } from './game.ts'
import { regions } from './content.ts'

export const spaces = [
  {
    names: ['杭州 · 创业小屋', '湾区 · 车库阁楼'],
    seats: 8,
    rate: 1,
    comfort: 70,
    scene: 'loft',
    feature: '四张桌子拼一拼，橘子占一张。',
  },
  {
    names: ['西湖 · 研发中心', '海湾 · 研发中心'],
    seats: 20,
    rate: 3,
    comfort: 82,
    scene: 'lab',
    feature: '独立机房，午睡终于不用听风扇了。',
  },
  {
    names: ['钱江 · 云端总部', '旧金山 · 云端总部'],
    seats: 48,
    rate: 9,
    comfort: 94,
    scene: 'hq',
    feature: '茶水间能看日落，会议室真的能订到。',
  },
]
export type Lease = { site: number; morale: number; wings?: number }
export const startingLease = (size: number): Lease => ({
  site: size <= 8 ? 0 : size <= 20 ? 1 : 2,
  morale: 70,
})
export const siteName = (s: Game, site = s.lease.site) => spaces[site].names[s.region]
export const art = (s: Game, site = s.lease.site) => (s.region ? 'sf-' : 'hz-') + spaces[site].scene
export const rent = (s: Game, site = s.lease.site) =>
  regions[s.region].office * (spaces[site].rate + (site === 2 ? (s.lease.wings ?? 0) * 9 : 0))
export const capacity = (s: Game, site = s.lease.site) =>
  spaces[site].seats + (site === 2 ? (s.lease.wings ?? 0) * 48 : 0)
export const roomFor = (s: Game, n = 1) => s.team.length + n <= capacity(s)
export const moodBonus = (morale: number) => (morale >= 90 ? 2 : morale >= 80 ? 1 : morale < 60 ? -1 : 0)
export const moodTarget = (s: Game, site = s.lease.site) => {
  const space = spaces[site]
  const load = s.team.length / capacity(s, site)
  return space.comfort - (load >= 1 ? 18 : load > 0.75 ? 8 : 0)
}
export function nextMorale(s: Game, site = s.lease.site) {
  const now = s.lease.morale
  return now + Math.max(-6, Math.min(6, moodTarget(s, site) - now))
}
export function offers(s: Game): Action[] {
  return spaces.map((space, site) => ({
    id: 'move' + site,
    title: '搬迁 · ' + siteName(s, site),
    type: '公司',
    cost: rent(s, site) / 2,
    reason: site === s.lease.site ? '当前办公室' : s.team.length > space.seats ? '工位不足' : '',
    complete() {
      s.lease.wings = 0
      s.lease.site = site
      s.desks = seating(s, true)
      s.floor = 0
      return '已搬入' + siteName(s) + '，共 ' + space.seats + ' 个工位。'
    },
  }))
}

// Desk entries are team IDs (not indices into the social graph). The first four
// desks match the founders' artwork. Never compact an occupied room on a departure.
export function seating(s: Game, moving = false) {
  const desks = Array<number>(capacity(s)).fill(-1)
  const waiting = new Set(s.team)
  for (let i = 0; i < 4; i++) if (waiting.delete(i)) desks[i] = i
  if (!moving) {
    for (let i = 4; i < desks.length; i++) {
      const member = s.desks?.[i]
      if (member >= 4 && waiting.delete(member)) desks[i] = member
    }
  }
  let first = 4
  for (const member of waiting) {
    first = desks.indexOf(-1, first)
    if (first < 0) break
    desks[first] = member
  }
  return desks
}

const rooms = [
  [4, 4],
  [6, 7, 7],
  [8, 8, 8, 8, 8, 8],
]
export function floors(s: Game) {
  const desks = seating(s)
  let start = 0
  const sizes = s.lease.site === 2 ? Array<number>(capacity(s) / 8).fill(8) : rooms[s.lease.site]
  return sizes.map((size, index) => {
    const members = desks.slice(start, start + size)
    const area = {
      index,
      start,
      size,
      members,
      count: members.filter((id) => id >= 0).length,
      name: index === 0 ? '主厅' : s.lease.site === 0 ? '里间' : String.fromCharCode(64 + index) + ' 区',
    }
    start += size
    return area
  })
}
export type Floor = ReturnType<typeof floors>[number]

export function currentFloor(s: Game) {
  const list = floors(s)
  return list[s.floor ?? 0] ?? list[0]
}
export function followDesk(s: Game, desk: number) {
  const area = floors(s).find((f) => desk >= f.start && desk < f.start + f.size)
  if (area) s.floor = area.index
}
export function seatArrivals(s: Game, arrivals: number[], preferred: number) {
  const desk = s.desks.indexOf(arrivals[0])
  if (desk < 4) return
  if (
    preferred >= 4 &&
    preferred < s.desks.length &&
    (s.desks[preferred] === -1 || arrivals.includes(s.desks[preferred]))
  ) {
    ;[s.desks[preferred], s.desks[desk]] = [s.desks[desk], s.desks[preferred]]
  }
  followDesk(s, s.desks.indexOf(arrivals[0]))
}
