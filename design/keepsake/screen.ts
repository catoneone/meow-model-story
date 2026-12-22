import { pixelTool } from './pixel-tools.ts'
import { main as original, office, esc, icon, type Icon } from '../../src/view.ts'
import { ids, cards, needsBreak } from '../../src/fates.ts'
import { photo } from '../../src/journal.ts'
import { dateOf, monthOf } from '../../src/history.ts'
import { capacity, spaces } from '../../src/offices.ts'
import { hasRoadmap, roadmap, paths, goalLesson } from '../../src/roadmap.ts'
import { objective } from '../../src/objectives.ts'
import * as T from '../../src/training.ts'
import * as G from '../../src/game.ts'
import { player, join } from '../../src/world.ts'

// A temporary cast for inspecting every seat, only in this standalone preview.
export function previewGame() {
  const room = new URLSearchParams(location.search).get('office')?.match(/^(hz|sf)-(loft|lab|hq)$/)
  if (!room) return G.init('喵算智能', 0, 0, 202212)
  const s = G.init('喵算智能', room[1] === 'sf' ? 1 : 0, 1, 19)
  const site = spaces.findIndex((space) => space.scene === room[2])
  if (site > 0) G.act(s, 'move' + site)
  for (let i = s.team.length; i < capacity(s); i++) join(s, i)
  return s
}

export const state = {
  paper: new URLSearchParams(location.search).has('paper'),
  zoom: false,
  classic: false,
  index: 0,
  direction: 1,
  bookmarks: [0, 6],
}
export function flip(index: number) {
  state.direction = Math.sign(index - state.index)
  state.index = (index + ids.length) % ids.length
  state.bookmarks[+(state.index >= 6)] = state.index
}

const objects = [
  [0, 0, 377, 354],
  [386, 0, 306, 354],
  [732, 0, 343, 354],
  [1081, 0, 367, 354],
  [0, 363, 363, 357],
  [368, 362, 350, 360],
  [726, 366, 350, 352],
  [1081, 363, 367, 356],
  [0, 734, 366, 352],
  [377, 726, 330, 359],
  [721, 728, 360, 357],
  [1090, 726, 358, 360],
]
function object(n: number) {
  const [x, y, w, h] = objects[n]
  return `<i class="ks-obj ks-o${n}" aria-hidden="true" style="background-size:${144800 / w}% ${108600 / h}%;background-position:${(x * 100) / (1448 - w)}% ${(y * 100) / (1086 - h)}%;aspect-ratio:${w}/${h}"></i>`
}
const glyph = (go: string, name: Icon, label: string) =>
  `<button type="button" class="ks-tool" data-go="${go}" aria-label="${label}" title="${label}">${icon(name, 21)}</button>`
