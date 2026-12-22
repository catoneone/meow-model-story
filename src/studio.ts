import { face } from './sprites.ts'
import * as G from './game.ts'
import * as T from './training.ts'
import { icon, sprite, energy, esc } from './view.ts'
import { dateOf } from './history.ts'
import { metrics } from './content.ts'
import { names, tiles } from './cards.ts'
import type { Game } from './game.ts'
import type { Plan, Project } from './training.ts'

const num = (n: number) => (n > 0 && n < 0.01 ? '＜0.01' : String(+n.toFixed(2)))
const link = (go: string, text: string) =>
  `<button class="inline" data-go="${go}">${text}${icon('right', 14)}</button>`
const command = (id: string, text: string, disabled = false, cls = 'primary') =>
  `<button class="${cls}" data-job="${id}" ${disabled ? 'disabled' : ''}>${text}</button>`
const row = (name: string, value: string, cl = '') =>
  `<div class="line"><span>${name}</span><b class="${cl}">${value}</b></div>`
const tip = (msg: string) => `<div class="studio-tip">${icon('info', 15)}<span>${msg}</span></div>`
const stock = (s: Game) =>
  `<div class="stock"><span>${sprite('coin')}${G.compact(s.cash)}</span><button data-go="rent">${sprite('gpu')}可用 ${T.idle(s)} 张 ${T.chipName(s)}</button>${energy(s)}</div>`
