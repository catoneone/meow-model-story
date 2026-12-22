import * as T from './training.ts'
import { nextNight } from './world.ts'
import type { Familiarity } from './literacy.ts'
import { runway, type Game } from './game.ts'

// These flags live in each company save. A cancelled project, a change of model
// or a bigger bank balance never takes a tool away again.
const requirements = {
  calendar: '启动第一次训练',
  rent: '启动第一次训练',
  settle: '启动第一次训练',
  rd: '启动第一次训练',
  finance: '完成首次月结',
  hire: '完成首次月结',
  network: '完成首次月结',
  rank: '把模型存入模型库',
  orders: '启用一个模型',
  api: '向首位客户演示模型',
}
export type Feature = keyof typeof requirements
export type Tutorial = {
  open: Feature[]
  seen: string[]
  quiet?: boolean
  debut?: boolean // older saves
  launch?: 'test' | 'score' | 'order' | 'team' | 'price' | 'cards' | 'deploy' | 'finish' | 'huddle'
  literacy?: Familiarity
}
export const allFeatures = Object.keys(requirements) as Feature[]
export function freshTutorial(legacy = false): Tutorial {
  return { open: legacy ? [...allFeatures] : [], seen: [] }
}
// Keep a half person-month and at least one card free while the first model runs.
export const firstCrew = (s: Game) => Math.min(1, Math.max(0.5, T.crewLimit(s) - 0.5))
export const firstCards = (size: number, n: number) => Math.max(1, Math.min(n - 1, size === 1 ? 2 : 3))
const openingLab = (s: Game) =>
  s.coaching && s.turn === 1 && s.project && !s.project.finished && !s.archive.length && !s.ending
export const needsStudy = (s: Game) => openingLab(s) && !s.tech.data && !s.studies?.length
// Start the preview with two GPU-days and no researcher. Only the player's
// final allocation is reserved. Staffing is stored in half-person units.
export const cardDay = 24
export const firstDraft = { staff: 0, hours: 2 * cardDay }
// Lin spends half a month running one card alongside the first training run.
export const firstStudy = { staff: 1, hours: 15 * cardDay }
export const resplit = (s: Game) =>
  needsStudy(s) &&
  (T.free(s) < firstStudy.hours || T.crewLimit(s) - (s.project?.people ?? 0) < firstStudy.staff / 2)

// Read actual bookings so reloading can resume at the next unfinished action.
export function calendarStep(s: Game) {
  if (!openingLab(s)) return
  if (needsStudy(s)) return resplit(s) ? 'allocate' : 'research'
  const w = s.life
  const [coffee, date, exercise] = w.plan
  const needSupport = s.studies?.some((j) => j.key === 'data' && j.staff && !j.paused) && !w.assist?.[1]
  if (!s.ap) {
    if (!coffee || w.outings + date < nextNight(s) || !exercise || needSupport) {
      if (coffee > 1) return 'minus-0'
      if (w.outings + date > nextNight(s)) return 'minus-1'
      if (exercise > 1) return 'minus-2'
    }
    return
  }
  if (needSupport) return 'support'
  if (!coffee && w.friends.some((id) => id && w.roster[id].bond < 100)) return 'coffee'
  if (w.outings + date < nextNight(s)) return date ? 'finish-date' : 'date'
  if (!exercise) return 'exercise'
}
export function progress(s: Game) {
  const t = (s.tutorial ??= freshTutorial(true))
  if (s.coaching && s.turn === 1 && s.project) {
    const mark = (key: string) => {
      if (!t.seen.includes(key)) t.seen.push(key)
    }
    const [coffee, date, exercise] = s.life.plan
    if (coffee) mark('coffee-0')
    if (s.life.outings + date >= nextNight(s)) mark('story-0')
    if (exercise) mark('health-0')
    if (s.studies?.some((j) => j.key === 'data')) mark('research-0')
    if (s.life.assist?.[1]) {
      mark('support-0')
      mark('support-1')
    }
    if (!calendarStep(s)) mark('calendar-0')
  }
  // Resume first-release saves from before the post-training walkthrough existed.
  if (
    !t.launch &&
    !t.quiet &&
    !s.coaching &&
    s.model &&
    s.archive.length === 1 &&
    !s.done &&
    !s.online &&
    (t.debut || (s.turn <= 3 && t.seen.includes('debut-0'))) &&
    !t.seen.includes('launch-done')
  ) {
    const result = s.exams?.find((r) => r.model === s.currentId)
    t.launch = s.demo || result?.published ? 'order' : result ? 'score' : 'test'
    delete t.debut
  }
  if (t.open.length === allFeatures.length) return
  const grant = (...keys: Feature[]) => {
    for (const k of keys) if (!t.open.includes(k)) t.open.push(k)
  }
  if (!s.gpu) grant('rent')
  const firstMonth = s.turn > 1
  if (s.project || s.archive.length || firstMonth) grant('calendar', 'rent', 'settle')
  if (openingLab(s) || s.ap < s.capacity || firstMonth || s.archive.length) grant('rd')
  if (firstMonth || s.archive.length) grant('hire', 'network', 'finance')
  if (!t.open.includes('finance') && runway(s) < 3) grant('finance')
  if (s.archive.length) grant('rank')
  if (s.model || s.orders.length) grant('orders')
  if (s.demo || s.done || s.online) grant('api')
}
const routes: Record<string, Feature> = {
  calendar: 'calendar',
  stafftime: 'calendar',
  timeinfo: 'calendar',
  visits: 'calendar',
  coffee: 'calendar',
  plus: 'calendar',
  minus: 'calendar',
  assist: 'calendar',
  book: 'calendar',
  rent: 'rent',
  settle: 'settle',
  commit: 'settle',
  rd: 'rd',
  tree: 'rd',
  whiteboard: 'rd',
  branch: 'rd',
  node: 'rd',
  experiment: 'rd',
  data: 'rd',
  infra: 'rd',
  harness: 'rd',
  track: 'rd',
  fix: 'rd',
  finance: 'finance',
  investors: 'finance',
  vc: 'finance',
  hire: 'hire',
  lease: 'hire',
  seats: 'hire',
  candidates: 'hire',
  members: 'hire',
  departments: 'hire',
  recruit: 'hire',
  circle: 'network',
  race: 'network',
  atfirm: 'network',
  rank: 'rank',
  orders: 'orders',
  api: 'api',
  plan: 'api',
}
export function need(s: Game, go: string) {
  if (!s.tutorial) return ''
  if (!s.gpu && ['train', 'screen', 'library', 'settle', 'commit'].includes(go)) return '签下第一批显卡'
  if (['settle', 'commit'].includes(go) && calendarStep(s)) return '完成首月日程教学'
  const f = routes[go.split('-')[0]]
  return f && !s.tutorial.open.includes(f) ? requirements[f] : ''
}
export function tintLocks(s: Game, scope: HTMLElement) {
  for (const el of scope.querySelectorAll<HTMLButtonElement>('button[data-go]')) {
    const hint = need(s, el.dataset.go!)
    if (hint) {
      if (!el.dataset.locked) el.dataset.oldTitle = el.title
      el.dataset.locked = hint
      el.setAttribute('aria-disabled', 'true')
      el.title = hint + '后开放'
    } else if (el.dataset.locked) {
      el.title = el.dataset.oldTitle || ''
      el.removeAttribute('aria-disabled')
      delete el.dataset.locked
      delete el.dataset.oldTitle
    }
  }
}