function header(s: G.Game, sound: boolean) {
  const { year, month } = monthOf(s.turn)
  const { delta } = G.forecast(s)
  const stat = (go: string, label: string, svg: string, value: string, tip = label) =>
    `<button class="ks-stat" data-go="${go}" title="${tip}"><svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${svg}</svg><span>${label}<b>${value}</b></span></button>`
  const balance = Math.abs(s.cash) >= 100_000_000 ? G.compact(s.cash) : G.money(s.cash)
  return `<header class="ks-header">
    <div class="ks-identity">
      <button data-go="name" title="公司名称" aria-label="修改公司名">${object(0)}</button>
      <div><button class="ks-name" data-go="name" title="${esc(s.name)}">${esc(s.name)}</button>
      <button data-go="lease" class="ks-place">${T.officeName(s)}${icon('right', 13)}</button></div>
    </div>
    <nav class="ks-wallet" aria-label="公司资源">
      ${stat('finance', '资金', '<circle cx="16" cy="17.5" r="12.5" fill="#c46b38"/><circle cx="16" cy="15" r="12.5" fill="#ffe790"/><circle cx="16" cy="15" r="10.5" stroke="#fffaaf" fill="#f5af45"/><path d="M19 11Q14 8 13 12C12 16 20 14 19 18Q18 22 12 19M16 8v2m0 10v2" stroke="#fff6bc" stroke-width="2.4" fill="none"/>', balance, '财务与融资，预计月底 ' + G.signed(delta))}
      ${stat('rent', '可用 / 在租', '<path d="M10 2V30M22 2V30M16 2V30M2 10H30M2 16H30M2 22H30" stroke="#aaf5e8" stroke-width="2.1"/><rect x="5.5" y="5.5" width="21" height="21" rx="4" fill="#339689" stroke="#b4f9e6" stroke-width="2"/><rect x="10" y="10" width="12" height="12" rx="2" fill="#8decce"/><path d="m11 19 8-8h-8" fill="#dafff0"/>', T.idle(s) + '/' + s.gpu + '<small> ' + T.chipName(s) + '</small>', '可用整卡 / 在租总卡，本月余 ' + T.free(s).toLocaleString('en-US') + ' 卡时')}
      ${stat('hire', '工位', '<g fill="#8192de"><circle cx="22" cy="10" r="5"/><path d="M15 26Q15 16 22 16T31 26Z"/></g><g fill="#cddaff"><circle cx="12" cy="10" r="6"/><path d="M2 27Q2 17.5 12 17.5T22 27Z"/></g>', s.team.length + '<small> / ' + capacity(s) + '</small>')}
      ${stat('goal', '声望', '<path fill="#d58140" d="M16 3 21 11 30 13 23 21 25 30 16 26 7 30 9 21 2 13 11 11Z"/><path fill="#ffce61" stroke="#ffe998" stroke-width="1.6" d="M16 2 20 10 29 12 22 19 24 28 16 23.5 8 28 10 19 3 12 12 10Z"/><path fill="#fff5b1" d="m16 3-4 8-8 1 11 4z"/>', s.rep + '<small> / 100</small>')}
    </nav>
    <button class="ks-time" data-go="history" title="行业年表"><span>${year} 年</span><b>${month} 月</b></button>
    <nav class="ks-tools" aria-label="其他操作">
      ${glyph('album', 'album', '创业相册') + glyph('log', 'log', '经营日志') + glyph('office', 'max', '放大办公室') + glyph('help', 'help', '玩法手册') + glyph('sound', sound ? 'on' : 'off', sound ? '关闭音效' : '开启音效') + glyph('settings', 'settings', '游戏设置')}
      <button class="ks-compare" data-go="edition" title="在同一局切换两版设计"><span>看上版</span><span>回新版</span></button><button class="ks-compare ks-early" data-go="compare" title="最初布局">原版</button>
    </nav>
  </header>`
}
function memo(s: G.Game) {
  const step = G.firstStep(s),
    goal = objective(s),
    p = s.project
  let label = '创业目标',
    action = 'goal'
  let text = goal.title
  if (step) action = goal.page
  if (hasRoadmap(s)) {
    const r = roadmap(s)
    label = r.urgent ? '本月提醒' : paths[r.path][0] + '目标'
    text = r.next.title
    action = 'goal'
  }
  if (p && !p.finished && !hasRoadmap(s)) {
    label = '正在训练'
    action = 'train'
    text = T.scaleName(p.size) + '　' + T.percent(p) + '%'
  }
  if (p?.finished) {
    label = '训练完成'
    action = 'train'
    text = '查看训练成果'
  }
  if (needsBreak(s)) {
    label = '收到来信'
    text = '许晴送来的假条'
    action = 'goal'
  }
  if (s.tech.rsi && !hasRoadmap(s)) {
    label = '收到来信'
    text = '第一封合并请求'
    action = 'rsi'
  }
  if (goalLesson(s)) {
    label = '创业目标'
    text = s.goalPath ? '查看下一步' : '选择长期方向'
    action = 'goal'
  }
  return `<button data-go="${action}" class="ks-note">
    <span><i></i>${label}</span><strong>${esc(text)}${icon('right', 16)}</strong>
    ${action === 'train' && p && !p.finished ? `<em><i style="width:${T.percent(p)}%"></i></em>` : ''}
  </button>`
}
function instrument(go: string, label: string, index: number, badge = '', tip = label) {
  return `<button class="ks-item" data-go="${go}" title="${tip}"><span>${!state.paper ? pixelTool(go) : object(index)}</span><b>${label}</b>${badge ? `<em>${badge}</em>` : ''}</button>`
}
function agenda(s: G.Game) {
  const me = player(s)
  const alert = !!s.life.offer || me.points.some((x, i) => x >= 34 && !me.released[i])
  return instrument('calendar', '日程', 7, alert ? '!' : '', '我的日程、人脉与同行')
}
function controls(s: G.Game) {
  const { due, delta } = G.forecast(s)
  const count = s.orders.filter((o) => !o.accepted).length
  return `<footer class="ks-foot">
    <div class="ks-pocket">${memo(s)}</div>
    <nav class="ks-dock" aria-label="经营操作">
    ${agenda(s)}
    ${instrument('rd', '研发', 1, '', '研发与科技树')}
    ${instrument('train', '训练', 2, s.project?.finished ? '!' : '', '模型训练')}
    ${instrument('rent', '算力', 3)}
    ${instrument('orders', '订单', 4, due.length ? '!' : count ? String(count) : '')}
    ${instrument('hire', '团队', 5)}
    ${instrument('api', '运营', 6)}
    </nav>
    <div class="ks-clock">
    <div class="ks-energy" role="meter" aria-label="本月剩余行动力" aria-valuemin="0" aria-valuemax="${s.capacity}" aria-valuenow="${s.ap}" title="本月剩余行动力">
      <svg aria-hidden="true" width="17" height="21" viewBox="0 0 17 21"><path d="M10 1 1 12h6L6 20l10-12h-6Z" fill="#ffda91"/></svg>
      <span style="--n:${s.capacity}"><i style="width:${(s.ap * 100) / s.capacity}%"></i></span><strong>${s.ap}<small> / ${s.capacity}</small></strong>
    </div>
    <button class="ks-end" data-go="settle">结束本月 ${icon('next', 24)}</button>
    <button class="ks-cost" data-go="finance" title="财务与融资">月底预计 <b>${G.signed(delta)}</b></button>
    </div>
  </footer>`
}
export function main(s: G.Game, sound: boolean) {
  if (state.classic)
    return (
      original(s, sound) +
      '<div class="ks-classic"><button data-go="compare">回到新版</button><button data-go="album">创业相册</button></div>'
    )
  const model = s.archive.length
    ? `<button class="ks-model" data-go="library" title="模型库">${icon('cpu', 17)} ${esc(G.modelName(s))} ${icon('right', 14)}</button>`
    : ''
  return `<main class="ks-home${state.paper ? '' : ' km-home'}">
    ${header(s, sound)}
    <div class="ks-stage">${office(s)}${model}</div>
    ${controls(s)}
    <div class="km-glow office-art ${T.scene(s)}" aria-hidden="true"></div>
  </main>`
}
// Leave the live room (including its animation phase) in place while browsing menus.
let last = ''
export function mount(root: HTMLElement, s: G.Game, sound: boolean) {
  // Guide bookkeeping has no bearing on the room or its running animations.
  const signature = JSON.stringify([state.classic, { ...s, tutorial: undefined, coaching: undefined }, sound])
  root.querySelector('.ks-home')?.classList.toggle('km-home', !state.paper)
  if (signature !== last || !root.querySelector('.ks-home,.ks-classic')) {
    root.innerHTML = main(s, sound)
    last = signature
  }
}