export function trainingLink(s: Game) {
  const p = s.project
  return `<button class="training-link" data-go="train">${sprite('rd')}<span><strong>${p ? (p.finished ? '命名并入库' : T.reserved(s) ? T.scaleName(p.size) + ' 训练中 · ' + T.percent(p) + '%' : '训练暂停') : '新建训练'}</strong><small>${p ? (p.finished ? T.scaleName(p.tokens) + ' Token' : T.trainingCrew(s) + ' 人 · ' + T.reserved(s) + ' 张卡') : '分配模型部人力与显卡'}</small></span>${icon('right', 18)}</button>`
}
function field(
  name: keyof Plan,
  title: string,
  unit: string,
  min: number,
  max: number,
  step: number,
  value: number,
  choices: number[],
  fixed = false,
) {
  const v = `min="${min}" max="${max}" step="${step}" value="${value}" ${fixed ? 'disabled' : ''} data-param="${name}"`
  return `<section class="param">
  <div class="strip"><label for="param-${name}">${title}</label><div><input type="number" id="param-${name}" ${v} aria-label="${title}"> ${unit}</div></div>
  ${
    fixed
      ? '<p>沿用所选底座的规模</p>'
      : `<input type="range" ${v} aria-label="滑动调整${title}">
  <div class="quick">${choices
    .filter((n) => n >= min && n <= max)
    .map(
      (n) =>
        `<button data-value="${n}" data-field="${name}" aria-pressed="${n === value}">${unit[0] === 'B' ? T.scaleName(n) : n}</button>`,
    )
    .join('')}</div>`
  }
  </section>`
}
function crewPicker(s: Game, p: Plan) {
  const max = Math.max(0, T.crewLimit(s))
  const picks = [...new Set([0.5, 1, 2, 4, 8, 16, 32, 64, max])].sort((a, b) => a - b)
  const control = max
    ? field('people', '模型部人力', '人', 0.5, max, 0.5, Math.min(max, T.crewFor(s, p)), picks)
    : ''
  return (
    control +
    `<div class="strip assist"><span>模型部可分配 ${max} 人 · 研发已用 ${(s.studies ?? []).filter((j) => j.department === 1).reduce((n, j) => n + j.staff / 2, 0)} 人</span>${link('rd', '调整研发')}</div>`
  )
}
function cardPicker(s: Game, p: Plan, live = false) {
  const max = live ? Math.max(0, T.slots(s)) : T.maxCards
  const options = [
    ...new Set([0, 1, 2, 3, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, max, T.slots(s)]),
  ].sort((a, b) => a - b)
  return field('cards', '训练用卡', '张', live ? 0 : 1, max, 1, p.cards, options)
}
function quality(s: Game, stats: number[], p: Plan) {
  const previous = T.sourceModel(s, p)?.stats ?? (s.model ? s.stats : stats)
  return `<div class="run-stats">${stats
    .map((n, i) => {
      const diff = n - previous[i]
      return `<div>${metrics[i]}<strong>${n}<small class="${diff < 0 ? 'negative' : 'mint'}">${diff > 0 ? ' +' + diff : diff < 0 ? ' ' + diff : ' –'}</small></strong></div>`
    })
    .join('')}</div>`
}
function hardware(s: Game, p: Plan, done = 0) {
  const people = T.crewFor(s, p)
  p = { ...p, people }
  const e = T.estimate(s, p, done)
  const wait = Number.isFinite(e.months) ? e.months : 0
  const prospect = p.cards > T.slots(s)
  const match = T.matchCluster(s, p)
  return `<div class="time-card"><div><b>${wait || '—'}</b> 个月</div><span>${wait ? (prospect ? '扩容后预计工期' : dateOf(s.turn + wait - 1) + ' 底完成') : '等待恢复'}<small>${num(e.rate)}B Token / 月</small></span></div>
 <div class="strip crew-balance"><span>建议 ${T.crewTarget(p)} 人 · 吞吐 ${Math.round(e.crewRate * 100)}%</span><b>${T.crewError(s, p) || (prospect ? '需扩容' : `余 ${T.crewLimit(s) - people} 人 · ${(T.free(s) + (T.reserved(s) - p.cards) * G.HOURS).toLocaleString('en-US')} 卡时`)}</b></div>
 ${row(p.activated ? 'MoE · 总量 / 激活' : '稠密模型', T.scaleName(p.size) + (p.activated ? ' / ' + T.scaleName(p.activated) : ''), 'mint')}
 ${row(prospect ? '计划配置' : '训练配置', p.cards + ' × ' + G.chipName(s))}
 ${row('性能折算（对比）', T.equivalent(s, p.cards) + ' × ' + T.flagship(s), 'mint')}
 ${row(e.nodes + ' 个节点 · 并行效率', Math.round(100 * e.parallel) + '%')}
 ${e.memory < 1 ? tip('显存不足，卸载后保留 ' + Math.round(e.memory * 100) + '% 吞吐。' + e.minimum + ' 张卡可免卸载。') : ''}
 ${match > 8 ? tip(`追平 8 张 ${T.flagship(s)} 的训练速度约需 ${match} 张 ${T.chipName(s)}。`) : ''}`
}
function budget(s: Game, p: Plan) {
  const b = G.trainingBudget(s, p)
  if (!b) return p.cards > T.slots(s) ? tip('总卡数超出集群上限，请先释放卡位。') : ''
  const gap = b.balance < 0
  return `<div class="project-budget">
    ${b.paid ? row('数据准备 · 立项支付', G.money(b.paid)) : ''}
    ${row('训练卡租 · 含在整月租金中', G.compact(b.rent))}
    ${row(s.project ? '剩余项目投入' : '项目总投入', G.compact(b.cost), 'gold')}
    ${b.draw ? row('其中由训练专款支付', G.compact(b.draw), 'mint') : ''}
    ${row(gap ? '完工资金缺口' : '完工预计现金', G.compact(Math.abs(b.balance)), gap ? 'negative' : 'mint')}
    ${gap ? link('finance', '查看融资') : ''}
    <small class="footnote">按 ${b.fleet} 卡整租、工资和当前 API 收入等估算，未计扩容等待和新订单。</small>
  </div>`
}
export function previewPlan(s: Game, p: Plan) {
  const job = s.project
  if (job) {
    p = { ...p, people: T.crewFor(s, p) }
    const issue = p.cards ? T.crewError(s, p) : ''
    const disabled =
      !Number.isInteger(p.cards) || p.cards < 0 || p.cards > T.slots(s) || T.stalled(s) || !!issue
    const same = p.cards === job.cards && (!p.cards || p.people === job.people)
    const action = disabled
      ? issue || '分配不可用'
      : same
        ? '当前分配'
        : !p.cards
          ? '暂停并释放人力和显卡'
          : job.cards
            ? `调整至 ${p.people} 人 · ${p.cards} 张卡`
            : '恢复训练'
    return `${!p.cards || disabled ? tip(T.stalled(s) ? '教师数据受限。请先在专项攻关中恢复蒸馏。' : issue || '分配 0 张卡可以暂停训练，保留当前进度。') : hardware(s, p, job.done) + budget(s, p)}
   ${command('allocate', action, disabled || same, 'primary full')}`
  }
  p = { ...p, people: T.crewFor(s, p) }
  const error = T.reason(s, p)
  const valid =
    T.validExpert(p) &&
    Number.isFinite(p.size) &&
    p.size >= 0.5 &&
    p.size <= T.maxSize &&
    Number.isInteger(p.tokens) &&
    p.tokens >= 1 &&
    p.tokens <= T.maxTokens &&
    Number.isInteger(p.cards) &&
    p.cards >= 1 &&
    p.cards <= T.maxCards
  if (!valid) return tip(error)
  const limit = T.corpus(s)
  return `${hardware(s, p)}
  ${p.route <= 1 ? row('训练语料', T.qualityLabel(T.curation(s))) : ''}
  ${T.practiceBonus(s, p.route) ? row('实操 · 有效数据', '+' + T.practiceBonus(s, p.route) + '%', 'mint') : ''}
  ${p.cards >= 16 && T.practiced(s, 'pipeline') ? row('实操 · 流水线吞吐', '+3%', 'mint') : ''}
  ${row('有效数据 / 参考量', T.scaleName(Math.round(T.effective(s, p) * 10) / 10) + ' / ' + T.scaleName(T.dataTarget(p)))}
  ${p.activated && !s.tech.moe ? tip(experimentHint(s)) : ''}
  ${p.tokens > limit ? tip(p.tokens > 2 * limit ? '单次最多使用两遍语料。' + link('data', '扩充数据') : '第二遍语料只计 25% 效果，算力照常消耗。') : ''}
  <h4 class="comparison">预计业务能力 <small>${comparison(s, p)}</small></h4>
  ${quality(s, T.quality(s, p), p)}
  ${profile(T.quality(s, p)[0], T.specialty(s, p))}
  ${T.premium(s, p) ? row('发布后新签订单', '+' + T.premium(s, p) + '%', 'mint') : ''}
  ${budget(s, p)}
  ${command('launch', error || '开始训练', !!error, 'primary full')}
  ${error ? `<div class="strip">${link('rent', '算力中心')}${link(p.route >= 2 ? 'tree' : 'data', p.route >= 2 ? '科技树' : '数据工程')}</div>` : ''}
`
}
function experimentHint(s: Game) {
  const step = G.researchStep(s, 'moe')
  if (!step) return link('tree', '查看科技树')
  return '仅供试算。' + link('node-' + step, '先研发' + names[tiles.indexOf(step)])
}
function routePicker(s: Game, p: Plan) {
  const base = p.route === 0 || p.route === 1
  const method = (id: number, name: string, current = p.route === id) =>
    `<button data-go="route-${id}" aria-pressed="${current}">${name}</button>`
  const others = s.archive.length ? [4, 2, 3].filter((id) => T.routeOpen(s, id)) : []
  const primary = others.length
    ? `<div class="run-tabs">${method(0, '预训练', base)}${others.map((id) => method(id, T.routes[id].name)).join('')}</div>`
    : '<h4 class="training-title">预训练</h4>'
  const modes =
    base && s.archive.length && T.routeOpen(s, 1)
      ? `<div class="run-tabs pretrain-modes">${method(0, '从头训练')}${method(1, '中训练')}</div>`
      : ''
  return primary + modes
}
function samples(s: Game, p: Plan) {
  const examples = (expert: boolean) =>
    `<div class="sample-plans">${T.examples
      .map((e, i) =>
        !!e.activated !== expert
          ? ''
          : `<button data-go="example-${i}"><b>${T.scaleName(e.size)}</b><small>${e.activated ? T.scaleName(e.activated) + ' 激活' : T.scaleName(e.tokens) + ' Token'}</small></button>`,
      )
      .join('')}</div>`
  const advanced =
    examples(true) +
    `<div class="run-tabs arch"><button data-go="arch-0" aria-pressed="${!p.activated}">稠密</button><button data-go="arch-1" aria-pressed="${!!p.activated}">混合专家 MoE</button></div>`
  return (
    examples(false) +
    (s.tech.moe || p.activated
      ? advanced
      : `<details class="scale-preview"><summary>大集群试算</summary>${advanced}</details>`)
  )
}
function planner(s: Game, p: Plan) {
  const capacity = T.corpus(s)
  const large = !!s.tech.moe || !!p.activated || p.size > 70
  return `<div class="studio-grid">
 <section class="knobs">
   ${routePicker(s, p)}
   ${p.route ? sourcePicker(s, p) : ''}
   <p>${T.routes[p.route].desc}</p>
   ${T.focusOpen(s, p.route) ? focusPicker(p) : ''}
   ${p.route === 0 ? samples(s, p) : ''}
   ${field('size', '模型总参数', 'B', p.activated ? 14 : 0.5, T.maxSize, 0.5, p.size, large ? [1, 3, 7, 14, 32, 70, 405, 671, 1000, 1600, 2400, 2800] : [1, 3, 7, 14, 32, 70], T.constrained(p.route))}
   ${p.activated !== undefined ? field('activated', '每 Token 激活', 'B', 1, T.maxSize - 1, 1, p.activated, [8, 32, 37, 49, 95, 104], T.constrained(p.route)) : ''}
   ${field('tokens', '训练数据量', 'B Token', 1, T.maxTokens, 1, p.tokens, large ? [8, 20, 40, 140, 1000, 2000, 8000, 14800, 15500, 20000, 28000, 40000] : [8, 20, 40, 140, 1000, 2000])}
   <div class="strip assist"><span>语料库 ${T.scaleName(capacity)} · 最多 ${T.scaleName(capacity * 2)}</span>${link('data', '数据工程')}</div>
   ${crewPicker(s, p)}
   ${cardPicker(s, p)}
   <div class="strip assist"><span>可分配 ${T.slots(s)} 张 · API 占 ${s.online} 张</span>${link('rent', '调整集群')}</div>
   <p class="footnote">训练与研发共用人员和显卡，每月底同时结算。1B = 10 亿，1T = 1 万亿。</p>
 </section>
 <section class="prediction" id="estimate" aria-live="polite">${previewPlan(s, p)}</section>
 </div>`
}
function duties(s: Game, p: Project) {
  const choices = (key: 'product' | 'infra', title: string, values: string[]) =>
    `<div class="assignment"><b>${title}</b>${values.map((name, i) => command(key + '-' + i, name, false, p[key] === i ? 'selected' : '')).join('')}</div>`
  const online = !!s.online
  const infra = online
    ? choices('infra', 'Infra 部', ['训练速度 +12%', '线上容量 +25%'])
    : '<div class="strip"><b>Infra 部</b><strong class="mint">训练速度 +12%</strong></div>'
  const detail = !T.reserved(s)
    ? '训练暂停了。分配人手和卡以后，部门支援才会生效。'
    : !online
      ? '还没开通 API，我先帮林澈提速。每月多跑 12% 的训练数据，工期按整月算。'
      : p.infra
        ? `我把线上「${esc(G.modelName(s))}」的月处理上限提高了 25%。新模型按原速训练。`
        : `我帮新模型每月多训 12%。线上「${esc(G.modelName(s))}」要是接不完请求，就让我去帮它。`
  return `<h3 class="subhead">训练期间的分工</h3>
 ${choices('product', '产品部', ['推广 · 需求 +' + G.outreach(s) + '%', '查错 · 可靠性 +1'])}
 ${infra}
 <div class="fleet-chat duty-chat">${face(2)}<div><b>陈川</b><p>${detail}</p></div></div>
 <small class="footnote">推广吸引客户，查错提高新模型的可靠性。分工只在训练运行的月份生效。</small>`
}
function live(s: Game, p: Project, draft: Plan) {
  const ready = !!p.finished
  const forecast = !s.coaching && T.monthProgress(s)
  const future = { ...s, model: p.size, stats: p.stats, bias: p.bias, activeSize: p.activated }
  return `<div class="run-title"><div class="strip"><strong>${p.source ? esc(T.sourceModel(s, p)?.name ?? '') + ' → ' : ''}${T.scaleName(p.size)} · ${T.routeName(s, p.route)} · ${T.fields[(p.focus ?? 0) - 1] ?? '通用'}</strong><b>${ready ? '等待命名' : T.reserved(s) ? T.percent(p) + '%' : '已暂停'}</b></div>
 <div class="work-progress"><i style="width:${T.percent(p)}%"></i></div>
 <div class="strip"><span>${T.scaleName(+num(p.done) || 0)} / ${T.scaleName(p.tokens)} Token</span><span>已运行 ${p.months} 个月</span></div>
 ${forecast ? `<div class="strip run-month"><span>预计月底 ${forecast.next}%</span>${link('calendar', '排日程')}${link('settle', '月末结算')}</div>` : ''}</div>
 ${
   ready
     ? `<div class="name-run"><label for="model-name">${p.route ? '新版本命名' : '基础模型命名'}</label><input id="model-name" maxlength="16" autocomplete="off" value="${esc(G.proposedName(s, p))}" placeholder="输入模型名称"></div>
 <p>命名入库后，可在「模型榜 → 评测室」消耗卡时测试，成绩由你决定是否公开。</p>
 <h3 class="subhead">内部能力估计 <small>${comparison(s, p)}</small></h3>
 ${quality(s, p.stats, p)}
 ${profile(p.stats[0], p.bias)}
 ${row('每月单卡吞吐 · 百万 Token', G.service(s).throughput + ' → ' + G.service(future).throughput)}
 ${row('每月编程工具加成', '+' + T.extraActions(s) + ' → +' + T.extraActions(future))}
 ${T.points(p.stats[0], p.bias)[3] >= 60 ? row('科学 ≥ 60', '技术积累 +2', 'mint') : ''}
 ${p.activated ? row('每 Token 激活', T.scaleName(p.activated)) : ''}
 ${row('发布后新签订单', '+' + T.premium(s, p) + '%')}
 ${T.minOnline(s, p.size) > 1 ? tip('上线至少需 ' + T.minOnline(s, p.size) + ' 张卡。' + (s.online && s.online < T.minOnline(s, p.size) ? '发布时会暂停当前 API。' : '')) : ''}
 ${row('数据准备与分摊卡租', G.money(p.spend + p.paid))}
 <div class="buttons">${command('archive', '仅存入模型库', false, 'basic')}${command('publish', '命名并启用')}</div>`
     : `<div class="studio-grid"><section>
 ${duties(s, p)}
 ${crewPicker(s, draft)}
 ${cardPicker(s, draft, true)}
 <div class="strip assist"><span>最多 ${T.slots(s)} 张</span>${link('rent', '调整集群')}</div>
 </section><section class="prediction" id="estimate" aria-live="polite">${previewPlan(s, draft)}</section></div>
 <div class="strip assist"><span>已投入 ${G.money(p.spend + p.paid)}</span>${link(T.stalled(s) ? 'fix' : 'orders', T.stalled(s) ? '处理限制' : '商务订单')}${link('cancel-run', '终止训练')}</div>`
 }`
}
export function studio(s: Game, draft: Plan) {
  return (
    stock(s) +
    (s.archive.length
      ? `<div class="strip model-nav">${link('library', '模型库 · ' + s.archive.length)}<span>${s.model ? '现用　' + esc(G.modelName(s)) : '尚未启用'}</span></div>`
      : '') +
    (s.project ? live(s, s.project, draft) : planner(s, draft)) +
    `<div class="strip studio-links">${link('tree', '科技树')}${link('rd', '研发小试')}${link('finance', '财务与融资')}</div>`
  )
}
export function cancelRun(s: Game) {
  return `<p>终止将丢失已训练的 ${num(s.project!.done)}B Token 进度，已支付的费用不会退还。要保留进度，可以把训练用卡调到 0 张。</p><div class="buttons"><button class="basic" data-go="train">返回训练</button>${command('cancel', '确认终止', false, 'primary danger')}</div>`
}

