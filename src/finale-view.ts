import {
  cards,
  ids,
  personal,
  routes,
  checks,
  safeguards,
  successors,
  buyout,
  idleCards,
  type Decision,
  type Ending,
  type Route,
} from './fates.ts'
import * as G from './game.ts'
import { esc, icon } from './view.ts'
import { face, gem } from './sprites.ts'
import { dateOf } from './history.ts'

const number = (i: number) => String(i + 1).padStart(2, '0')
const art = (i: number) =>
  `<div class="fate-pic ${i >= 6 ? 'future' : 'life'}-atlas" style="--x:${100 * (i % 2)}%;--y:${50 * Math.floor((i % 6) / 2)}%"></div>`
function entry(id: Ending, known: boolean, open: boolean) {
  const c = cards[id]
  return `<button class="memory${known ? ' found' : ''}" data-go="memory-${id}" ${open ? '' : 'disabled'}>
 ${open ? art(c.art) : '<div class="unseen">' + icon('question', 30) + '</div>'}
 <div><small>${number(ids.indexOf(id))}</small><b>${open ? c.title : '尚未发现'}</b>${known ? icon('check', 16) : open ? icon('right', 14) : ''}</div></button>`
}
export function album(collected: Ending[] = [], preview = false) {
  const group = (title: string, keys: Ending[]) =>
    `<section class="shelf"><h3>${title}</h3><div>${keys.map((id) => entry(id, collected.includes(id), preview || collected.includes(id))).join('')}</div></section>`
  return `<div class="album-body"><div class="album-toolbar"><span>已收集 <b>${collected.length} / ${ids.length}</b></span><button data-go="spoilers" aria-pressed="${preview}">${preview ? '隐藏未解锁' : '预览全部剧情'} ${icon(preview ? 'undo' : 'album', 17)}</button></div>
 ${group('创始人结局', ids.slice(0, 6))}${group('世界结局', ids.slice(6))}</div>`
}
export function letter(id: Ending, s?: G.Game) {
  const c = cards[id]
  const detail = !s
    ? c.clue
    : id === 'sale'
      ? '创始团队套现 ' + G.money(buyout(s).proceeds) + '　·　持股 ' + G.shares(s) + '%'
      : id === 'handover'
        ? '接任人　' + esc(successors(s)[0]?.name || '合伙人')
        : id === 'rest'
          ? '心态　' + s.life.roster[0].skills[3] + '　·　体力　' + s.life.hp
          : c.art >= 6
            ? esc(G.modelName(s)) + '　·　安全对齐 ' + safeguards.filter(([k]) => s.tech[k]).length + ' / 5'
            : esc(s.name) + '　·　' + dateOf(s.turn)
  return `<article class="fate-letter">
 <div class="letter-image">${art(c.art)}<span>${c.art >= 6 ? '世界' : '创始人'}结局　${number(ids.indexOf(id))}</span></div>
 <h2>${c.title}</h2><p class="opening-line">${c.line}</p><p>${c.text}</p>
 <div class="recipe">${icon(s ? 'spark' : 'info', 17)}<span>${detail}</span></div></article>`
}
export function memory(id: Ending, collected: Ending[] = [], preview = false) {
  const pool = ids.filter((key) => preview || collected.includes(key))
  const index = pool.indexOf(id)
  if (index < 0) return album(collected, preview)
  const adjacent = (d: number) => pool[(index + d + pool.length) % pool.length]
  return (
    letter(id) +
    `<div class="memory-nav"><button data-go="memory-${adjacent(-1)}" ${pool.length === 1 ? 'disabled' : ''}>‹ 上一篇</button><button data-go="album">${icon('album', 18)} 图鉴</button><button data-go="memory-${adjacent(1)}" ${pool.length === 1 ? 'disabled' : ''}>下一篇 ›</button></div>`
  )
}
const headings: Record<Decision, string> = {
  rest: '卸任，先休息一阵',
  sale: '出售公司',
  handover: '把公司交给合伙人',
  win: '回天台拍合影',
  control: '让 AI 自己发布下一代',
  share: '向各地实验室开放',
  space: '把研究助手送往深空',
}
function choice(s: G.Game, d: Decision, note: string, idx: number) {
  const why = G.finishReason(s, d)
  return `<button class="fate-choice" data-go="decision-${d}" ${why ? 'disabled' : ''}>${gem(idx)}<span><b>${headings[d]}</b><small>${why || note}</small></span>${icon(why ? 'clock' : 'right', 17)}</button>`
}
export function exits(s: G.Game) {
  const mail = personal.filter((d) => !G.finishReason(s, d))
  if (!mail.length) return ''
  const letters = {
    rest: ['许晴送来的假条', '最近还好吗？', 44],
    handover: ['合伙人的来信', (successors(s)[0]?.name ?? '同事') + ' 想和你聊聊接下来的分工', 42],
    sale: ['一封收购意向书', '收到一份新的报价', 43],
    win: ['天台上的邀约', '林澈约大家一起拍张照', 47],
  } as const
  return `<div class="fate-options">${mail
    .map((d) => {
      const [title, note, art] = letters[d]
      return `<button class="fate-choice" data-go="decision-${d}">${gem(art)}<span><b>${title}</b><small>${esc(note)}</small></span>${icon('right', 17)}</button>`
    })
    .join('')}</div>`
}
function speech(who: string, line: string, n?: number) {
  return `<div class="fate-speech">${n === undefined ? gem(38) : face(n)}<p><b>${esc(who)}</b>${esc(line)}</p></div>`
}
import { protectedBy } from './fates.ts'
function shield(s: G.Game, mode?: Route) {
  return `<div class="pillars">${safeguards
    .filter(([key]) => mode !== 'share' || !['interpret', 'veto'].includes(key))
    .map(
      ([key, title]) =>
        `<button class="${protectedBy(s, key) ? 'ok' : ''}" data-go="node-${key}">${icon(protectedBy(s, key) ? 'check' : 'alert', 15)}${key === 'council' && !s.tech[key] && protectedBy(s, key) ? '递归监督' : title}</button>`,
    )
    .join('')}</div>`
}
export function path(s: G.Game) {
  if (s.tech.rsi)
    return `<button class="rsi-link" data-go="rsi">${gem(47)}<span><b>第一封合并请求</b><small>${esc(G.modelName(s))}　·　等待你的决定</small></span>${icon('right', 18)}</button>`
  return ''
}
export function proposal(s: G.Game) {
  if (!s.tech.rsi) return path(s)
  const notes = ['取消逐代人工审批', '共享本地副本与评测工具', '隔离运行，保留地球签字权']
  return `<div class="proposal"><div class="proposal-heading">${gem(47)}<div><small>RSI　/　${dateOf(s.turn)}</small><h2>第一封合并请求</h2></div></div>
 ${speech('林澈', '第一版用了六个月。它刚刚交的这一版，用了四十七分钟。', 1)}
 ${speech(G.modelName(s), '你们休息的时候，我可以自己审下一版吗？')}
 ${speech('陈川', '它把你的签名框做成了一个勾选项。默认勾上了。', 2)}
 ${shield(s)}
 <div class="fate-options">${routes.map((d, i) => choice(s, d, notes[i], [38, 42, 41][i])).join('')}</div>
 <button class="basic full" data-go="tree">先回科技树</button></div>`
}
export function confirm(s: G.Game, d: Decision) {
  const bid = buyout(s)
  const warnings: Record<Decision, string> = {
    rest: speech('许晴', '上一次睡到自然醒是什么时候？工号给你留着。要是还想干，明天的会我来开。', 0),
    handover: speech(
      successors(s)[0]?.name || '合伙人',
      '钥匙给我吧。明天的全员会，我自己上台。',
      successors(s)[0]?.face,
    ),
    sale:
      speech('许晴', '收购方把合同寄来了。签完这张，你还想回来上班吗？', 0) +
      `<div class="bid-stats">收购报价<b>${G.money(bid.price)}</b>创始团队持股<b>${G.shares(s)}%</b>团队到手<b>${G.money(bid.proceeds)}</b></div><p>按最近三个月销售回款年化的 ${bid.multiple} 倍报价，扣除剩余贷款本息。收购款归股东。</p>`,
    win: speech('林澈', '再晚一会儿烟花就放完了。你上来吗？', 1),
    control: speech(G.modelName(s), '下一代将不再等待你的逐项审批。你确定吗？'),
    share: speech('许晴', '一万份副本，一万张成绩单。它们该由谁打分？', 0),
    space: speech('陈川', '地球签一次字，它要等八年。真要保留这个按钮吗？', 2),
  }
  let condition = ''
  if (d === 'control' || d === 'share' || d === 'space') {
    const gaps = checks(s, d)
    condition =
      shield(s, d) +
      `<p class="${gaps.length ? 'negative' : 'mint'}">${d === 'space' ? '可用 ' + idleCards(s) + ' 张等效旗舰卡。所有跨界修改都要等待地球批准。' : gaps.length ? (d === 'share' ? '独立复核有缺口，助手可能学会改写自己的评分。' : s.tech.veto ? '目标可能漂移。异常时由独立电路强制停机。' : '失控风险极高。一旦它拒绝交权，你无法让它停机。') : '监督与复核已就位，人类保留对重大变更的决定权。'}</p>`
  }
  const reason = G.finishReason(s, d)
  return `<article class="proposal"><h2>${headings[d]}</h2>${warnings[d]}${condition}
 <p>${d === 'win' ? '合影后可以继续经营。' : '这项决定将结束本局。手动存档会保留。'}</p>
 <button class="primary full" data-go="final-${d}" ${reason ? 'disabled' : ''}>${reason || headings[d]}</button>
 <button class="basic full" data-go="${d === 'rest' ? 'calendar' : routes.some((r) => r === d) ? 'rsi' : 'goal'}">${d === 'rest' ? '留下来，调整日程' : '再想一想'}</button></article>`
}