const art = (i: number) =>
  `<div aria-hidden="true" class="fate-pic ${i >= 6 ? 'future' : 'life'}-atlas" style="--x:${100 * (i % 2)}%;--y:${50 * Math.floor((i % 6) / 2)}%"></div>`
const paw = `<svg viewBox="0 0 48 44" width="44" height="40" fill="currentColor" aria-hidden="true"><ellipse cx="7" cy="17" rx="5" ry="7" transform="rotate(-29 7 17)"/><ellipse cx="17" cy="8" rx="5" ry="7" transform="rotate(-12 17 8)"/><ellipse cx="31" cy="8" rx="5" ry="7" transform="rotate(13 31 8)"/><ellipse cx="41" cy="18" rx="5" ry="7" transform="rotate(28 41 18)"/><path d="M24 16Q29 16 34 23C49 37 37 44 27 40Q24 39 21 40C12 44 0 37 13 24Q19 16 24 16Z"/></svg>`
export function artbook(collected: (typeof ids)[number][] = [], preview = false) {
  const open = (n: number) => preview || collected.includes(ids[n])
  const i = state.index,
    c = cards[ids[i]],
    half = +(i >= 6)
  if (!open(i)) state.zoom = false
  const chapter = half ? '世界篇' : '创始人篇'
  const other = half ? '创始人篇' : '世界篇'
  const thumbs = ids
    .map((key, n) =>
      open(n)
        ? `<button title="${cards[key].title}" aria-label="${cards[key].title}" data-go="leaf-${n}" aria-pressed="${n === i}">${art(cards[key].art)}</button>`
        : `<button class="ks-negative" data-go="leaf-${n}" aria-label="第 ${n + 1} 页，未收录" aria-pressed="${n === i}"><span>${icon('lock', 16)}</span></button>`,
    )
    .slice(half * 6, half * 6 + 6)
    .join('')
  const paperclips = '<i></i>'.repeat(5)
  const pager = `<div class="ks-pager">
       <button data-go="leaf-${i - 1}" aria-label="上一个结局">${icon('right', 20)}</button>
       <span>${G.pad(i + 1)} <b>/ ${ids.length}</b></span>
       <button data-go="leaf-${i + 1}" aria-label="下一个结局">${icon('right', 20)}</button>
     </div>`
  if (state.zoom)
    return `<article class="ks-desk ks-full" tabindex="-1" autofocus>
    <button class="ks-print" data-go="photo" aria-label="收起照片">
      <span class="ks-frame">
       ${art(c.art)}
       <span class="ks-label"><b id="dialog-title">${c.title}</b> <span>${c.line}</span></span>
      </span>
    </button>
    ${pager}
    <button class="ks-shut" aria-label="收起照片" data-go="photo">${icon('close', 21)}</button>
  </article>`
  return `<article class="ks-desk" tabindex="-1" autofocus>
   <div class="ks-cover">
    <header class="ks-book-head">
     ${bookTabs(false)}
     <div><button class="ks-compare" data-go="compare">看原版</button>
     <button class="ks-shut" aria-label="合上相册" title="合上相册" data-go="back">${icon('close', 20)}</button></div>
    </header>
    <div class="ks-pages" data-side="${half}">
    <section class="ks-left">
      <div class="ks-heading">${object(10)}<h1 id="dialog-title">${chapter}</h1><i></i><button class="ks-branch" data-go="leaf-${state.bookmarks[1 - half]}">${other} ›</button></div>
      ${
        open(i)
          ? `<figure class="ks-photo">
      <button class="ks-enlarge" aria-label="放大照片" data-go="photo">${art(c.art)}${icon('max', 18)}</button>
      <figcaption>${c.line}</figcaption>
      <div class="ks-stamp">${paw}</div>
      </figure>`
          : `<div class="ks-sealed" aria-label="未收录">
        <div class="ks-envelope"><i></i><span>${paw}</span></div>
        <div class="ks-serial">Nº　${G.pad(i + 1)}</div></div>`
      }
      ${pager}
    </section>
    <div class="ks-binding" aria-hidden="true">${paperclips}</div>
    <section class="ks-right" aria-live="polite" style="--way:${state.direction}">
      <div class="ks-inscription">
      <div class="ks-number"><span>No. ${G.pad(i + 1)}</span><i></i>${icon('spark', 20)}</div>
      ${
        open(i)
          ? `<h2>${c.title}</h2>
      <p>${c.text}</p>
      <details class="ks-hint"><summary>${icon('help', 17)} 解锁线索 ${icon('right', 14)}</summary>
        <div>${c.clue}</div></details>`
          : `<h2>尚未收录</h2>
        <div class="ks-tally"><b>${collected.length}</b> / ${ids.length}　已收集</div>
        <div class="ks-film">${ids.map((key, n) => `<i class="${collected.includes(key) ? 'found' : n === i ? 'here' : ''}"></i>`).join('')}</div>`
      }
        ${collected.length < ids.length ? `<button class="ks-peek" aria-pressed="${preview}" data-go="spoilers">${icon(preview ? 'undo' : 'album', 17)} ${preview ? '隐藏未收录结局' : '预览全部剧情'}</button>` : ''}
      </div>
      <nav class="ks-thumbs" aria-label="本篇结局">${thumbs}</nav>
    </section>
    </div>
   </div>
 </article>`
}