const hues = ['#82f1c0', '#78c9ff', '#cba4ff', '#7be1e4', '#ffc476', '#ffa4ac']
function comparison(s: Game, p: Plan) {
  const parent = T.sourceModel(s, p)
  return parent ? '对比 ' + esc(parent.name) : s.model ? '对比现用 ' + esc(G.modelName(s)) : '首次预训练'
}
function focusPicker(p: Plan) {
  return `<div class="focus-heading">语料侧重</div><div class="focus-options" aria-label="语料侧重">${['通用', ...T.fields].map((f, i) => `<button style="--ink:${hues[i - 1] ?? '#fff3cd'}" data-go="corpus-${i}" aria-pressed="${(p.focus ?? 0) === i}" title="${T.uses[i - 1] ?? '均衡发展'}">${f}</button>`).join('')}</div>`
}
function sourcePicker(s: Game, p: Plan) {
  return `<label class="name-run">${p.route === 2 ? '教师模型' : '训练底座'}<select id="model-source">${s.archive.map((m) => `<option value="${m.id}" ${m.id === p.source ? 'selected' : ''}>${esc(m.name)} · ${T.scaleName(m.size)} · ${m.route ? T.routeName(s, m.route) : '基础模型'}${m.id === s.currentId ? ' · 现用' : ''}</option>`).join('')}</select></label>`
}
export function profile(ability: number, bias?: number[]) {
  const scores = T.points(ability, bias)
  return `<div class="specialties">${scores.map((score, i) => `<div title="${T.uses[i]}" style="--ink:${hues[i]};--value:${score}%"><span>${T.fields[i]}</span><i></i><b>${score}</b></div>`).join('')}</div>`
}
export function library(s: Game) {
  return `<div class="strip model-nav"><b>共 ${s.archive.length} 个模型</b>${link('rank-lab', '评测室')}${link('rank', '模型榜 ›')}${link('train', s.project ? '查看训练' : '新建训练')}</div>
  ${!s.archive.length ? trainingLink(s) : ''}
  <div class="weights">${s.archive
    .map((m) => {
      const active = m.id === s.currentId
      const parent = s.archive.find((x) => x.id === m.source)
      return `<article class="weight-card ${active ? 'deployed' : ''}">
      <div class="strip"><strong>${esc(m.name)}</strong><b>${T.scaleName(m.size)}${m.activated ? ' · ' + T.scaleName(m.activated) + ' 激活' : ''}</b></div>
      <small>${m.tokens ? dateOf(m.turn) : '导入权重'}　·　${parent ? esc(parent.name) + ' → ' : ''}${m.route ? T.routeName(s, m.route) : '基础模型'} · ${T.fields[(m.focus ?? 0) - 1] ?? '通用'}</small>
      ${profile(m.stats[0], m.bias)}
      <div class="strip axis">${m.stats.map((n, i) => `<span>${['综合', '效率', '可靠'][i]} <b>${n}</b></span>`).join('')}</div>
      ${m.tokens ? `<details class="run-log"><summary>训练记录</summary>${row('训练数据', T.scaleName(m.tokens) + ' Token') + row('训练周期', m.months + ' 个月') + row('数据与卡租', G.money(m.spend + m.paid), 'gold')}</details>` : ''}
      <div class="strip">${active ? '<b class="mint">● 现用</b>' : command('equip-' + m.id, '启用', false, 'basic')}${link('rank-lab-' + m.id, '跑评测')}${!s.project ? link('derive-' + m.id, '基于它训练') : ''}</div>
    </article>`
    })
    .join('')}</div>
  <details class="field-key"><summary>各项能力有什么用？</summary>
  ${T.fields.map((f, i) => row(f, T.uses[i])).join('')}
  ${row('编程工具', '每月日程 +' + T.extraActions(s), 'mint')}
  ${row('数学 ≥ 60', '强化学习收益 +15%') + row('科学 ≥ 60', '完成训练积累 +2') + row('推理效率', '单卡吞吐量') + row('可靠性 ≥ 90', 'API 未过载时每月声望 +2')}</details>`
}
