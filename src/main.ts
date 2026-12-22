import type { Familiarity } from './literacy.ts'
import {
  progress,
  freshTutorial,
  tintLocks,
  need,
  firstCards,
  firstCrew,
  needsStudy,
  resplit,
} from './tutorial.ts'
import { startScene } from './story.ts'
import { apiDraft } from './objectives.ts'
import { pathOptions, hasRoadmap, scaleDraft } from './roadmap.ts'
import { makeCoach } from './coach.ts'
import { assist } from './departments.ts'
import * as Fate from './fates.ts'
import { defaultName, randomName } from './naming.ts'
import { chooseLanguage, english, names, watchLanguage } from './locale/index.ts'
import { title, creation, refreshCreation, welcome, playIntro } from './opening.ts'
import { resetStaff } from './workroom.ts'
import * as O from './offices.ts'
import { interact, startSky, setSky, syncSky } from './loft.ts'
import { clue, wireTree } from './tree.ts'
import * as W from './world.ts'
import * as L from './life-view.ts'
import * as G from './game.ts'
import * as T from './training.ts'
import { previewPlan } from './studio.ts'
import { main } from './view.ts'
import { panel, required, fundingOf, forecastFunding, pickCluster, type Options } from './panels.ts'
import { dateOf } from './history.ts'