const bookTabs = (stories: boolean) =>
  `<nav aria-label="相册分类"><button class="ks-tag" aria-pressed="${!stories}" data-go="album">结局</button><button class="ks-tag" aria-pressed="${stories}" data-go="scraps">故事</button></nav>`

export function scrapbook(s: G.Game, index: number, live: boolean) {
  const pages = s.life.journal ?? []
  const total = pages.length,
    i = pages[index] ? index : 0,
    p = pages[i]
  const link = (to: number, label: string) =>
    `<button aria-label="${label}" data-go="scraps-${(to + total) % total}" ${total < 2 ? 'disabled' : ''}>${icon('right', 20)}</button>`
  const offset = Math.max(0, Math.min(i - 2, total - 6))
  return `<article class="ks-desk ks-scraps" tabindex="-1" autofocus><div class="ks-cover">
    <header class="ks-book-head">${bookTabs(true)}<div>
    ${live ? '<button class="ks-compare" data-go="history">行业年表</button>' : ''}
    <button class="ks-shut" aria-label="合上相册" data-go="back">${icon('close', 20)}</button></div></header>
    <div class="ks-pages" data-side="1">
      <section class="ks-left"><div class="ks-heading">${object(10)}<h1 id="dialog-title">${p ? esc(p.kind) : '创业手记'}</h1><i></i><span>${esc(s.name)}</span></div>
        <figure class="ks-photo">${photo(p?.photo ?? 7)}<figcaption>${esc(p?.line ?? (p ? dateOf(p.turn) : '面还热着，给你留了个座。'))}</figcaption><div class="ks-stamp">${paw}</div></figure>
        <div class="ks-pager">${link(i - 1, '上一则故事')}<span>${G.pad(p ? i + 1 : 0)} <b>/ ${total}</b></span>${link(i + 1, '下一则故事')}</div>
      </section>
      <div class="ks-binding" aria-hidden="true">${'<i></i>'.repeat(5)}</div>
      <section class="ks-right" aria-live="polite">
        <div class="ks-inscription"><div class="ks-number">${p ? dateOf(p.turn) : '第 1 张'}<i></i>${icon('spark', 19)}</div>
        <h2>${p ? esc(p.title) : '等你赴约'}</h2>
        ${
          p
            ? `<p>${esc(p.text)}</p><div class="ks-decision"><b>→ ${esc(p.choice)}</b><p>${esc(p.result)}</p></div>`
            : `<p>在日程里给「下班赴约」留两格，月底去吃碗面。你经历的故事和处理过的公司事件，都会留在这里。</p>${live ? '<button class="ks-branch" data-go="calendar">去安排日程 ›</button>' : ''}`
        }
        </div>
        <nav class="ks-thumbs" aria-label="本局故事">${pages
          .slice(offset, offset + 6)
          .map(
            (a, j) =>
              `<button data-go="scraps-${offset + j}" title="${esc(a.title)}" aria-pressed="${offset + j === i}">${photo(a.photo)}</button>`,
          )
          .join('')}</nav>
      </section>
    </div>
  </div></article>`
}
