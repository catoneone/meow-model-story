import type { Game } from './game.ts'
import * as T from './training.ts'
import * as B from './assessment.ts'
import { dateOf } from './history.ts'
import { esc } from './view.ts'
import { gem } from './sprites.ts'
import { history as trainingHistory } from './learning.ts'
import { tiles, names } from './cards.ts'
import { photo } from './journal.ts'
export { models } from './assessment.ts'
export const labels = ['综合', ...T.fields, '效率', '可靠']

const go = (to: string, label: string, active = false) =>
  `<button data-go="${to}" aria-pressed="${active}">${label}</button>`
const ref = (e: B.Exam) =>
  `<a href="${e.url}" rel="noreferrer" target="_blank" title="查看评测原文">${e.name} ↗</a>`
function ribbon(s: Game, view: string) {
  return `<header class="score-ribbon"><div>${gem(18)}<b>模型榜</b></div>
 <nav>${go('rank', '公开榜单', view === 'public')}${go('rank-lab', '评测室', view === 'lab')}${go('rank-vs', '内部对比', view === 'vs')}</nav>
 <button data-go="library">模型库 · ${s.archive.length} ›</button></header>`
}
function lineage(s: Game, r: T.RunRecord) {
  const t = trainingHistory(s, r)
  const amount = (v: number) => (v ? T.scaleName(Math.round(v * 10) / 10) : '—')
  const layers = [r]
  const seen = new Set([r.id])
  while (layers[0].source) {
    const m = s.archive.find((x) => x.id === layers[0].source)
    if (!m || seen.has(m.id)) break
    layers.unshift(m)
    seen.add(m.id)
  }
  const cell = (label: string, v: string) => `<span>${label}<b>${v}</b></span>`
  const methods = t.methods.map((k) => names[tiles.indexOf(k)]).filter(Boolean)
  const base = t.imported ? '开放底座' : t.transfer !== undefined ? '教师迁移' : amount(t.raw)
  return `<details class="lab-lineage"><summary>
 ${cell('总参数', T.scaleName(r.size))}${r.activated ? cell('激活', T.scaleName(r.activated)) : ''}${cell('预训练', base)}${cell('续训', amount(t.continued))}${cell('后训练', amount(t.post))}${cell('配方', T.qualityLabel(t.refinement ?? 0))}<strong>训练记录</strong></summary>
 <div class="lab-steps">${layers.map((m) => `<div><b>${esc(m.name)}</b><span>${T.scaleName(m.size)} · ${m.tokens ? T.routeName(s, m.route) : '迁移'}</span><span>${m.focus ? T.fields[m.focus - 1] : '通用'}　${amount(m.tokens)}</span></div>`).join('')}</div>
 <div class="lab-recipe">${t.transfer !== undefined ? '蒸馏知识受教师和学生容量限制' : t.imported ? '沿用开放底座的知识估计' : '有效基础语料 ' + amount(t.effective)}${methods.length ? '　·　' + methods.join('、') : ''}</div></details>`
}
function lab(s: Game, id: number) {
  const run = s.archive.find((m) => m.id === id) ?? T.current(s) ?? s.archive[0]
  if (!run)
    return `<section class="panel score-empty">${gem(19)}<h3>还没有入库的模型</h3><p>训练结束后，先给模型命名并存入模型库。</p><button class="primary" data-go="train">去训练</button></section>`
  const items = B.available(s)
  const plans = items.map((e) => B.evaluate(s, run.id, e.key, false)!)
  const pending = plans.filter((o) => !o.fresh && o.reason !== '需编程智能体')
  const hours = pending.reduce((sum, p) => sum + p.hours, 0)
  return `<section class="duel panel lab-banner"><div class="machine-select"><small>评测模型</small><label class="versus-pick"><i></i><select data-compare aria-label="评测模型">${s.archive.map((m) => `<option value="rank-lab-${m.id}" ${run.id === m.id ? 'selected' : ''}>${esc(m.name)}　${T.scaleName(m.size)}${m.id === s.currentId ? '　· 现用' : ''}</option>`).join('')}</select></label></div>
 <div><small>${T.chipName(s)} 可用算力</small><b>${T.free(s).toLocaleString('en-US')} 卡时</b></div>
 ${pending.length ? `<button class="primary" data-act="test-${run.id}-all" ${T.free(s) < hours ? 'disabled' : ''}>跑完余下 ${pending.length} 项　${hours} 卡时</button>` : '<b>本版已评完</b>'}</section>
 ${lineage(s, run)}
 <div class="lab-grid">${plans
   .map(({ e, previous, fresh, hours, preview, reason }, j) => {
     const open = fresh && previous?.published
     const old = B.result(s, plans[j].row, e, true)
     const state = open ? '已公开' : fresh ? '仅自己可见' : previous ? '版本已更新' : '未评测'
     const text = fresh && previous ? B.formatted(previous.value, e) : '—'
     const metric = fresh && previous ? B.normalized(previous.value, e) : 0
     const forecast = preview?.lead
       ? '独占第 1 · 声望 +' + Math.min(6, 100 - s.rep) + ' · 客户来函'
       : preview
         ? '预计第 ' + preview.place + ' 名' + (preview.rep < 0 ? ' · 声望 −1' : '')
         : ''
     const block = B.evaluate(s, run.id, e.key, true)!.reason
     return `<article class="panel lab-test">
    <div class="lab-hd">${gem([19, 30, 17, 21, 25, 35, 44, 47][j])}<div><h3>${ref(e)}</h3><small>${e.field} · ${e.unit}</small></div><span class="${open ? 'shared' : fresh ? 'private' : ''}">${state}</span></div>
    <p>${e.detail}</p>
    <div class="lab-mark"><strong>${text}</strong><div><i style="width:${metric}%"></i></div></div>
    <footer><small>${fresh && previous ? (open ? dateOf(previous.published!) + ' 公开' : forecast) : old ? '公开旧版 ' + B.formatted(old.value, e) : previous ? '旧版 ' + B.formatted(previous.value, e) : '需 ' + hours + ' / 可用 ' + T.free(s).toLocaleString('en-US') + ' 卡时'}</small>
    ${open ? `<button class="basic" data-go="rank-${e.key}">看榜单 ›</button>` : fresh ? `<button class="primary" data-act="share-${run.id}-${e.key}" ${block ? 'disabled' : ''}>${block || '公开成绩'}</button>` : `<button class="primary" data-act="test-${run.id}-${e.key}" ${reason ? 'disabled' : ''}>${reason || '跑评测'}${previous ? ' · ' + hours + ' 卡时' : ''}</button>`}
    </footer></article>`
   })
   .join('')}</div>
 <div class="score-note">评测使用已租用的空闲卡时。每项首次独占榜首可获客户询价，三个月内本轮融资基础报价 +10%，多项加成不叠加。</div>`
}
function comparison(s: Game, first: string, second: string, abilities: boolean) {
  const list = B.models(s)
  const a = list.find((x) => x.id === first) ?? list.find((x) => x.current) ?? list[0]
  const b = list.find((x) => x.id === second && x !== a) ?? list.find((x) => x !== a)!
  const route = (x: B.Entry, y: B.Entry, t = abilities) => `rank-vs-${x.id}-${y.id}-${+t}`
  const pick = (who: B.Entry, left: boolean) =>
    `<label class="versus-pick"><i></i><select aria-label="${left ? '对比模型甲' : '对比模型乙'}" data-compare>${list.map((x) => `<option ${x === who ? 'selected' : ''} value="${left ? route(x, x === b ? a : b) : route(x === a ? b : a, x)}">${esc(x.name)}　${esc(x.source)}</option>`).join('')}</select></label>`
  const metrics = abilities ? labels.slice(1) : B.available(s)
  const recordOf = (v: B.Entry) => {
    const r = s.archive.find((r) => r.id === B.idOf(v))
    if (v.pool !== 1 || !r) return `<div><b>${esc(v.name)}</b><span>${esc(v.source)}</span></div>`
    const t = trainingHistory(s, r)
    const base = t.imported ? '迁移' : t.transfer !== undefined ? '蒸馏' : T.scaleName(t.raw) + ' 预训练'
    const later =
      (t.continued ? ' · ' + T.scaleName(t.continued) + ' 续训' : '') +
      (t.post ? ' · ' + T.scaleName(t.post) + ' 后训练' : '')
    return `<button data-go="rank-lab-${r.id}"><b>${esc(r.name)}　${T.scaleName(r.size)} ›</b><span>${base}${later} · ${T.qualityLabel(t.refinement ?? 0)}</span></button>`
  }
  return `<div class="duel panel"><div class="duelhead"><h2>${gem(19)}对比</h2>${pick(a, true)}<strong>VS</strong>${pick(b, false)}<button class="text-link" data-go="rank-lab">去评测 ›</button></div>
 <div class="metric-bars">${metrics
   .map((e, j) => {
     const name = typeof e === 'string' ? e : e.field
     return `<div><b>${name}</b><div class="meter-pair">${[a, b]
       .map((row) => {
         const value = typeof e === 'string' ? row.values[j + 1] : B.score(s, row, e, true)
         const width = value === undefined ? 0 : typeof e === 'string' ? value : B.normalized(value, e)
         return `<span><i style="width:${width}%"></i></span><strong>${value === undefined ? '—' : typeof e === 'string' ? value : B.formatted(value, e)}</strong>`
       })
       .join('')}</div></div>`
   })
   .join('')}</div></div>
 <section class="panel score-table"><div class="strip score-tabs"><nav>${go(route(a, b, false), '实测记录', !abilities)}${go(route(a, b, true), '业务能力', abilities)}</nav><span>内部可见 · 游戏模拟</span></div>
 <div class="compare-list"><div class="compare-inputs"><b>训练记录</b>${recordOf(a)}${recordOf(b)}</div>${metrics
   .map(
     (e, j) =>
       `<div><b>${typeof e === 'string' ? e : ref(e)}</b>${[a, b]
         .map((row) => {
           if (typeof e === 'string') return '<span>' + row.values[j + 1] + '</span>'
           const mark = B.score(s, row, e, true),
             record = row.pool === 1 ? B.result(s, row, e) : undefined
           return `<span>${mark === undefined ? go('rank-lab-' + B.idOf(row), '去评测') : B.formatted(mark, e) + `<small>${record && record.stamp !== B.stamp(s, row, e) ? '旧版' : record && !record.published ? '内部' : '公开'}</small>`}</span>`
         })
         .join('')}</div>`,
   )
   .join('')}</div></section>`
}
export function bulletin(s: Game, n: B.RecordNews) {
  const run = s.archive.find((m) => m.id === n.model),
    e = B.exams.find((e) => e.key === n.key)
  if (!run || !e) return ''
  return `<article class="wire-item trophy-wire">${photo(1)}<div><small>${dateOf(n.turn)}　·　本局快讯</small><h3>${esc(run.name)} 登顶 ${e.name}</h3>
 <p>${esc(s.name)} 公布了 ${B.formatted(n.value, e)} 的成绩。${esc(n.order)}</p>
 <div class="wire-impact"><b>${n.rep ? '声望 +' + n.rep : '声望已满'}</b>${n.round < 4 ? '当轮融资基础报价 +10%，有效至 ' + dateOf(n.turn + 2) + '。' : ''}</div></div></article>`
}
export function ranking(s: Game, page: string) {
  const [, view, pool, second, kind] = page.split('-')
  const frame = (tab: string, body: string) => `<section class="scorebook">${ribbon(s, tab)}${body}</section>`
  if (view === 'lab') return frame('lab', lab(s, +pool))
  if (view === 'vs') return frame('vs', comparison(s, pool, second, kind === '1'))
  if (view === 'news' && s.trophies?.length)
    return frame(
      'public',
      `<div class="lab-news"><div class="journal-mast"><span>算力晚报</span><strong>榜首特刊</strong><small>${dateOf(s.turn)}</small></div>${bulletin(s, s.trophies[0])}<div class="buttons"><button class="basic" data-go="orders">查看客户</button><button class="basic" data-go="investors">看融资报价</button><button class="primary" data-go="rank-${s.trophies[0].key}">回到榜单</button></div></div>`,
    )
  const cols = B.available(s)
  const exam = cols.find((c) => c.key === view) ?? cols[0]
  const filter = [1, 2, 3].includes(+pool) ? +pool : 0
  const route = (e = exam, f = filter) => `rank-${e.key}-${f}`
  const list = B.models(s)
    .map((row) => ({ row, scores: cols.map((e) => B.score(s, row, e)), mark: B.score(s, row, exam) }))
    .filter((x) => x.scores.some((v) => v !== undefined))
    .sort((a, b) => (b.mark ?? -1) - (a.mark ?? -1))
  const rows = list.filter((x) => !filter || x.row.pool === filter)
  const best = cols.map((_, j) => Math.max(...list.map((x) => x.scores[j] ?? -1)))
  const first = list[0]
  const number =
    s.exams?.filter((r) => !r.published && s.exams?.find((a) => a.model === r.model && a.key === r.key) === r)
      .length ?? 0
  const vs = (row: B.Entry) =>
    'rank-vs-' + row.id + '-' + (row.id === first.row.id ? list[1]?.row.id : first.row.id)
  return frame(
    'public',
    `<section class="duel panel lab-winner">
 ${gem(18)}<div><small>${ref(exam)}　·　${exam.field}　${exam.unit}</small><h2>${esc(first.row.name)} <b>${B.formatted(first.mark!, exam)}</b></h2></div>
 <div><small>${s.archive.length ? number + ' 项成绩未公开' : '训练完成后可送测'}</small><button class="primary" data-go="rank-lab">评测自己的模型 ›</button></div></section>
 <section class="panel score-table">
 <div class="strip score-tabs"><nav>${['全部', '自研', '同行', '业界'].map((label, k) => go(route(exam, k), label + ' <strong>' + list.filter((x) => !k || x.row.pool === k).length + '</strong>', filter === k)).join('')}</nav>
 <span>公开成绩 · 游戏模拟</span></div>
 ${
   rows.length
     ? `<div class="score-body"><table style="--cols:${cols.length}"><thead><tr><th>排名　模型</th>${cols.map((e) => `<th aria-sort="${e === exam ? 'descending' : 'none'}"><button data-go="${route(e)}">${e.name === 'SWE-bench Verified' ? 'SWE Verified' : e.name}${e === exam ? ' ↓' : ''}<small>${e.field}</small></button></th>`).join('')}</tr></thead>
 <tbody>${rows
   .map(
     ({ row, scores, mark }) => `<tr class="${row.pool === 1 ? 'own' : ''}">
 <th><button data-go="${vs(row)}" title="加入内部对比"><em>${mark === undefined ? '—' : list.findIndex((x) => x.mark === mark) + 1}</em><span>${esc(row.name)}<small>${esc(row.source)}</small></span></button></th>
 ${scores.map((v, j) => `<td class="${cols[j] === exam ? 'by' : ''} ${v === best[j] ? 'topscore' : ''}">${v === undefined ? '—' : B.formatted(v, cols[j])}</td>`).join('')}</tr>`,
   )
   .join('')}</tbody></table></div>`
     : `<div class="score-empty">${filter === 1 ? '暂无公开成绩。<button class="primary" data-go="rank-lab">去评测室</button>' : '还没有同行模型上榜。<button class="basic" data-go="race">看同行</button>'}</div>`
 }
 <div class="score-note">点表头换榜，点模型名对比。横线表示该项尚未公开，筛选后保留全榜名次。</div></section>`,
  )
}
