import { hasRoadmap, roadmap } from './roadmap.ts'
import { issueCount } from './world.ts'
import { tech, tracks } from './content.ts'
import * as G from './game.ts'
import { gem } from './sprites.ts'
import { lanes, tiles, lines, names } from './cards.ts'

const colors = [
  '#75d6ee',
  '#afadff',
  '#c99eff',
  '#f19eb6',
  '#ffbd86',
  '#8ab3ff',
  '#7bd7c2',
  '#c6d684',
  '#ffb7cf',
  '#faca63',
]
const mystery = `<svg class="veiled" aria-hidden="true" viewBox="0 0 24 24" shape-rendering="crispEdges">
  <path fill="currentColor" d="M10 3h5v2h2v2h2v5h-3V8h-2V6h-4v2H8v4H5V7h2V5h3z"/>
  <path fill="currentColor" d="M4 10h16v10h-2v2H6v-2H4z"/>
  <path fill="#fff" opacity=".4" d="M4 10h16v2H4zM10 3h5v2h-5z"/>
  <path fill="#1a2541" d="M10 13h4v3h-1v3h-2v-3h-1z"/></svg>`
// Hints only name work the player can already see. One marker per branch,
// regardless of how many unrevealed cards are still behind it.
export function clue(s: G.Game, index: number) {
  const waiting = lanes[index][1].split(' ').filter((key) => !G.discovered(s, key))
  if (!waiting.length) return ''
  const roots = (key: string): string[] => {
    const missing = G.prerequisites(key).filter((pre) => !s.tech[pre])
    return missing.length ? missing.flatMap(roots) : [key]
  }
  const choices = waiting.map((key) => {
    const steps = [...new Set(roots(key))]
    return { steps, target: Math.max(G.threshold(s, key), ...steps.map((k) => G.threshold(s, k))) }
  })
  const { steps } = choices.sort((a, b) => a.target - b.target)[0]
  const available = steps.filter((key) => G.discovered(s, key))
  if (available.length)
    return '先研究「' + available.map((key) => names[tiles.indexOf(key)]).join('」和「') + '」'
  const next = Math.min(...steps.map((key) => G.threshold(s, key)))
  if (next > G.knowledge(s)) return '技术积累　' + G.knowledge(s) + ' / ' + next
  if (!s.model) return '启用第一个基础模型'
  const t = tech.find((t) => t.key === steps[0])
  if (t?.dept && s.levels[1] < t.dept) return '模型部升至 Lv.' + t.dept
  if (t?.min) return (t.stage === 6 ? '编程达到 ' : '模型能力达到 ') + t.min
  return '继续推进现有项目'
}
export function tree(s: G.Game, practice = false) {
  const actions = G.research(s)
  const goal = !practice && hasRoadmap(s) ? roadmap(s).focus : undefined
  const rows = G.catalog(s)
  const visible = new Set(rows.flatMap((row) => row.keys))
  const cols = Math.max(...rows.map((row) => row.keys.length))
  const mastered = tiles.filter((key) => s.tech[key]).length
  const done = [...visible].filter((key) => s.trials?.includes(key)).length
  const node = (key: string) => {
    const i = tiles.indexOf(key),
      j = tech.findIndex((t) => t.key === key)
    const t = tech[j],
      a = actions[j],
      n = s.tech[key] || 0,
      reason = G.blocked(s, a)
    const deps = G.prerequisites(key)
      .filter((pre) => visible.has(pre))
      .join(' ')
    const pending = G.studyFor(s, key)
    const label = practice
      ? s.trials?.includes(key)
        ? '✓ 已通过'
        : n || pending
          ? '自由练习'
          : '首研 −20%'
      : pending
        ? pending.paused
          ? '已暂停'
          : !pending.staff
            ? '待分配'
            : G.projection(s, pending).months === 1
              ? '月底完成'
              : Math.floor(pending.progress) + '% · 余 ' + G.projection(s, pending).months + ' 月'
        : n
          ? t.times <= n
            ? '✓ 掌握'
            : reason || (t.times === 99 ? '再研 · ' + G.money(a.cost || 0) : n + '/' + t.times + ' · 再研')
          : reason || G.money(a.cost || 0)
    return `<button class="invention ${practice ? (s.trials?.includes(key) ? 'known' : 'available') : pending ? 'queued' : n >= t.times ? 'known' : reason ? 'future' : 'available'}" data-key="${key}" ${goal === key ? 'data-aim="true"' : ''} ${s.trials?.includes(key) ? `data-trial="done"` : ``} data-needs="${deps}" data-go="${practice ? 'experiment' : 'node'}-${key}" title="${t.name}　${lines[i]}">
    ${gem(i)}<span><b>${names[i]}</b><small>${goal === key ? '目标 · ' : ''}${label}</small></span></button>`
  }
  const linesOfStudy = rows
    .map(({ keys, id: n, title, stage }) => {
      const hint = clue(s, n)
      const tail = hint
        ? `<button class="branch-clue" style="grid-column:${keys.length + 2}" data-go="clue-${n}" title="${hint}" aria-label="${lanes[n][0]} · ${hint}">${mystery}</button>`
        : ''
      return `<div class="knowledge-line" style="--tone:${colors[stage]}"><b data-lane="${n}">${title !== tracks[stage] ? `<span>${tracks[stage]}</span>` : ''}${title}</b>${keys.map(node).join('')}${tail}</div>`
    })
    .join('')
  return `<div class="atlas-head"><i class="prologue-1 atlas-art" aria-hidden="true"></i><div class="atlas-stats"><b>技术积累　${G.knowledge(s)}</b> <span>${practice ? '实验通过' : '已研究'}　${practice ? done : mastered} / ${visible.size}</span><meter aria-label="${practice ? '已通过' : '已研究'}" min="0" max="${visible.size}" value="${practice ? done : mastered}"></meter></div><div><button class="basic atlas-toggle" data-go="atlas-switch" aria-pressed="${practice}">${practice ? '返回科技树' : '动手实验 ' + done}</button>${issueCount(s) ? '<button class="basic" data-go="fix">专项攻关 ' + issueCount(s) + '</button>' : ''}<button class="primary" data-go="train">训练模型</button></div></div>
 <div class="atlas-scroll"><section class="tech-atlas" style="--cols:${cols}" data-cols="${cols}"><svg class="wires" aria-hidden="true"></svg>
 ${linesOfStudy}</section></div>
 <div class="atlas-key"><span>◆ ${practice ? '可实验' : '可研发'}</span>${!practice && s.studies?.length ? '<span>◷ 研发中 ' + s.studies.length + '</span>' : ''}<span>✓ ${practice ? '已通过' : '已研究'}</span>${linesOfStudy.includes('branch-clue') ? '<span>' + mystery + ' 查看线索</span>' : ''}<button class="inline" data-go="rd">回研发部 ›</button></div>`
}
let observer: ResizeObserver | undefined
export function wireTree() {
  observer?.disconnect()
  const atlas = document.querySelector<HTMLElement>('.tech-atlas')
  if (!atlas) return
  const draw = () => {
    const items = Array.from(atlas.querySelectorAll<HTMLElement>('.invention'))
    const wires = atlas.querySelector('svg')!
    const rowGap = parseFloat(getComputedStyle(atlas).rowGap)
    wires.innerHTML = items
      .flatMap((to, j) =>
        (to.dataset.needs || '')
          .split(' ')
          .filter(Boolean)
          .map((key) => {
            const from = items.find((el) => el.dataset.key === key)
            if (!from) return ''
            const tx = to.offsetLeft,
              ty = to.offsetTop + to.offsetHeight / 2,
              fx = from.offsetLeft + from.offsetWidth,
              fy = from.offsetTop + from.offsetHeight / 2
            const adjacent = tx > fx && tx - fx < 50
            const middle = ty + (ty > fy ? -1 : 1) * (to.offsetHeight / 2 + rowGap * (0.29 + (j % 4) * 0.14))
            const d = adjacent
              ? `M${fx},${fy} H${(fx + tx) / 2} V${ty} H${tx}`
              : `M${fx},${fy} h9 V${middle} H${tx - 9} V${ty} H${tx}`
            return `<path data-pair="${key} ${to.dataset.key}" class="${from.classList.contains('known') ? 'lit' : ''}" d="${d} m-4,-3 3,3 -3,3"/>`
          }),
      )
      .join('')
  }
  draw()
  observer = new ResizeObserver(draw)
  observer.observe(atlas)
  const highlight = (el: HTMLElement | null) => {
    const key = el?.closest<HTMLElement>('.invention')?.dataset.key
    const peers = new Set([key])
    for (const path of atlas.querySelectorAll<SVGPathElement>('[data-pair]')) {
      const pair = path.dataset.pair!.split(' '),
        lit = !!key && pair.includes(key)
      if (lit) pair.forEach((x) => peers.add(x))
      path.classList.toggle('highlight-edge', lit)
    }
    for (const node of atlas.querySelectorAll<HTMLElement>('.invention'))
      node.classList.toggle('muted', peers.size > 1 && !peers.has(node.dataset.key))
  }
  atlas.addEventListener('pointerover', (e) => highlight(e.target as HTMLElement))
  atlas.addEventListener('focusin', (e) => highlight(e.target as HTMLElement))
  atlas.addEventListener('pointerleave', () => highlight(null))
  atlas.addEventListener('focusout', () => highlight(null))
}
