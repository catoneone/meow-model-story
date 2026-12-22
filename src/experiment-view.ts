import { labView } from './lab-view.ts'
import { hasLab } from './lab-sim.ts'
import { type Trial, judge } from './experiments.ts'
import { puzzles } from './practicals.ts'
import type { Game } from './game.ts'
import { tiles } from './cards.ts'
import { tech } from './content.ts'
import { gem } from './sprites.ts'
const action = (move: string, html: string, cls = '', checked?: boolean, disabled = false) =>
  `<button type="button" class="${cls}" data-go="try-${move}"${checked === undefined ? '' : ' aria-pressed="' + checked + '"'}${disabled ? ' disabled' : ''}>${html}</button>`
const bar = (n: number, max: number) =>
  `<span class="xp-bar"><i style="width:${Math.min(100, (100 * n) / max)}%"></i></span>`
export function experiment(s: Game, t: Trial) {
  const { key, items, marks, won } = t
  if (hasLab(key) && !t.paper) return labView(s, key)
  const p = puzzles[key]
  const [l, r, yes, no] = p.labels ?? []
  const result = judge(t)
  const offer = !s.tech[key] && !s.studies?.some((job) => job.key === key)
  const reached = s.trials?.includes(key)
  const title = tech.find((x) => x.key === key)!.name
  const chosen = marks.filter(Boolean).length
  const mode = {
    order: '按顺序点选',
    pick: '多选样本',
    pack: '预算分配',
    balance: '负载调度',
    threshold: '调整阈值',
    bin: '分类标注',
    pair: '偏好投票',
  }[p.mode]
  const report = t.checked && !won
  const head = `<header class="xp-head">${gem(tiles.indexOf(key))}<div><small>${title}</small><h3>${p.title}</h3></div>
 <b>${reached ? '✓ 已通过' : offer ? '首研八折 · 研发 +25%' : '研发加速 25%'}</b></header>`
  let work = ''
  if (p.mode === 'threshold') {
    const fp = result.fp!,
      fn = result.fn!
    const plot = items
      .map((it, i) => {
        const active = it.weight! >= t.threshold
        const missed = active !== Boolean(it.answer)
        return `<div class="${missed ? 'error' : ''} ${active ? 'on' : ''}"><b>${it.label}</b><span><i style="height:${it.weight}%"></i></span><em>${it.answer ? yes : no}</em><strong><span>${active ? l : r}</span><u>${active ? l.slice(0, 2) : r === '转人工' ? '人工' : r.slice(-2)}</u></strong></div>`
      })
      .join('')
    work = `<div class="xp-plot"><div class="xp-columns">${plot}<i class="xp-cross" style="bottom:${t.threshold}%"></i></div></div>
    <div class="xp-dial"><div>阈值 <b>${t.threshold}%</b></div><div class="xp-switch">${Array.from({ length: 11 }, (_, i) => action('level-' + 10 * i, String(i * 10), '', i * 10 === t.threshold, won)).join('')}</div></div>
    <div class="xp-live"><span>误判 <b>${fp + fn}</b> / ${items.length}</span><span>损失 <b>${result.points}</b> 分</span><span>目标 ≤ <b>${result.target}</b> 分</span></div>`
  } else {
    if (p.mode === 'pack' || p.mode === 'balance') {
      const split = p.mode === 'balance'
      const first = result.left!,
        second = split ? result.right! : result.points
      const sum = first + result.right!
      const limit = split ? sum : p.limit!
      work = `<div class="xp-meters"><div class="${first > limit ? 'warn' : ''}">${l}<b>${first}${split ? '' : ' / ' + limit}</b>${bar(first, limit)}</div><div>${r}<b>${second}${split ? '' : ' / ' + result.target}</b>${bar(second, split ? sum : result.target)}</div></div>`
    }
    if (p.mode === 'order')
      work = `<div class="xp-path">${Array.from({ length: items.length }, (_, i) => {
        const ix = marks.indexOf(i + 1)
        return `<span class="${ix < 0 ? '' : report && result.errors[ix] ? 'bad' : 'placed'}">${ix < 0 ? i + 1 : String.fromCharCode(65 + ix)}</span>`
      }).join('')}</div>`
    if (p.mode === 'bin' || p.mode === 'pair') {
      work += `<div class="xp-decisions">${items.map((it, i) => `<div class="${report && result.errors[i] ? 'bad' : ''}"><span>${it.label}</span><div>${(it.pair ?? [l, r]).map((v, j) => action('mark-' + i + '-' + (j + 1), v, '', marks[i] === j + 1, won)).join('')}</div></div>`).join('')}</div>`
    } else {
      work += `<div class="xp-chips">${items
        .map((it, i) => {
          const text =
            p.mode === 'order'
              ? String.fromCharCode(65 + i)
              : p.mode === 'balance'
                ? marks[i]
                  ? '左'
                  : '右'
                : marks[i]
                  ? '✓'
                  : '+'
          const value = it.value
            ? `<small>${l} ${it.weight}　${r} +${it.value}</small>`
            : p.mode === 'balance'
              ? `<small>负载 ${it.weight}</small>`
              : ''
          return action(
            'mark-' + i,
            `<i>${text}</i><span>${it.label}${value}</span>${p.mode === 'order' && marks[i] ? '<em>第 ' + marks[i] + ' 步</em>' : ''}`,
            report && result.errors[i] ? 'bad' : '',
            !!marks[i],
            won,
          )
        })
        .join('')}</div>`
    }
  }
  const tip =
    p.mode === 'order'
      ? '再点一次可撤回'
      : p.mode === 'balance'
        ? '点击任务切换左右两组'
        : p.mode === 'threshold'
          ? '红色表示误判'
          : p.mode === 'pick'
            ? '可反复点选'
            : p.mode === 'pack'
              ? '选中加入，再点移除'
              : chosen + ' / ' + items.length + ' 组'
  return `<section class="xp-game xp-${p.mode}">${head}
 <div class="xp-body">
 <div class="xp-label"><b>${mode}</b><span>${tip}</span></div>
 <p class="xp-task">${p.task}</p>${work}
 <div aria-live="polite">${
   won
     ? `<div class="xp-result"><strong>✓ 实验通过　研发 +25%${offer ? '　首次研发经费已打八折' : ''}</strong><p>${p.insight}</p></div>`
     : (report ? `<div class="xp-correct">${result.feedback}</div>` : '') +
       (t.hint ? `<div class="xp-hint">${p.insight}</div>` : '')
 }</div></div>
 <footer><button class="basic" data-go="node-${key}">回到技术卡</button>${t.paper ? `<button class="xp-help" data-go="experiment-${key}">实时实验</button>` : ''}${won ? action('reset', '再试一次', 'basic') + `<button class="primary" data-go="tree">打开科技树</button>` : action('hint', t.hint ? '收起原理' : '看原理', 'xp-help') + action('reset', '重排', 'xp-help') + action('check', '验证方案', 'primary', undefined, !result.ready)}</footer></section>`
}