const root = document.querySelector<HTMLElement>('#app')!
const dialog = document.querySelector<HTMLDialogElement>('#modal')!
const coach = makeCoach(dialog, save)
const toast = document.querySelector<HTMLElement>('#toast')!
const prefix = 'model-story.v2.'
let writable = true
function load(key: string) {
  try {
    return JSON.parse(localStorage.getItem(prefix + key) || 'null')
  } catch {
    writable = false
    return null
  }
}
function store(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(prefix + key)
    else localStorage.setItem(prefix + key, JSON.stringify(value))
    return true
  } catch {
    writable = false
    return false
  }
}
function restore(key: string): G.Game | null {
  const v = load(key)
  if (
    v?.version !== 2 ||
    !Array.isArray(v.orders) ||
    !Array.isArray(v.stats) ||
    !v.issues ||
    typeof v.name !== 'string'
  )
    return null
  try {
    // In the previous three-choice guide, level 2 also skipped definitions.
    if (v.tutorial?.literacy === 2) v.tutorial.literacy = 1
    G.hydrate(v)
    main(v, false)
    return v
  } catch {
    return null
  }
}
const languageParam = new URLSearchParams(location.search).get('lang')
chooseLanguage((languageParam || load('language') || document.documentElement.dataset.defaultLanguage) === 'en' ? 'en' : 'zh')
watchLanguage()
const prev = restore('auto')
const reload =
  (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type ===
  'reload'
let resume = prev
let setup = !prev || !reload
const previewAlbum = new URLSearchParams(location.search).get('endings') === '1'
if (previewAlbum) setup = true
let preview = false
const collection = load('album')
const collected = Fate.ids.filter((id) => Array.isArray(collection) && collection.includes(id))
let selecting = false
let familiarity: Familiarity = 0
let welcomeStep: 'city' | 'origin' | 'ready' | 'level' = 'city'
let opening: ((go: string) => void) | undefined
let restartConfirmed = false
let s = !setup && prev ? prev : G.init()
let draft: T.Plan = T.planFor(s)
let editing = false
function resetDraft() {
  const p = s.project
  draft = p
    ? {
        size: p.size,
        activated: p.activated,
        route: p.route,
        tokens: p.tokens,
        cards: p.cards,
        people: p.cards ? p.people : undefined,
        source: p.source,
        focus: p.focus,
      }
    : T.planFor(s)
}
let page = previewAlbum ? 'album' : required(s)
let team = 0,
  branch = -1,
  track = 2,
  plan = s.plan,
  cards = s.online || 1
let sound = load('sound') !== false,
  motion = load('motion') ?? !matchMedia('(prefers-reduced-motion:reduce)').matches
let checkpoint = !!restore('save')
let ctx: AudioContext | undefined
let toastTimer = 0
import { startTrial, playTrial, recordTrial, type Trial } from './experiments.ts'
import { mountLab } from './lab-view.ts'
let stopLab: (() => void) | undefined
import { experiment } from './experiment-view.ts'
let trial: Trial | undefined
let practice = false
let atlasPosition: { left: number; top: number } | undefined
let requestedDesk = -1
function play(kind = 'tap') {
  if (!sound) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const notes: Record<string, number[]> = {
      tap: [554],
      done: [523, 659, 784],
      reward: [659, 784, 988, 1319],
      turn: [392, 523, 659, 784],
      cat: [820, 1060, 910],
      brew: [1440, 960, 1080],
      cube: [268, 370],
      track0: [659, 880, 988, 1319, 988, 880, 659, 494],
      track1: [523, 659, 784, 988, 1047, 1319, 1175, 988, 784],
      track2: [784, 698, 659, 587, 523, 494, 440, 392],
      back: [370],
    }
    const melody = notes[kind] || notes.tap
    const beat = kind.startsWith('track') ? 0.185 : 0.079
    const ac = ctx
    melody.forEach((hz, i) => {
      const start = ac.currentTime + i * beat
      const osc = ac.createOscillator(),
        gain = ac.createGain()
      osc.type = kind === 'cat' ? 'sine' : 'triangle'
      osc.frequency.value = hz
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.058, start + 0.009)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (kind === 'tap' ? 0.065 : 0.19))
      osc.connect(gain).connect(ac.destination)
      osc.start(start)
      osc.stop(start + 0.2)
    })
  } catch {}
}
function show(text: string) {
  clearTimeout(toastTimer)
  toast.textContent = text
  ;(dialog.open ? dialog : document.body).append(toast)
  toast.classList.add('visible')
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2550)
}
let scene: ReturnType<typeof startScene> | undefined
function render(keep = false, lead?: { d: string; pick?: string }) {
  if (english) {
    const current = setup && !selecting && resume ? resume : s
    names(current.name, current.archive, current.life.roster)
  }
  scene?.stop()
  scene = undefined
  coach.clear()
  if (!setup) progress(s)
  stopLab?.()
  stopLab = undefined
  if (page !== 'album' && !page.startsWith('memory-')) preview = false
  const before = keep ? dialog.querySelector('.modal-body')?.scrollTop || 0 : 0
  syncSky(s.region, s.turn, setup)
  document.body.classList.toggle('still', !motion)
  document.body.classList.toggle('new-game', setup)
  if (setup && selecting) {
    if (root.querySelector('.creation')) refreshCreation(root, s, sound)
    else root.innerHTML = creation(s, sound)
    welcome(root, s, welcomeStep, familiarity)
  } else if (setup) {
    root.innerHTML = title(resume, checkpoint, sound)
  } else root.innerHTML = main(s, sound)
  if (!setup) tintLocks(s, root)
  if (!page) {
    if (dialog.open) dialog.close()
    dialog.innerHTML = ''
    wireTree()
    if (!setup) coach.show(s, page, draft)
    return
  }
  if (page === 'ending' && Fate.isEnding(s.ending) && !collected.includes(s.ending)) {
    collected.push(s.ending)
    store('album', collected)
  }
  const o: Options = {
    draft,
    trial,
    practice,
    team,
    track,
    branch,
    plan,
    cards,
    setup,
    sound,
    motion,
    checkpoint,
    saved: writable,
    collected,
    preview,
  }
  const albumGame = setup && resume ? resume : s
  const panelGame = page.startsWith('scraps') ? albumGame : s
  dialog.innerHTML = panel(panelGame, page, o)
  // Start on the sheet title, leaving the first command available to Tab.
  const heading = dialog.querySelector<HTMLElement>('.modal-title')
  if (!dialog.open && heading) {
    heading.tabIndex = -1
    heading.autofocus = true
  }
  if (!dialog.open) dialog.showModal()
  const curtain = dialog.querySelector<HTMLElement>('.month-curtain')
  if (curtain)
    curtain.onclick = () => {
      curtain.parentElement!.classList.add('report-open')
      curtain.remove()
    }
  const stage = dialog.querySelector<HTMLElement>('.story-stage')
  if (stage) {
    scene = startScene(stage, s, motion, play, () => render())
    return
  }
  wireTree()
  const lab = dialog.querySelector<HTMLElement>('[data-lab]')
  if (lab)
    stopLab = mountLab(lab, s, () => {
      save()
      play('reward')
    })
  // Expand before restoring scroll so the collapsed layout cannot clamp it.
  if (lead) {
    const panel = dialog.querySelector<HTMLDetailsElement>('[data-lead="' + lead.d + '"]')
    if (panel) {
      panel.open = true
      if (lead.pick) previewLeader(panel, lead.pick)
    }
  }
  const body = dialog.querySelector('.modal-body')
  if (body) body.scrollTop = before
  if (page === 'name') dialog.querySelector('input')?.select()
  if (!setup) {
    tintLocks(s, dialog)
    if (page === 'review') return
    coach.show(s, page, draft)
  }
}
function save() {
  if (!setup) progress(s)
  if (!setup && !store('auto', s)) writable = false
}
function dismiss() {
  preview = false
  if (page.startsWith('experiment-') && !required(s)) {
    click(atlasPosition ? 'tree' : 'node-' + page.slice(11))
    return
  }
  if (
    (page === 'album' || page.startsWith('scraps') || page.startsWith('memory-')) &&
    previewAlbum &&
    location.protocol.startsWith('http')
  ) {
    const url = new URL(location.href)
    url.searchParams.delete('endings')
    history.replaceState(history.state, '', url)
  }
  requestedDesk = -1
  const target = required(s)
  if (target && page === target) return
  page = target
  render()
}
function change(next: string) {
  if (next === 'scale-draft' && !s.project) {
    draft = scaleDraft(s)
    editing = true
    next = 'train'
  }
  if (next === 'prepare-api') {
    const suggested = apiDraft(s)
    if (suggested) draft = suggested
    editing = !!suggested
    next = 'train'
  }
  if (next === 'train') {
    if (s.project || !editing) resetDraft()
    if (s.project && resplit(s)) {
      draft.people = firstCrew(s)
      draft.cards = firstCards(s.project.size, T.slots(s))
    }
    const base = T.sourceModel(s, draft)
    if (T.constrained(draft.route) && base) {
      draft.size = base.size
      draft.activated = base.activated
    }
    editing = true
  }
  if (
    next === 'rd' &&
    s.tutorial &&
    !s.tutorial.quiet &&
    (needsStudy(s) || !s.tutorial.seen.includes('research-0')) &&
    !s.tech.data &&
    G.trackOpen(s, 5)
  )
    track = 5
  if (['data', 'harness', 'infra'].includes(next)) {
    track = 5 + ['data', 'harness', 'infra'].indexOf(next)
    next = 'rd'
  }
  if (next === 'hire') team = 0
  if (next === 'api') {
    plan = s.plan
    cards = s.online || 1
  }
  if (next === 'fix') {
    track = 4
    next = 'rd'
  }
  if (next === 'rd') branch = -1
  if (next === 'rd' && !G.trackOpen(s, track)) track = s.model ? 2 : 0
  if (
    setup &&
    [
      'orders',
      'hire',
      'rent',
      'api',
      'goal',
      'rd',
      'finance',
      'log',
      'train',
      'tree',
      'library',
      'lease',
    ].includes(next)
  )
    next = 'preview'
  if (next === 'rent' && !s.gpu) {
    next = 'firstlease'
    cards = 2
  }
  page = next
  render()
}
function doAction(key: string) {
  if (setup) return
  const teaching = key === 'rd-data' && needsStudy(s)
  const firstLease = !s.gpu && page === 'firstlease'
  const oldSize = s.team.length
  const previousWins = s.trophies?.length ?? 0
  const allocation =
    key.startsWith('rd-') || key.startsWith('fix-')
      ? dialog.querySelector<HTMLElement>('[data-funding="' + key.replace(/^rd-/, '') + '"]')
      : null
  const done = G.act(s, key, allocation ? fundingOf(allocation) : undefined)
  if (!done) return
  const t = s.tutorial
  if (t?.launch) {
    if (key.startsWith('test-')) t.launch = 'score'
    if (key.startsWith('share-')) t.launch = 'order'
    if (key.startsWith('order') && s.done) t.launch = 'team'
    if (/^(hire\d|sign-)/.test(key)) t.launch = 'price'
    if (key.startsWith('api') && s.online) t.launch = 'finish'
  }
  if (teaching) {
    page = ''
    save()
    play('done')
    render()
    return
  }
  if (firstLease && s.gpu) {
    coach.reset()
    editing = false
    resetDraft()
    page = ''
    save()
    play('done')
    render()
    return
  }
  if ((s.trophies?.length ?? 0) > previousWins) {
    page = 'rank-news'
    save()
    render()
    play('reward')
    return
  }
  if (s.team.length > oldSize) {
    O.seatArrivals(s, s.team.slice(oldSize), requestedDesk)
    requestedDesk = -1
  }
  if (key.startsWith('api')) {
    plan = s.plan
    cards = s.online || 1
  }
  if (key.startsWith('hire') && s.team.length > oldSize) team = 2
  if (key.startsWith('move')) page = ''
  if (key.startsWith('fund')) page = 'finance'
  const wave = Number(key.split('-')[1])
  const first = key.startsWith('publish-') && s.life.waves[wave] === 0
  if (first) page = 'press-' + wave
  save()
  if (first) {
    render()
    play('reward')
    return
  }
  render(!/^(hire|order|meet|fund)/.test(key))
  if (page === 'hire' && /^(coach|reclaim)-/.test(key)) {
    const id = Number(key.split('-')[1])
    const d = key.startsWith('coach-') ? W.deptFor[s.life.roster[id].field] : id
    dialog.querySelector('[data-lead="' + d + '"]')?.scrollIntoView({ block: 'nearest' })
  }
  play(done.gift || done.discovery ? 'reward' : 'done')
  show((done.discovery || done.message) + (done.gift ? ' 目标奖励 +' + G.money(done.gift) : ''))
}
function enterCompany(game: G.Game, fromStory = false) {
  setup = false
  selecting = false
  opening = undefined
  coach.reset()
  s = game
  editing = false
  resetDraft()
  branch = -1
  track = 2
  team = 0
  plan = s.plan
  cards = s.online || 1
  requestedDesk = -1
  L.resetCircle()
  resetStaff()
  page = required(s)
  render()
  window.scrollTo(0, 0)
  if (fromStory) {
    play('turn')
    if (!writable) show('当前浏览器无法自动存档，请保持页面开启。')
  }
}
const afterMonth = () => required(s) || (s.reports.at(-1)?.studies?.includes('rsi') ? 'rsi' : '')
function click(go: string) {
  if (page === 'goal' && hasRoadmap(s)) {
    if (go.startsWith('path-')) {
      const path = pathOptions(s).find((k) => 'path-' + k === go)
      if (path) {
        s.goalPath = path
        save()
        render()
        play('tap')
      }
      return
    }
    if (go === 'model-growth' || go === 'road-recruit') {
      team = go === 'model-growth' ? 4 : 1
      page = 'hire'
      render()
      return
    }
  }
  if (page === 'huddle' && s.tutorial?.launch === 'huddle' && go.startsWith('huddle-')) {
    const t = s.tutorial
    t.seen.push('launch-done', 'goals-start', 'debut', 'bench', 'hire', 'interview', 'order', 'service')
    delete t.launch
    delete t.debut
    save()
    play('done')
    change(go === 'huddle-home' ? '' : go.slice('huddle-'.length))
    return
  }
  if (go.startsWith('guide-') && s.tutorial?.launch) {
    const t = s.tutorial
    if (go === 'guide-free') {
      t.launch = 'huddle'
      save()
      play('turn')
      change('huddle')
      return
    }
    if (go === 'guide-order') t.launch = 'order'
    if (go === 'guide-team') t.launch = 'team'
    if (go === 'guide-price') t.launch = 'price'
    save()
    change(go === 'guide-order' ? 'orders' : go === 'guide-team' ? 'hire' : 'api')
    return
  }
  if (opening) {
    play('tap')
    opening(go)
    return
  }
  if (page.startsWith('rank') && go.startsWith('rank-')) {
    const left = dialog.querySelector('.score-body')?.scrollLeft || 0
    page = go
    render()
    const body = dialog.querySelector('.score-body')
    if (body) body.scrollLeft = left
    return
  }
  if ((page === 'stafftime' || page === 'hire') && !setup && /^assist-[012]-[01]$/.test(go)) {
    const [, d, direction] = go.split('-')
    if (assist(s, +d, +direction ? 1 : -1)) {
      const selector = '[data-lead="' + d + '"]'
      const pick = dialog.querySelector<HTMLElement>(selector + ' [data-pick-lead][aria-pressed=true]')
        ?.dataset.pickLead
      save()
      render(true, page === 'hire' ? { d, pick } : undefined)
    }
    return
  }
  if (!setup && !page && s.coaching && !s.project && !s.archive.length && s.turn === 1) {
    if (go === 'first-compare') {
      play('tap')
      coach.mark('compare')
      coach.show(s, page, draft)
      return
    }
    if (go === 'first-1' || go === 'first-3') {
      const size = go === 'first-1' ? 1 : 3
      draft = {
        ...T.planFor(s),
        size,
        tokens: size === 1 ? 20 : 40,
        people: firstCrew(s),
        cards: firstCards(size, T.slots(s)),
      }
      editing = true
      coach.mark('size')
      play('tap')
      return change('train')
    }
  }
  if (!setup && page === 'help' && s.tutorial && go === 'lesson-reset') {
    s.tutorial.seen = []
    delete s.tutorial.quiet
    coach.reset()
    save()
    render(true)
    return
  }
  if (!setup && !required(s) && go === 'coach-on') {
    coach.reset()
    s.coaching = true
    save()
    page = ''
    render()
    return
  }
  if (go === 'book-night') go = 'plus-1'
  if (go === 'screen') go = 'train'
  if (go === 'whiteboard') go = 'tree'
  if (
    required(s) &&
    !(
      required(s) === 'ending' &&
      (['title', 'album', 'spoilers'].includes(go) || go.startsWith('scraps') || go.startsWith('memory-'))
    ) &&
    !['reviewed', 'load-confirm', 'load', 'back', 'restart', 'continue'].includes(go) &&
    !go.startsWith('choose-') &&
    !go.startsWith('evening-')
  )
    return
  play(go === 'back' ? 'back' : go === 'cat' ? 'cat' : 'tap')
  const n = Number(go.split('-')[1])
  if (!setup && (go.startsWith('zone-') || go.startsWith('finddesk-'))) {
    if (go.startsWith('zone-') && O.floors(s)[n]) s.floor = n
    else O.followDesk(s, n)
    page = page === 'office' ? 'office' : ''
    requestedDesk = -1
    save()
    render()
    if (go.startsWith('finddesk-')) {
      const room = document.querySelector<HTMLElement>('.living')
      const spot = room?.querySelector<HTMLElement>('[data-desk="' + n + '"]')
      if (room && spot) {
        const frame = room.parentElement!.getBoundingClientRect(),
          art = room.getBoundingClientRect()
        const target = spot.offsetLeft + spot.offsetWidth / 2 + art.left
        const offset = Math.min(
          frame.left - art.left,
          Math.max(frame.right - art.right, frame.left + frame.width / 2 - target),
        )
        if (art.width > frame.width) room.style.setProperty('--pan', offset + 'px')
        spot.classList.add('found-desk')
        if (spot.dataset.go?.startsWith('staff-')) interact(spot.dataset.go, spot)
      }
    }
    return
  }
  if (!setup && go.startsWith('recruit-') && s.desks[n] === -1) {
    requestedDesk = n
    team = 1
    page = 'hire'
    render()
    return
  }
  if (go.startsWith('evening-') && required(s) === 'night') {
    const message = W.afterHours(s, n)
    if (!message) return
    G.note(s, '团队', message)
    page = afterMonth()
    save()
    play('reward')
    if (scene) scene.resolve(n, '')
    else render()
    return
  }
  if (go.startsWith('plus-') || go.startsWith('minus-')) {
    if (!setup && W.schedule(s, n, go.startsWith('plus-') ? 1 : -1)) {
      save()
      render(true)
    }
    return
  }
  if (go.startsWith('coffee-')) {
    if (!setup && W.schedule(s, 0, s.life.meetups.includes(n) ? -1 : 1, n)) {
      save()
      render(true)
    }
    return
  }
  const jump = L.explore(go, s)
  if (jump) {
    page = jump
    render(!go.startsWith('person-'))
    if (go.startsWith('atfirm-')) dialog.querySelector('.directory')?.scrollIntoView({ block: 'start' })
    if (go.startsWith('person-') && window.innerWidth <= 900)
      dialog.querySelector('.circle-profile')?.scrollIntoView({ block: 'start' })
    return
  }
  if (go === 'cat') {
    const lines = [
      '橘子翻了个身，继续做梦。',
      '喵！本月猫粮已计入杂费。',
      '橘子正在用四只爪子做并行计算。',
      '橘子很喜欢暖和的服务器。',
    ]
    show(lines[Math.floor(Math.random() * lines.length)])
    return
  }
  if (go === 'spoilers' && page === 'album') {
    preview = !preview
    render(true)
    return
  }
  if (go.startsWith('final-') && page === 'decision-' + go.slice(6) && !setup) {
    const decision = go.slice(6) as Fate.Decision
    if (!G.finish(s, decision)) return
    save()
    page = required(s)
    render()
    play('reward')
    return
  }
  if (go === 'back') return dismiss()
  if (go === 'sound' || go === 'motion') {
    if (go === 'sound') {
      sound = !sound
      store('sound', sound)
      if (sound) play('done')
    } else {
      motion = !motion
      store('motion', motion)
    }
    render(true)
    if (!page) show(sound ? '游戏音效已开启' : '游戏音效已关闭')
    return
  }
  if (go === 'random-name') {
    const field = document.querySelector<HTMLInputElement>(
      setup && selecting ? '#start-name' : '#rename input',
    )
    if (!field) return
    field.value = randomName(field.value, english)
    if (setup) s.name = field.value
    return
  }
  if (go === 'save') {
    if (store('save', s)) {
      checkpoint = true
      change('settings')
      show('已保存 · ' + s.name + ' · ' + dateOf(s.turn))
    } else show('无法保存，浏览器存储不可用。')
    return
  }
  if (go === 'load') {
    const data = restore('save')
    if (!data) {
      show('手动存档不可用')
      return
    }
    enterCompany(data)
    save()
    show('已读取手动存档')
    return
  }
  if (go === 'title' || go === 'new' || go === 'restart') {
    if (!setup) {
      resume = s
      s = G.init()
      setSky(false)
      resetStaff()
    }
    setup = true
    selecting = go !== 'title'
    if (selecting && english && s.name === defaultName) s.name = 'Meow Labs'
    if (selecting) s = G.founding(s.name, s.region, s.origin, s.life.seed)
    familiarity = 0
    welcomeStep = 'city'
    restartConfirmed = go === 'restart'
    page = ''
    render()
    window.scrollTo(0, 0)
    return
  }
  if (go === 'resume' && setup && resume) {
    enterCompany(resume)
    return
  }
  if (/^literacy-[01]$/.test(go)) {
    const level = Number(go.slice(-1)) as Familiarity
    if (setup && selecting) {
      familiarity = level
      welcomeStep = 'level'
      welcome(root, s, welcomeStep, familiarity)
      play('tap')
    } else if (!setup && page === 'help' && s.tutorial) {
      s.tutorial.literacy = level
      save()
      render(true)
    }
    return
  }
  if (setup && selecting && (go === 'begin' || go === 'begin-confirmed')) {
    if (resume && !restartConfirmed && go === 'begin') {
      change('new-confirm')
      return
    }
    s.tutorial = freshTutorial()
    s.tutorial.literacy = familiarity
    s.coaching = true
    s.name = s.name.trim() || (english ? 'Meow Labs' : defaultName)
    if (dialog.open) dialog.close()
    dialog.innerHTML = ''
    page = ''
    setup = false
    selecting = false
    restartConfirmed = false
    resume = null
    save()
    window.scrollTo(0, 0)
    opening = playIntro(root, s, () => enterCompany(s, true))
    play('done')
    return
  }
  if (setup && selecting && (go.startsWith('region-') || go.startsWith('origin-'))) {
    s = G.founding(
      s.name,
      go.startsWith('region-') ? n : s.region,
      go.startsWith('origin-') ? n : s.origin,
      s.life.seed,
    )
    refreshCreation(root, s, sound)
    if (go.startsWith('origin-')) welcomeStep = 'ready'
    else if (welcomeStep !== 'ready') welcomeStep = 'origin'
    welcome(root, s, welcomeStep, familiarity)
    return
  }
  if (go.startsWith('choose-') && required(s) === 'event') {
    const before = s.life.waves[0]
    const gift = G.decide(s, n)
    if (gift === undefined) return
    page = afterMonth() || (before < 0 && s.life.waves[0] === 0 ? 'press-0' : '')
    save()
    play('done')
    if (scene) scene.resolve(n, gift ? '　里程碑奖励 ' + G.money(gift) : '')
    else render()
    return
  }
  if (
    !setup &&
    go.startsWith('derive-') &&
    page === 'library' &&
    !s.project &&
    s.archive.some((m) => m.id === n)
  ) {
    draft = T.planFor(s, 4, n)
    editing = true
    return change('train')
  }
  if (go.startsWith('corpus-') && page === 'train' && !s.project) {
    if (!T.focusOpen(s, draft.route)) return
    draft.focus = n
    render(true)
    return
  }
  if (go.startsWith('arch-') && page === 'train' && !s.project && draft.route === 0) {
    if (n) {
      draft.size = Math.max(14, draft.size || 14)
      draft.activated = T.defaultActive(draft.size)
    } else delete draft.activated
    render(true)
    return
  }
  if (go.startsWith('example-') && page === 'train' && !s.project && T.examples[n]) {
    draft = { ...T.examples[n], focus: T.focusOpen(s, T.examples[n].route) ? draft.focus : 0 }
    render(true)
    return
  }
  if (go.startsWith('route-')) {
    if (page !== 'train' || s.project || !T.routeOpen(s, n)) return
    draft = { ...T.planFor(s, n, draft.source), focus: T.focusOpen(s, n) ? draft.focus : 0 }
    render(true)
    return
  }
  if (go === 'atlas-switch' && page === 'tree') {
    const { scrollLeft, scrollTop } = dialog.querySelector('.atlas-scroll')!
    practice = !practice
    render()
    dialog.querySelector('.atlas-scroll')?.scrollTo(scrollLeft, scrollTop)
    return
  }
  if (go === 'tree') {
    const fromGoal = page === 'goal'
    const position = page.startsWith('experiment-') ? atlasPosition : undefined
    practice = !!position
    change('tree')
    if (fromGoal)
      dialog.querySelector('.invention[data-aim]')?.scrollIntoView({ block: 'center', inline: 'center' })
    if (position) dialog.querySelector('.atlas-scroll')?.scrollTo(position.left, position.top)
    atlasPosition = undefined
    return
  }
  if (go.startsWith('paper-') && page === 'experiment-' + go.slice(6) && !setup && !required(s)) {
    trial = { ...startTrial(go.slice(6)), paper: true }
    render()
    return
  }
  if (go.startsWith('experiment-') && !setup && !required(s)) {
    const key = go.slice(11)
    if (!G.discovered(s, key)) return
    const scroller = dialog.querySelector('.atlas-scroll')
    if (!page.startsWith('experiment-'))
      atlasPosition = scroller ? { left: scroller.scrollLeft, top: scroller.scrollTop } : undefined
    trial = startTrial(key)
    return change(go)
  }
  if (go.startsWith('try-') && page.startsWith('experiment-') && !setup && !required(s)) {
    const key = page.slice(11)
    if (!G.discovered(s, key)) return
    if (dialog.querySelector('[data-lab]')) return
    if (trial?.key !== key) trial = startTrial(key)
    playTrial(trial, go.slice(4))
    if (trial.won && recordTrial(s, trial)) {
      save()
      play('reward')
    }
    const el = dialog.querySelector<HTMLElement>('.xp-game')
    if (el) el.outerHTML = experiment(s, trial)
    const focus = trial.won ? 'node-' + key : go
    dialog.querySelector<HTMLElement>('[data-go="' + focus + '"]')?.focus({ preventScroll: true })
    if (trial.checked) dialog.querySelector('.xp-result,.xp-correct')?.scrollIntoView({ block: 'nearest' })
    return
  }
  if (go.startsWith('clue-') && page === 'tree') return show(clue(s, n))
  if (go.startsWith('node-')) {
    const key = G.researchStep(s, go.slice(5))
    if (!key) return change('tree')
    const row = G.catalog(s).find((row) => row.keys.includes(key))!
    track = row.stage
    branch = row.id
    page = 'rd'
    render()
    const target = dialog.querySelector('[data-study="' + key + '"]')
    target?.scrollIntoView({ block: 'center' })
    target?.classList.add('highlight')
    return
  }
  if (go.startsWith('branch-') && page === 'rd') {
    branch = go === 'branch-all' ? -1 : n
    render()
    if (matchMedia('(max-width:760px)').matches)
      dialog.querySelector('.study-tabs')?.scrollIntoView({ block: 'start' })
    return
  }
  if ((go.startsWith('assign-') || go.startsWith('hold-')) && page === 'rd' && !setup) {
    const key = go.slice(go.indexOf('-') + 1),
      el = dialog.querySelector<HTMLElement>('[data-funding="' + key + '"]')
    if (el && G.adjustStudy(s, key, go.startsWith('hold-') ? null : fundingOf(el))) {
      save()
      render(true)
      show(go.startsWith('hold-') ? '已暂停，保留进度。' : '已更新每月分配。')
    }
    return
  }
  if (go.startsWith('withdraw-') && page === 'rd' && !setup) {
    const message = G.withdrawStudy(s, go.slice(9))
    if (message) {
      save()
      render(true)
      show(message)
    }
    return
  }
  if (go.startsWith('track-')) {
    branch = -1
    if (!G.trackOpen(s, n)) return
    track = n
    render()
    return
  }
  if (page === 'firstlease' && go.startsWith('initial-') && T.sizes.includes(n) && n <= G.firstFleet(s)) {
    cards = n
    render(true)
    return
  }
  if (go.startsWith('plan-')) {
    plan = n
    if (s.tutorial?.launch) s.tutorial.launch = T.apiSlots(s) ? 'cards' : 'deploy'
    render(true)
    return
  }
  if (page === 'hire' && /^lead-[012](-\d+)?$/.test(go)) {
    if (team !== 0 && team !== 3 + n) {
      team = 0
      render()
    }
    const el = dialog.querySelector<HTMLDetailsElement>('[data-lead="' + n + '"]')
    if (el) {
      el.open = true
      const target = el.querySelector<HTMLElement>('[data-candidate="' + go.split('-')[2] + '"]') ?? el
      if (target !== el) previewLeader(el, target.dataset.candidate!)
      target.scrollIntoView({ block: 'nearest' })
      if (target !== el)
        target.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true })
    }
    return
  }
  if (page === 'hire' && /^growth-[012]$/.test(go)) {
    team = n + 3
    render()
    return
  }
  if (['members', 'candidates', 'departments'].includes(go)) {
    team = ['departments', 'candidates', 'members'].indexOf(go)
    render()
    return
  }
  if (go === 'commit' && page === 'settle') {
    G.settle(s)
    page = required(s)
    save()
    render()
    play('turn')
    return
  }
  if (go === 'reviewed' && s.review) {
    s.review = false
    page = afterMonth()
    save()
    render()
    return
  }
  if (go === 'continue' && s.ending === 'win') {
    s.ending = ''
    s.endless = true
    page = required(s)
    save()
    render()
    return
  }
  change(go)
}
function parameter(key: string, value: number, source?: HTMLInputElement) {
  if (page !== 'train' || !['size', 'tokens', 'cards', 'activated', 'people'].includes(key)) return
  draft[key as keyof T.Plan] = value
  dialog.querySelectorAll<HTMLInputElement>(`[data-param="${key}"]`).forEach((el) => {
    if (el !== source) el.value = String(value)
  })
  dialog
    .querySelectorAll<HTMLButtonElement>(`[data-field="${key}"]`)
    .forEach((el) => el.setAttribute('aria-pressed', String(Number(el.dataset.value) === value)))
  if (key !== 'people' && draft.people === undefined) {
    const n = T.crewFor(s, draft)
    dialog.querySelectorAll<HTMLInputElement>('[data-param="people"]').forEach((el) => (el.value = String(n)))
    dialog
      .querySelectorAll('[data-field="people"]')
      .forEach((el) => el.setAttribute('aria-pressed', String(Number(el.getAttribute('data-value')) === n)))
  }
  dialog.querySelector<HTMLElement>('#estimate')!.innerHTML = previewPlan(s, draft)
  if (s.coaching && !source) {
    coach.mark(key)
    coach.show(s, page, draft)
  }
}
function projectAction(id: string) {
  if (setup || !['train', 'cancel-run', 'library'].includes(page)) return
  const label = dialog.querySelector<HTMLInputElement>('#model-name')?.value
  if (id === 'archive' || id === 'publish') {
    const error = G.nameError(s, label ?? '')
    if (error) {
      show(error)
      dialog.querySelector<HTMLInputElement>('#model-name')?.focus()
      return
    }
  }
  const action = G.projectCommand(s, id, draft, label)
  if (!action) return
  if (s.coaching) {
    coach.reset()
    if (id === 'archive' || id === 'publish') {
      delete s.coaching
    }
  }
  const same = id.startsWith('product-') || id.startsWith('infra-') || id === 'allocate'
  if (!same || id === 'allocate') resetDraft()
  editing = false
  page = id === 'archive' || id.startsWith('equip-') ? 'library' : s.project ? 'train' : ''
  if (id === 'publish') {
    if (s.tutorial && !s.tutorial.quiet && s.archive.length === 1 && !s.demo) s.tutorial.launch = 'test'
    coach.note(id)
  }
  save()
  render(same)
  play(action.gift ? 'reward' : 'done')
  show(action.message + (action.gift ? ' 目标奖励 +' + G.money(action.gift) : ''))
}
function previewLeader(panel: Element, id: string) {
  for (const b of panel.querySelectorAll<HTMLElement>('[data-pick-lead]'))
    b.setAttribute('aria-pressed', String(b.dataset.pickLead === id))
  for (const el of panel.querySelectorAll<HTMLElement>('[data-candidate]'))
    el.hidden = el.dataset.candidate !== id
}
document.addEventListener('click', (e) => {
  if (!(e.target instanceof Element)) return
  const b = e.target.closest<HTMLButtonElement>('button')
  if (b && !b.disabled) {
    const lang = b.dataset.language
    if (lang === 'en' || lang === 'zh') {
      chooseLanguage(lang)
      store('language', lang)
      const url = new URL(location.href)
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', lang)
        try { history.replaceState(history.state, '', url) } catch { /* embedded player */ }
      }
      if (setup && [defaultName, 'Meow Labs'].includes(s.name)) s.name = english ? 'Meow Labs' : defaultName
      root.replaceChildren()
      toast.classList.remove('visible')
      render()
      return
    }
    if (!setup && !opening) {
      const reason = need(s, b.dataset.go || '')
      if (reason) {
        show(reason + '后开放')
        return
      }
      coach.note(b.dataset.go || b.dataset.act || '')
    }
    if (b.dataset.go && interact(b.dataset.go, b)) {
      if (!setup && b.dataset.go.startsWith('actor-')) {
        const message = b.closest<HTMLElement>('.living')?.querySelector<HTMLElement>('.actor-message')
        if (message && need(s, message.dataset.go || '')) message.querySelector('b')?.remove()
      }
      play(b.dataset.go === 'playlist' ? 'track' + b.dataset.track : b.dataset.go)
      return
    }
    if (b.dataset.crew) {
      const range = b.closest('[data-funding]')?.querySelector<HTMLInputElement>('[data-budget=staff]')
      if (range) {
        range.value = b.dataset.crew
        forecastFunding(s, range)
      }
      coach.note('budget')
      coach.show(s, page, draft)
    } else if (page === 'rent' && (b.dataset.pickChip || b.dataset.pickSize)) {
      pickCluster(s, b)
      coach.note('fleet')
      coach.show(s, page, draft)
    } else if (b.dataset.pickLead) previewLeader(b.closest('.lead-panel')!, b.dataset.pickLead)
    else if (b.dataset.field) parameter(b.dataset.field, Number(b.dataset.value))
    else if (b.dataset.job) projectAction(b.dataset.job)
    else if (b.dataset.act) doAction(b.dataset.act)
    else if (b.dataset.go) click(b.dataset.go)
  } else if (e.target === dialog) dismiss()
})
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  dismiss()
})
document.addEventListener('focusin', (e) => {
  const field = e.target
  if (s.coaching && page === 'train' && field instanceof HTMLInputElement && field.id === 'model-name') {
    coach.mark('name')
    coach.show(s, page, draft)
  }
  if (field instanceof HTMLInputElement && field.id === 'start-name' && field.value === defaultName)
    field.select()
})
dialog.addEventListener(
  'toggle',
  (e) => {
    if (page === 'hire' && e.target instanceof HTMLDetailsElement && e.target.matches('.lead-panel[open]')) {
      coach.note('lead')
      coach.show(s, page, draft)
    }
    if (
      page === 'rd' &&
      e.target instanceof HTMLDetailsElement &&
      e.target.matches('.funding[open]') &&
      !e.target.closest('.scheduled')
    ) {
      coach.note('budget-open')
      coach.show(s, page, draft)
    }
  },
  true,
)
dialog.addEventListener('change', (e) => {
  const input = e.target
  if (!setup && page === 'rd' && input instanceof HTMLInputElement && input.dataset.budget) {
    coach.note('budget')
    coach.show(s, page, draft)
  }
  if (s.coaching && page === 'train' && input instanceof HTMLInputElement && input.dataset.param) {
    coach.mark(input.dataset.param)
    coach.show(s, page, draft)
  }
  if (input instanceof HTMLSelectElement && input.hasAttribute('data-compare')) click(input.value)
})
document.addEventListener('input', (e) => {
  const el = e.target
  if (page === 'circle' && (el instanceof HTMLInputElement || el instanceof HTMLSelectElement))
    L.searchCircle(s, el.id, el.value)
  if (el instanceof HTMLInputElement && el.dataset.budget) forecastFunding(s, el)
  if (el instanceof HTMLInputElement && el.dataset.param) parameter(el.dataset.param, el.valueAsNumber, el)
  if (el instanceof HTMLInputElement && el.id === 'start-name') {
    s.name = el.value
  }
})
document.addEventListener('change', (e) => {
  if (
    e.target instanceof HTMLSelectElement &&
    e.target.id === 'model-source' &&
    page === 'train' &&
    !s.project
  ) {
    draft = {
      ...T.planFor(s, draft.route, Number(e.target.value)),
      focus: draft.focus,
      tokens: draft.tokens,
      cards: draft.cards,
      people: draft.people,
    }
    render(true)
    return
  }
  if (e.target instanceof HTMLSelectElement && e.target.id === 'cards') {
    cards = Number(e.target.value)
    if (s.tutorial?.launch) s.tutorial.launch = 'deploy'
    render(true)
  }
})
document.addEventListener('keydown', (e) => {
  if (e.isComposing || (dialog.open && opening)) return
  if (scene) {
    scene.key(e)
    return
  }
  if (opening) {
    if (e.target instanceof HTMLButtonElement && ['Enter', ' '].includes(e.key)) return
    if ((e.key === '1' || e.key === '2') && !e.repeat) {
      const choices = root.querySelectorAll<HTMLButtonElement>('.crew-options button')
      if (choices.length) {
        e.preventDefault()
        choices[Number(e.key) - 1]?.click()
        return
      }
    }
    const actions: Record<string, string> = {
      ' ': 'next-intro',
      Enter: 'next-intro',
      ArrowRight: 'next-intro',
      ArrowLeft: 'prev-intro',
      Escape: 'pause-intro',
    }
    if (actions[e.key]) {
      e.preventDefault()
      if (!e.repeat) click(actions[e.key])
    }
    return
  }
  if (setup && !dialog.open) {
    if (e.key === 'Escape' && selecting) {
      e.preventDefault()
      click('title')
      return
    }
    if (!selecting && ['ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) {
      const list = Array.from(root.querySelectorAll<HTMLButtonElement>('.title-item'))
      const current = list.findIndex((el) => el === document.activeElement)
      if (e.key === 'Enter') {
        if (!(e.target instanceof HTMLButtonElement)) {
          e.preventDefault()
          list[0]?.click()
        }
      } else {
        e.preventDefault()
        list[
          (current < 0
            ? e.key === 'ArrowUp'
              ? list.length - 1
              : 0
            : current + list.length + (e.key === 'ArrowUp' ? -1 : 1)) % list.length
        ]?.focus()
      }
      return
    }
  }
  if (
    e.key === 'Enter' &&
    !e.isComposing &&
    e.target instanceof HTMLInputElement &&
    e.target.id === 'model-name'
  ) {
    e.preventDefault()
    projectAction('publish')
    return
  }
  if (
    e.key === 'Enter' &&
    !e.isComposing &&
    e.target instanceof HTMLInputElement &&
    e.target.id === 'start-name'
  )
    click('begin')
})
dialog.addEventListener('submit', (e) => {
  e.preventDefault()
  const value = dialog.querySelector('input')!.value.trim()
  if (!value) {
    show('请输入公司名称')
    return
  }
  s.name = value
  page = ''
  save()
  render()
  show('公司名称已更新')
})
startSky()
render()
