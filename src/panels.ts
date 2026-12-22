import { languageMenu } from './locale/index.ts'
import { handbook, glossary } from './literacy.ts'
import { hasRoadmap, roadmap, pathOptions, paths } from './roadmap.ts'
import { objective } from './objectives.ts'
import * as Finale from './finale-view.ts'
import * as Fate from './fates.ts'
import { plan as deskPlan } from './workroom.ts'
import * as L from './life-view.ts'
import { postcard } from './actors.ts'
import * as W from './world.ts'
import * as D from './departments.ts'
import { gem, face } from './sprites.ts'
import { lines, tiles, names } from './cards.ts'
import { storyPage, officeBackdrop, huddlePage } from './story.ts'
import { timeline, headlines, dateOf, turnOf, unlock } from './history.ts'
import { bulletin } from './bench.ts'
import { historyCard, photo, memories, storyTabs } from './journal.ts'
import {
  staff,
  metrics,
  plans,
  contracts,
  stages,
  regions,
  origins,
  departments,
  responses,
  tracks,
  trackSummary,
  tech,
  type Issue,
} from './content.ts'
import { sprite, icon, energy, control, esc, office, stats, logs, type Sprite, type Icon } from './view.ts'
import { tree } from './tree.ts'
import * as O from './offices.ts'
import { studio, cancelRun, trainingLink, library, profile } from './studio.ts'
import * as T from './training.ts'
import { firstCards, firstCrew, cardDay, firstDraft, firstStudy, needsStudy } from './tutorial.ts'
import * as G from './game.ts'
import * as F from './finance.ts'
import { money, signed, pad, type Game, type Action, type Ledger, type Report } from './game.ts'
import { startTrial, type Trial } from './experiments.ts'
import { hasLab } from './lab-sim.ts'
import { experiment } from './experiment-view.ts'
export type Options = {
  trial?: Trial
  practice?: boolean
  collected?: Fate.Ending[]
  preview?: boolean
  draft: T.Plan
  cards: number
  plan: number
  team: number
  track: number
  branch?: number
  setup: boolean
  sound: boolean
  motion: boolean
  saved: boolean
  checkpoint: boolean
}
const btn = (go: string, title: string, cls = 'basic', disabled = false) =>
  `<button data-go="${go}" class="${cls}"${disabled ? ' disabled' : ''}>${title}</button>`
const jump = (go: string, title: string) => btn(go, title + icon('right', 15), 'inline')
const info = (txt: string, kind: Icon = 'info') =>
  `<div class="hint ${kind}">${icon(kind, 17)}<div>${txt}</div></div>`
const chip = (txt: string, cl = 'mint') => `<span class="tag ${cl}">${txt}</span>`
const section = (title: string, end = '') => `<h3 class="subhead">${title}${end}</h3>`
const line = (label: string, value: string, c = '') =>
  `<div class="line"><span>${label}</span><b class="${c}">${value}</b></div>`
const cashLine = (label: string, amount: number) =>
  line(label, signed(amount), amount < 0 ? 'negative' : 'positive')
function bar(s: Game) {
  return `<div class="stock"><span>${sprite('coin')}${G.compact(s.cash)}</span><button data-go="rent" title="查看算力">${sprite('gpu')}${G.free(s) >= 100000 ? (G.free(s) / 10000).toFixed(1) + ' 万' : G.free(s)} 卡时</button>${energy(s)}</div>`
}
function price(a: Action) {
  return `<div class="costs">${a.cost ? '<span class="gold">' + money(a.cost) + '</span>' : ''}${a.hours ? '<span>' + a.hours + ' 卡时</span>' : ''}${a.labor ? '<span>' + departments[a.labor[0]] + ' · ' + a.labor[1] / 2 + ' 人</span>' : ''}</div>`
}
function run(s: Game, a: Action, title = a.title) {
  const reason = G.blocked(s, a)
  return `<button class="primary run" data-act="${a.id}" ${reason ? 'disabled' : ''}>${reason || title}</button>`
}

function risks(s: Game) {
  const delta = G.riskIncrease(s)
  return `<div class="risk-list"><h4>${regions[s.region].city} · 经营风险</h4>${G.riskIds(s)
    .map((id, i) => {
      const value = s.risk[i]
      const state = s.issues[id]
      const badge =
        state === 2 ? '已解决' : state !== undefined ? '待攻关' : value + '/100 · 本月 +' + delta[i]
      return `<div class="risk ${state === 2 ? 'mint' : value > 74 ? 'orange' : 'blue'}"><span>${G.riskLabels(s)[i]}</span><i><i style="width:${value}%"></i></i><small>${badge}</small></div>`
    })
    .join(
      '',
    )}<p>${s.region === 0 ? '使用编程助手和外部样本会累积风险。声望达到 ' + G.supplyReputation + ' 且在租英伟达时，集群规模和使用率会影响断供风险。' : '租用规模、团队薪酬和线上负载会累积风险。'} 达到 100 触发事件，每月最多处理一项。</p></div>`
}
function projectLink(s: Game, key: string) {
  const step = G.researchStep(s, key)
  if (!step) return jump('tree', '科技树')
  return jump('node-' + step, (step === key ? '研发' : '先学 · ') + names[tiles.indexOf(step)])
}
function recovery(s: Game) {
  const projects = G.recovery(s)
  return (
    (s.life.damage ? info('训练吞吐 −30%　' + projectLink(s, 'guard'), 'alert') : '') +
    (s.life.scandal ? info('股权融资冻结　' + projectLink(s, 'audit'), 'alert') : '') +
    risks(s) +
    info(
      '这些影响不会随时间消失。完成第一步可缓解冲击，第二步需要相应部门达到 Lv.2。' +
        jump('hire', '部门建设'),
    ) +
    G.issues(s)
      .sort((a, b) => s.issues[a]! - s.issues[b]!)
      .map((id) => {
        const x = responses[id],
          step = s.issues[id]!
        return `<article class="option branch"><h4>${x.title} ${chip(step + '/2', step === 2 ? 'mint' : 'orange')}</h4>
        <p class="${step === 2 ? 'mint' : 'orange'}">${G.effect(s, id)}</p>
        ${x.steps
          .map(([label, , , d], i) => {
            const a = projects.find((p) => p.id === 'fix-' + id + i)!
            return `<div class="strip branch-step"><div><h4>${i + 1}. ${label}</h4><p>${departments[d]} Lv.${i + 1} · ${i === 0 ? x.partial : x.result}</p>${price({ ...a, hours: 0, labor: undefined })}</div><div>${G.studyFor(s, a.id) ? '' : run(s, a, '立项')}</div></div>${allocation(s, a.id, a)}`
          })
          .join('')}</article>`
      })
      .join('') +
    (!projects.length && !W.techRisks(s)
      ? `<div class="allocation">尚未遇到长期问题。区域事件发生后，相关专项技术会出现在这里。</div>`
      : '')
  )
}
function studyTitle(key: string) {
  if (key.startsWith('fix-')) return responses[key.slice(4, -1) as Issue].steps[Number(key.slice(-1))][0]
  return names[tiles.indexOf(key)]
}
const percent = (n: number) =>
  n >= 100 ? '100%' : n > 0 && n < 0.1 ? '<0.1%' : Math.floor(n * 10) / 10 + '%'
function progressBar(s: Game, key: string, f: G.Funding) {
  const { progress, next, months, bonus, efficiency, peopleRate, tools } = G.studyEstimate(s, key, f)
  if (key === 'data' && needsStudy(s)) {
    const baseline = G.studyEstimate(s, key, { staff: f.staff, hours: firstDraft.hours })
    const compare = f.staff && f.hours !== firstDraft.hours
    return `<div class="trial-estimate" aria-live="polite">
      <div><span>月底进度</span><b>${compare ? `<small>${percent(baseline.next)} → </small>` : ''}${percent(next)}</b></div>
      <div><span>预计工期</span><b>${compare && baseline.months !== months ? `<small>${baseline.months} → </small>` : ''}${f.staff ? months + ' 个月' : '待分配'}</b></div>
      <div class="funding-rail"><i style="width:${next}%"></i>${compare ? `<em style="left:${baseline.next}%"></em>` : ''}</div>
    </div>`
  }
  const pending = G.studyFor(s, key)
  const preview = pending && (pending.staff !== f.staff || pending.hours !== f.hours)
  return `<div class="funding-summary"><b>${f.staff / 2} 人${f.hours ? '　' + f.hours + ' 卡时' : ''}</b>
   <strong>${!isFinite(months) ? '等待资源' : months === 1 ? '月底完成' : '预计 ' + months + ' 个月'}</strong></div>
   <div class="funding-rail"><i style="width:${progress}%"></i><i style="width:${next - progress}%"></i></div>
   <div class="funding-labels"><span>${percent(progress)}</span><span>人力产出 ${Math.round(peopleRate * 100)}% · 带队 ${efficiency}%${tools ? ' · 工具 +' + tools * 5 + '%' : ''}${bonus ? ' · 实验 +' + bonus + '%' : ''}</span><span>${preview ? '调整后' : '月底'} ${percent(next)}</span></div>`
}
export function fundingOf(el: HTMLElement): G.Funding {
  const n = (slot: string) =>
    el.querySelector<HTMLInputElement>('[data-budget="' + slot + '"]')?.valueAsNumber || 0
  return { staff: n('staff'), hours: n('hours') }
}
export function forecastFunding(s: Game, el: HTMLElement) {
  const holder = el.closest<HTMLElement>('[data-funding]')!
  const input = el as HTMLInputElement
  input.parentElement!.querySelector('b')!.textContent =
    input.dataset.budget === 'staff' ? input.valueAsNumber / 2 + ' 人' : input.value + ' 卡时'
  const days = holder.querySelector<HTMLElement>('[data-card-days]')
  if (days && input.dataset.budget === 'hours') {
    days.textContent = String(input.valueAsNumber / cardDay)
    holder.querySelector('[data-card-total]')!.textContent = input.value
    input.setAttribute('aria-valuetext', `${days.textContent} 天，${input.valueAsNumber} 卡时`)
  } else input.setAttribute('aria-valuetext', input.parentElement!.querySelector('b')!.textContent!)
  holder.querySelector<HTMLElement>('[data-forecast]')!.innerHTML = progressBar(
    s,
    holder.dataset.funding!,
    fundingOf(holder),
  )
}
function allocation(s: Game, key: string, a: Action) {
  const job = G.studyFor(s, key)
  const limits = G.studyLimits(s, key),
    ref = limits.ref
  if (!job && a.reason && !a.reason.includes('本月已满') && a.reason !== '算力不足') return ''
  const available = limits.staff > 0 && (!ref.hours || limits.hours > 0)
  const teaching = key === 'data' && needsStudy(s)
  const f = job?.staff
    ? job
    : job?.plan && job.plan.staff <= limits.staff && job.plan.hours <= limits.hours
      ? job.plan
      : teaching
        ? firstDraft
        : limits.defaultPlan
  const slider = (id: keyof G.Funding, label: string, v: number, max: number) => {
    const staff = id === 'staff'
    const step = teaching && !staff ? cardDay : 1
    const min = teaching && staff ? 0 : step
    const limit = teaching ? Math.min(max, firstStudy[id]) : max
    const value = staff ? v / 2 + ' 人' : v + ' 卡时'
    return `<label><span>${label}</span><input type="range" data-budget="${id}" min="${min}" max="${limit}" step="${step}" value="${v}" aria-label="${label}" aria-valuetext="${value}" ${limit === min ? 'disabled' : ''}><b>${value}</b></label>`
  }
  const state = job?.paused ? '已暂停' : job && !job.staff ? '待分配' : departments[ref.d]
  const control = job
    ? `<div class="funding-action">${!job.elapsed ? btn('withdraw-' + key, '撤回', 'quiet') : ''}${job.paused ? '' : btn('hold-' + key, '暂停', 'basic')}${available ? btn('assign-' + key, job.paused ? '恢复研发' : '保存分配', 'primary') : ''}</div>`
    : ''
  const conversion = teaching
    ? `<div class="trial-days"><span>1 张卡 × <b data-card-days>${f.hours / cardDay}</b> 天 × 24 小时</span><span>= <b data-card-total>${f.hours}</b> 卡时</span></div>`
    : ''
  const target = job?.target ? esc(s.archive.find((x) => x.id === job.target)?.name ?? '') : ''
  return `<details class="funding${teaching ? ' trial-budget' : ''}" data-funding="${key}" ${job ? 'open' : ''}>
  <summary><span class="funding-owner">${state}<b>调配</b></span>
  <div data-forecast>${progressBar(s, key, available ? f : { staff: 0, hours: 0 })}</div></summary>
  <div class="funding-setup">
  ${teaching ? `<div class="trial-team">林澈负责半个月 · 1 张卡最多跑 ${firstStudy.hours / cardDay} 天</div>` : T.reserved(s) ? `<div class="strip"><span>训练占用 ${ref.d === 1 ? T.trainingCrew(s) + ' 人 · ' : ''}${T.reserved(s)} 张卡</span>${jump('train', '调整训练')}</div>` : ''}
  ${ref.hours ? `<div class="study-pool">可用 ${(T.free(s) + (job?.hours ?? 0)).toLocaleString('en-US')} 卡时${job?.hours ? '（含已分配）' : ''} · 上限 ${(teaching ? Math.min(firstStudy.hours, limits.hours) : limits.hours).toLocaleString('en-US')}</div>` : ''}
  ${available ? slider('staff', '每月人力', f.staff, limits.staff) + conversion + (ref.hours ? slider('hours', '每月算力', f.hours, limits.hours) : '') : '<div class="strip">' + (!limits.staff ? jump('hire', departments[ref.d] + '人力不足') : jump('rent', '调整算力')) + '</div>'}
  ${teaching ? '' : `<div class="funding-foot"><small>${target ? target + '　' : ''}标准工期 ${ref.months} 个月　·　${limits.staff >= ref.n && available ? `<button class="staff-preset" data-crew="${ref.n}" title="采用推荐人数">推荐 ${ref.n / 2} 人</button>` : '推荐 ' + ref.n / 2 + ' 人'} · 可调配 ${limits.staff / 2} 人</small>${control}</div>`}
  </div></details>`
}
function studyList(s: Game, forecast = false) {
  if (!s.studies?.length) return ''
  const rows = s.studies.map((j) => {
    const status = j.paused
      ? '暂停'
      : !j.staff
        ? '缺资源'
        : percent(j.progress) + (forecast ? ' → ' + percent(G.projection(s, j).next) : '')
    return btn(j.response ? 'fix' : 'node-' + j.key, studyTitle(j.key) + ' ' + status, 'inline')
  })
  return `<div class="study-list"><b>${forecast ? '月底预计' : '在研 ' + s.studies.length}</b>${rows.join('')}</div>`
}
function corpusProfile(s: Game) {
  const projected = { ...s, tech: { ...s.tech } }
  for (const item of s.studies ?? [])
    if (!item.response && G.projection(s, item).months === 1) projected.tech[item.key] = 1
  const forecast = T.corpusProfile(projected)
  return `<div class="study-profile"><strong>语料质量<b>${Math.round(T.curation(s) * 100)}<small> / 100</small></b></strong>${T.corpusProfile(
    s,
  )
    .map(({ label, points, max, keys }, i) => {
      const done = keys.every((key) => s.tech[key])
      const next = done
        ? keys[0]
        : keys
            .filter((key) => !s.tech[key])
            .map((key) => G.researchStep(s, key))
            .find(Boolean)
      const after = forecast[i].points
      const value = after > points ? `${points} → ${after}` : `${points}/${max}`
      const content = `${label} <b>${value}</b><i><i style="width:${(100 * after) / max}%"><i style="width:${(100 * points) / Math.max(1, after)}%"></i></i></i>`
      return next
        ? `<button data-go="node-${next}" class="profile-stat" title="${studyTitle(next)}">${content}</button>`
        : `<div class="profile-stat">${content}</div>`
    })
    .join('')}</div>`
}
function qualityChip(s: Game, key: string) {
  for (const { label, factors } of T.qualityParts) {
    const factor = factors.find((f) => f.keys.includes(key))
    if (!factor) continue
    const other = factor.keys.find((k) => k !== key && !s.tech[k])
    if (other)
      return G.discovered(s, other)
        ? btn('node-' + other, studyTitle(other) + ' 联合 · ' + label + ' +' + factor.value, 'dependency')
        : chip(label + ' · 需配套技术', 'blue')
    return chip(label + ' +' + factor.value, 'mint')
  }
  return ''
}
function lab(s: Game, o: Options) {
  if (!G.trackOpen(s, o.track)) o = { ...o, track: s.model ? 2 : 0 }
  const projects = G.research(s)
  const rows = G.catalog(s).filter((row) => row.stage === o.track)
  const focus = rows.find((row) => row.id === o.branch)
  const branchTabs =
    rows.length > 1
      ? `<div class="study-tabs">${btn('branch-all', '全部', 'study-tab' + (!focus ? ' active' : ''))}${rows.map((row) => btn('branch-' + row.id, row.title + ' <b>' + row.keys.length + '</b>', 'study-tab' + (row === focus ? ' active' : ''))).join('')}</div>`
      : ''
  const keys = (focus ? [focus] : rows).flatMap((row) => row.keys)
  const pack = G.dataPack(s)
  const count = W.issueCount(s)
  const routes = tracks.map((t, i) => (i === 4 && count ? t + ' ' + count : t))
  return (
    bar(s) +
    (s.tech.rsi ? Finale.path(s) : '') +
    trainingLink(s) +
    `<div class="model-preview">
    <div>${sprite('model')}<strong>${esc(G.modelName(s))}</strong>${chip(G.modelVersion(s))}</div>
    ${stats(s)}${s.activeSize ? '<p>MoE · 每 Token 激活 ' + T.scaleName(s.activeSize) + '</p>' : ''}${s.premium ? '<p>新签订单报价 +' + s.premium + '%</p>' : ''}</div>
    <div class="tabs tracks">${routes.map((t, i) => (!G.trackOpen(s, i) ? '<button type="button" class="tab sealed-track" aria-label="尚未发现的研究方向" disabled>？？？</button>' : btn('track-' + i, t, 'tab ' + (o.track === i ? 'selected' : '') + (i === 4 && count ? ' warn' : '')))).join('')}</div>` +
    studyList(s) +
    (o.track === 5 && pack && s.tech.corpus && G.discovered(s, T.datasetPacks[s.packs ?? 0].requires)
      ? `<article class="option"><div class="strip"><h4>${pack.title} · ${G.compact(pack.cost!)}</h4>${run(s, pack, '购入授权')}</div></article>`
      : '') +
    (o.track === 4
      ? recovery(s)
      : info(
          '技术积累 <b class="mint">' +
            G.knowledge(s) +
            '</b> · 每月 +' +
            G.monthlyInsight(s) +
            '，研发与扩建模型部能加快积累。<br>' +
            (!s.model && o.track === 0
              ? '先准备分词和训练样本。启用第一个底座后，会出现更多研究方向。'
              : trackSummary[o.track]) +
            (o.track === 5
              ? `<br>语料库 <b class="mint">${T.scaleName(T.corpus(s))}</b> · 单次上限 ${T.scaleName(T.corpus(s) * 2)}，第二遍仅保留 25% 效果。`
              : o.track === 6
                ? `<br>${esc(G.modelName(s))} 每月为创始人节省 <b class="mint">${T.extraActions(s)}</b> 格时间。`
                : ''),
        ) +
        `<div class="strip lab-links">${jump('tree', '科技树')}${jump('history', '年表')}${jump('hire', '部门建设')}${jump('rent', '调整算力')}</div>` +
        (o.track === 5 ? corpusProfile(s) : '') +
        branchTabs +
        keys
          .map((key) => {
            const i = tech.findIndex((t) => t.key === key),
              t = tech[i]
            const job = G.studyFor(s, key)
            const a = projects[i]
            const prereqs = tech.filter((p) => p.key === t.requires || p.key === t.also)
            const researched = s.tech[t.key] || 0
            const release = unlock(t.key)
            const complete = researched >= t.times
            return `<article data-study="${key}" class="option rd-option${complete ? ' mastered' : job ? ' scheduled' : ''}">
      <div class="strip"><h4>${t.name} ${!complete && t.times < 99 ? chip(researched + '/' + t.times, 'violet') : ''}</h4>${complete ? '' : job ? chip(job.paused ? '已暂停' : '已投入 ' + money(job.cost), 'blue') : price({ ...a, labor: undefined, hours: 0 })}</div>
      <div class="tech-blurb">${gem(tiles.indexOf(t.key))}<div><p>${t.desc}</p><q>${lines[tiles.indexOf(t.key)]}</q></div></div>
      ${complete ? '' : allocation(s, key, a)}
      ${prereqs.length || t.dept || release ? `<div class="needs">${prereqs.map((pre) => btn('node-' + pre.key, (s.tech[pre.key] ? '✓ ' : '前置 · ') + pre.name, 'dependency ' + (s.tech[pre.key] ? 'positive' : ''))).join('')}${t.dept ? btn('hire', '模型部 Lv.' + t.dept, 'dependency ' + (s.levels[1] >= t.dept ? 'positive' : '')) : ''}${release ? btn('history', '积累 ' + G.knowledge(s) + ' / ' + G.threshold(s, t.key) + (G.known(s, t.key) ? ' · 公开研究' : ' · 自研'), 'dependency ' + (G.knowledge(s) >= G.threshold(s, t.key) ? 'positive' : '')) : ''}</div>` : ''}
      <div class="strip"><div class="tags">${complete ? chip('已掌握') : chip('积累 +' + G.gain(t.key), 'blue') + (!researched ? qualityChip(s, t.key) : '') + (job?.stats ?? a.stats!).map((d, j) => (d ? chip(metrics[j] + ' ' + (d > 0 ? '+' : '') + d, d > 0 ? 'mint' : 'orange') : '')).join('')}</div>
      <div class="trial-cta">${btn('experiment-' + key, G.experimentBoost(s, key) ? '✓ 研发 +' + G.experimentBoost(s, key) + '%' : hasLab(key) ? '▶ 实时实验' : '动手实验', 'basic trial-open')}${job || complete ? '' : run(s, a, '立项')}</div></div></article>`
          })
          .join('') +
        info(
          (s.model
            ? '每月按分配推进，完成时计入立项时的模型。当前能力上限 ' + G.limit(s, 0) + '。'
            : '先准备语料和集群，启用模型后可做权重实验。') +
            '模型部 Lv.' +
            s.levels[1] +
            '，研究预算减免 ' +
            D.tier(s.levels[1]).research +
            '%。',
        ))
  )
}
function supplyStatus(s: Game) {
  if (s.region) return ''
  const blocked = s.issues.ascend !== undefined
  const score = s.risk[2]
  const gain = G.riskIncrease(s)[2]
  const active = G.exposedToCutoff(s)
  const status = blocked
    ? '已断供'
    : !T.nvidia(s)
      ? '使用昇腾，风险暂停'
      : s.rep < G.supplyReputation
        ? '声望 ' + s.rep + ' / ' + G.supplyReputation + (score ? '　风险暂停' : '　风险未开启')
        : score + '/100　本月 +' + gain
  return `<div class="contract-risk ${score >= 75 && !blocked ? 'elevated' : ''}"><div><b>英伟达供货</b><strong>${status}</strong></div>
 ${blocked ? '<span>现有租约限昇腾集群。' + (s.issues.ascend === 2 ? '已完成原生适配。' : jump('fix', '适配进度')) + '</span>' : `${active || score ? `<div class="supply-track"><i style="width:${score}%"></i><i style="width:${Math.min(100 - score, gain)}%"></i></div>` : ''}<small>声望达到 ${G.supplyReputation} 后，英伟达租卡越多、负载越高，风险涨得越快。满 100 触发断供。</small>`}</div>`
}
function clusterEditor(s: Game, model: T.Chip, total: number) {
  const { action, wait, rent, delta } = G.clusterQuote(s, model, total)
  const choices = T.available(s)
  const unit = T.flagship(s)
  const changed = total !== s.gpu || model !== G.chipName(s)
  const detail = wait ? dateOf(s.turn + wait) + ' 交付' : '本月生效'
  const p = s.project && !s.project.finished ? s.project : undefined
  const eta = p ? T.estimate(s, p, p.done, model, p.cards).months : 0
  return `<div class="fleet-builder" data-model="${model}" data-total="${total}">
    <div class="fleet-head"><b>选择型号</b><span>单卡月租</span></div>
    <div class="fleet-models">${choices.map((key) => `<button type="button" data-pick-chip="${key}" aria-pressed="${model === key}"><b>${key}</b><small>${T.chips[key].memory} GB</small><strong>${money(G.hardware(s, 1, key))}</strong></button>`).join('')}</div>
    <div class="fleet-head"><b>集群总卡数</b><span>替换整批租约</span></div>
    <div class="fleet-counts">${T.sizes.map((n) => `<button type="button" class="km-count" aria-label="${n} 张" data-pick-size="${n}" aria-pressed="${total === n}">${n}</button>`).join('')}</div>
    <div class="km-selected"><article class="fleet-quote lease">
      <div class="fleet-head"><h4>${total} 张 ${model}</h4><b>${!changed ? '在租' : action.reason ? '无法签约' : detail}</b></div>
      <div class="fleet-figures"><div><small>总月租</small><strong>${money(rent)}</strong></div><div><small>每月变化</small><b>${signed(delta)}</b></div><div><small>折合 ${unit}</small><b>${T.equivalent(s, total, model)} 张</b></div></div>
      ${p ? `<small>在训任务保留 ${p.cards} 张卡 · 该型号下约余 ${eta} 个月</small>` : ''}
      <div class="fleet-sign"><span>${wait ? '交付前仍按原租约计费' : '本月按整批卡数计费'}</span>${run(s, action, wait ? '确认预约' : '确认调整')}</div>
    </article></div>
  </div>`
}
export function pickCluster(s: Game, button: HTMLButtonElement) {
  const editor = button.closest<HTMLElement>('.fleet-builder')
  if (!editor || s.pending) return
  const model = T.available(s).find((k) => k === (button.dataset.pickChip ?? editor.dataset.model))
  const count = Number(button.dataset.pickSize ?? editor.dataset.total)
  if (!model || !T.sizes.includes(count)) return
  const host = editor.parentElement!
  editor.outerHTML = clusterEditor(s, model, count)
  host
    .querySelector<HTMLButtonElement>(
      '.fleet-builder [' +
        (button.dataset.pickChip ? 'data-pick-chip' : 'data-pick-size') +
        '][aria-pressed=true]',
    )
    ?.focus({ preventScroll: true })
}
function firstLease(s: Game, count: number) {
  const choices = T.sizes.filter((n) => n <= G.firstFleet(s))
  const n = choices.includes(count) ? count : 2
  const { action, rent } = G.clusterQuote(s, 'A100', n)
  const months = (size: number, tokens: number) =>
    T.estimate(s, { route: 0, size, tokens, cards: firstCards(size, n), people: firstCrew(s) }).months
  const line =
    n === 2
      ? `先租两张就够开工。一张训 1B，另一张留给林澈做研发。换成 3B 得跑 ${months(3, 40)} 个月。`
      : `拨 3 张卡训 3B，预计 ${months(3, 40)} 个月。剩下 ${n - 3} 张可以做研发，闲着也要付租。`
  return `<section class="first-fleet">
    <div class="fleet-chat" aria-live="polite">${face(2)}<div><b>陈川</b><p>${line}</p></div></div>
    <div class="fleet-label"><strong>A100 · 本月现货</strong><span>在租 0 张</span></div>
    <div class="first-picks">${choices.map((k) => `<button data-go="initial-${k}" aria-pressed="${k === n}"><b>${k} 张</b><span>${G.money(G.hardware(s, k))} / 月</span></button>`).join('')}</div>
    <div class="lease-eta"><div><span>模型</span><span>训练数据</span><span>用卡 / 工期</span></div>
    ${[
      [1, 20],
      [3, 40],
      [7, 40],
    ]
      .map(
        ([size, tokens]) =>
          `<div><b>${size}B</b><span>${tokens}B Token</span><b>${firstCards(size, n)} 张 · ${months(size, tokens)} 个月</b></div>`,
      )
      .join('')}</div>
    <small>按 ${firstCrew(s)} 人训练估算，给研发留人留卡。月底按整批收租。</small>
    <button class="primary full" data-act="${action.id}" ${action.reason ? 'disabled' : ''}>签约 ${n} 张 · 月租 ${G.money(rent)}</button>
  </section>`
}
function compute(s: Game) {
  const model = G.chipName(s),
    active = T.reserved(s)
  const pending = s.pending
  const booked = pending?.chip || model
  return (
    `<div class="allocation">
    <div class="strip"><h4>${s.gpu} × ${model}</h4>${chip('当前租约', 'mint')}</div>
    <div class="supply"><span style="width:${((s.used + active * G.HOURS) / (G.HOURS * s.gpu)) * 100}%"></span><i style="width:${(s.online / s.gpu) * 100}%"></i></div>
    <div class="legend"><span>训练 ${active} 卡</span><span>线上 ${s.online} 卡</span><span>可用 ${G.free(s).toLocaleString('en-US')} 卡时</span></div>
    <div class="fleet-current">可用整卡 ${T.idle(s)} / ${s.gpu}　·　月租 ${money(G.hardware(s))}　·　性能折合 ${T.equivalent(s)} 张 ${T.flagship(s)}</div>
    </div>` +
    trainingLink(s) +
    (pending
      ? `<article class="fleet-quote booked"><div class="fleet-head"><h4>已预约 · ${pending.gpu} 张 ${booked}</h4><b>${dateOf(pending.at)} 交付</b></div>
     <p>交付前仍使用 ${s.gpu} 张 ${model}，按原租约计费。交付后整批替换，保留训练进度。</p>
     <div class="fleet-sign"><b>预计月租 ${money(G.hardware(s, pending.gpu, booked))}</b>${run(
       s,
       G.rent(s).find((a) => a.id === 'cancelGPU')!,
     )}</div></article>`
      : clusterEditor(s, model, s.gpu)) +
    supplyStatus(s) +
    info(
      '按整月租用，单卡每月 720 卡时，闲置也计费。训练、研发和线上服务占用的卡无法退租。折合卡数只用于比较性能，实际速度还受显存和并行影响。',
    )
  )
}

function orderBook(s: Game) {
  if (!s.model)
    return (
      bar(s) +
      section('还没有可演示的模型') +
      (s.archive.length ? btn('library', '从模型库启用', 'primary full') : trainingLink(s))
    )
  const intro = (follow: boolean) => {
    const scene = G.introduction(s, follow),
      action = G.showcase(s, follow)
    return `<article class="option client-story">${photo(follow ? 4 : 7)}<div>
      <small>${scene.source}</small><h4>${scene.title}</h4><p>${scene.text}</p>
      <div class="strip">${jump('library', '更换模型')}${run(s, action)}</div></div></article>`
  }
  const hours = G.staffing(s, 0)
  const prospect = G.prospect(s)
  const book = s.clients?.length
    ? `<details class="customer-book"><summary>客户簿　${s.clients.length} / ${contracts.length}</summary>
   ${s.clients.map((c) => `<div><b>${G.client(s, c.kind)}</b><small>${dateOf(c.first)} · ${esc(c.via)}</small><span>${c.completed ? '已交付 ' + c.completed + ' 单' : s.orders.some((o) => o.kind === c.kind && o.accepted) ? '履约中' : s.orders.some((o) => o.kind === c.kind) ? '洽谈中' : '已认识'}</span></div>`).join('')}</details>`
    : ''
  const team = `<div class="product-hours"><button data-go="hire">${gem(35)}<span>产品部 <b>可用 ${hours.left / 2} / ${hours.max / 2} 人</b></span></button>
    ${hours.left ? jump('stafftime', '日程支援') : btn('stafftime', '支援部门', 'basic')}
    ${(s.demo && run(s, prospect, '走访客户 · 0.25 人')) || ''}</div>`
  const all = G.orders(s)
  const list = (active: boolean) =>
    s.orders
      .map((o, i) => {
        if (o.accepted !== active) return ''
        const c = contracts[o.kind],
          a = all[i]
        const rating = G.orderSkills(s, o)
        const short = o.need.some((n, j) => n > rating[j]) || !G.qualified(s, o)
        const alternatives = G.qualifications(o)
        const options = alternatives.filter((key) => G.discovered(s, key))
        const due = o.due <= s.turn
        const pending = o.price >= 300000 ? '下月起验收' : '本月可验收'
        const phase = active
          ? due
            ? '本月到期'
            : '' + dateOf(o.due) + '截止'
          : '工期 ' + G.duration(o) + ' 个月'
        return `<article class="option contract${active ? ' live' : ''}">
      <div class="strip"><h4>${c.title}${chip(phase, active && due ? 'orange' : active ? 'mint' : 'violet')}</h4><strong class="gold amount">${money(o.price)}</strong></div>
      <p>${G.client(s, o.kind)}　${o.source ? chip(esc(o.source), 'mint') : ''} ${c.detail}</p>
      <div class="reqs">${o.need.map((v, j) => `<span class="${rating[j] >= v ? 'mint' : 'orange'}">${icon(rating[j] >= v ? 'check' : 'alert', 14)}${G.orderCriteria(o)[j]} ${rating[j]}/${v}</span>`).join('')}</div>
      ${
        options.length
          ? `<div class="needs">${options.length === 1 ? '验收技术' : '验收任选一项'} ${options
              .map((key) =>
                btn(
                  'node-' + key,
                  (s.tech[key] ? '✓ ' : '') +
                    tech
                      .find((x) => x.key === key)!
                      .name.split(' · ')
                      .at(-1)!,
                  'dependency ' + (s.tech[key] ? 'positive' : ''),
                ),
              )
              .join('')}</div>`
          : alternatives.length
            ? `<div class="needs">验收技术未解锁　${projectLink(s, alternatives[0])}</div>`
            : ''
      }<p class="terms">${active ? '已收 ' + money(G.deposit(o)) : '预付 ' + money(G.deposit(o))} · 尾款 ${money(o.price - G.deposit(o))} · 部署费 ${money(G.deployment(s, o))}<br>含交付当月，连续 6 个月支付运维费 ${money(G.maintenance(o))} / 月</p>
      <div class="strip"><div class="contract-footer">${price(a)}<span>${active ? (o.work ? '交付前需联调' : short ? jump('rd', '补足指标') : G.waiting(s, o) ? '客户测试中' : '验收就绪') : pending + (o.work ? ' · 需联调' : '')} · 声望 +${o.rep}</span></div>${run(s, a)}</div>
    </article>`
      })
      .join('')
  const current = s.orders.filter((o) => o.accepted).length
  return (
    bar(s) +
    team +
    book +
    (!s.demo ? intro(false) : s.done && !s.secondIntro ? intro(true) : '') +
    (current
      ? section('履约中 · ' + current + '/' + D.tier(s.levels[0]).contracts, jump('rd', '提升模型')) +
        list(true)
      : '') +
    (s.demo || s.orders.length
      ? section('可签约项目', `<small>累计交付 ${s.done} 单</small>`) +
        (list(false) || info('派产品部走访客户，或在模型榜公开成绩争取客户来函。', 'deal'))
      : '') +
    (s.demo || s.orders.length
      ? info(
          '最多同时进行 ' +
            D.tier(s.levels[0]).contracts +
            ' 个项目。签约收 30%，达标验收收 70% 并支付合同额 ' +
            D.tier(s.levels[0]).deployment +
            '% 的部署费。逾期退回预付款，另赔 10%，声望 −5。未签约的需求保留 3 个月。',
        )
      : '')
  )
}
function team(s: Game, o: Options) {
  const openings = o.team === 1 ? G.hire(s) : []
  if (o.team >= 3 && o.team < 6) return bar(s) + growth(s, o.team - 3)
  return (
    bar(s) +
    `<div class="tabs">${btn('departments', '部门建设', 'tab ' + (o.team === 0 ? 'selected' : ''))}${btn('candidates', '人才市场', 'tab ' + (o.team === 1 ? 'selected' : ''))}${btn('members', '团队成员 · ' + s.team.length, 'tab ' + (o.team === 2 ? 'selected' : ''))}</div>` +
    leasingLink(s) +
    line(regions[s.region].city + ' · 每月团队薪酬', money(G.payroll(s)), 'gold') +
    L.offer(s) +
    L.onboarding(s) +
    '<div class="strip">' +
    jump('circle', '关系网') +
    jump('seats', '工位图') +
    jump('calendar', '我的日程') +
    '</div>' +
    (o.team === 1
      ? (s.lease.site === 2 && s.life.hr
          ? `<div class="option"><div class="strip"><h4>HR 集中招聘</h4>${jump('lease', '扩租总部')}</div><small>每月一批，最多 10 人 · 入职起计薪</small>${departments
              .map((title, d) => {
                const { action, monthly, accepted } = G.recruiting(s, d)
                return `<div class="strip"><div><b>${title} · ${accepted.length} 人</b><p>月薪 +${G.compact(monthly)}</p></div>${run(s, action, '入职 · ' + G.compact(action.cost!))}</div>`
              })
              .join('')}</div>`
          : '') + L.candidateGrid(s)
      : '') +
    (o.team === 0
      ? org(s)
      : (o.team === 2 ? s.team : staff.map((_, i) => i).filter((i) => !s.team.includes(i)))
          .map((i) => {
            const person = W.getPerson(s, i)
            const p = staff[i] || { ...person, perk: person.school + ' · 前' + person.last },
              a = openings[i - 4]
            return `<article class="option member">
        <div class="profile">${L.profileLink(s, i)}<div><h4>${chip(p.role, 'blue')}${chip(departments[W.dept(s, i)], 'violet')}</h4>
        <p>${p.perk}</p></div></div>
        <div class="strip pay-row"><div class="pay"><span>月薪 <b>${money(G.salary(s, i))}</b></span>${a?.cost ? `<span>录用费 <b>${money(a.cost)}</b></span>` : ''}</div>${o.team === 2 ? (person.id === 0 ? jump('person-0', '我的能力') : jump('lead-' + W.dept(s, i) + '-' + person.id, s.life.leaders.includes(person.id) ? '调整带队' : '安排带队')) : run(s, a, '邀约 ' + W.offerChance(s, person) + '%')}</div></article>`
          })
          .join('') + info('点击头像查看履历，在部门建设中安排带队。招聘当月起计薪，熟人引荐能降低招聘费。'))
  )
}
function api(s: Game, o: Options) {
  if (!s.model)
    return (
      bar(s) +
      section('启用模型后开放 API') +
      (s.archive.length ? btn('library', '从模型库启用', 'primary full') : trainingLink(s))
    )
  const a = G.apiActions(s)
  const limit = T.apiSlots(s)
  const picking = s.tutorial?.launch === 'cards'
  const sim = G.service(s, o.cards, o.plan)
  const configure = a.find((x) => x.id === 'api' + o.cards + '-' + o.plan)!
  const promo = a.find((x) => x.id === 'campaign')!
  const pause = a.find((x) => x.id === 'api0-' + s.plan)!
  return (
    bar(s) +
    section(
      '模型 API',
      chip(
        s.online ? '在线 · ' + s.online + ' 张卡 · ' + plans[s.plan].name : '未上线',
        s.online ? 'mint' : 'violet',
      ),
    ) +
    (!s.launched
      ? info(
          '首次上线需要模型能力 ≥ 40、可靠性 ≥ 60。当前为 ' +
            s.stats[0] +
            ' 和 ' +
            s.stats[2] +
            '。' +
            jump('rd', '去研发'),
        )
      : '') +
    section('选择报价', `<small>每百万 Token · 输入 / 输出</small>`) +
    `<div class="plans">${plans.map((p, i) => `<button class="plan ${o.plan === i ? 'chosen' : ''}" data-go="plan-${i}"><strong>${p.name}</strong><span>${money(p.input * (s.life.waves[2] >= 0 ? 0.8 : 1))} / ${money(p.output * (s.life.waves[2] >= 0 ? 0.8 : 1))}</span><small>月增长 ${Math.round((p.growth - 1) * 100)}%</small></button>`).join('')}</div>
    ${T.minOnline(s) > 1 ? info('当前模型至少需要 ' + T.minOnline(s) + ' 张推理卡。') : ''}
    <div class="strip choose"><b>可分配 ${limit} 张${s.online ? '（含线上 ' + s.online + ' 张）' : ''}</b><select id="cards" aria-label="线上算力">${picking ? '<option value="" selected disabled>选卡数</option>' : ''}${[1, ...T.sizes].map((n) => `<option value="${n}" ${!picking && n === o.cards ? 'selected' : ''} ${n > limit ? 'disabled' : ''}>${n} 张 ${G.chipName(s)}${n > limit ? ' · 不足' : ''}</option>`).join('')}</select>${jump('rent', '调整租用')}</div>
    <div class="allocation forecast">
      ${line('预计需求 / 容量（百万 Token）', sim.wanted + ' / ' + sim.capacity, sim.overload ? 'negative' : '')}
      ${line('预计月收入', money(sim.income), 'gold')}
      ${line('扣除线上卡租金后', signed(sim.income - G.hardware(s, o.cards)), sim.income < G.hardware(s, o.cards) ? 'negative' : 'mint')}
      <p class="${sim.overload ? 'orange' : 'mint'}">${sim.overload ? '需求超过容量的 120%，下月需求 −6%，声望 −2。' : '按可服务的用量计费，本月声望 +1。'}</p>
    </div>
    <div class="strip">${price(configure)}<div class="actions">${s.online ? run(s, pause) : ''}${run(s, configure)}</div></div>` +
    section('增长运营') +
    `<article class="option"><h4>开发者推广</h4><p>基础需求 +30%，公司声望 +2。每月限一次。</p><div class="strip">${price(promo)}${run(s, promo, '推广')}</div></article>` +
    info(
      '按输入 80%、输出 20% 估算调用量。低价带来更多需求。线上算力按整月预留，配置生效后才计入结算，暂停服务会释放全部预留卡。',
    )
  )
}
const deptArt: Sprite[] = ['orders', 'rd', 'rent']
function benefits(d: number, lv: number) {
  const b = D.tier(lv)
  if (lv === 1)
    return [
      `部署费 ${b.deployment}% · 可并行 ${b.contracts} 单`,
      '研发按基础费率结算',
      '标准租金 · 并行带宽 ×1',
    ][d]
  return [
    `部署费 ${b.deployment}% · API 需求 +${b.demand}% · 可并行 ${b.contracts} 单`,
    `研发费 −${b.research}% · 技术积累 +${(lv - 1) * 3}`,
    `算力租金 −${b.rent}% · 并行带宽 ×${1 + (lv - 1) * 0.5}`,
  ][d]
}
function steps(s: Game, d: number) {
  const lv = s.levels[d]
  return `<span class="dept-steps" role="img" aria-label="等级 ${lv} / ${D.tiers.length}">${D.tiers.map((_, j) => `<i class="${j < lv ? 'built' : j === lv && s.org.work[d] !== null ? 'started' : ''}"></i>`).join('')}</span>`
}
function supportControl(s: Game, d: number) {
  const n = s.life.assist?.[d] ?? 0

  return `<div class="shift-buttons" role="group" aria-label="${departments[d]}本月支援">
    ${btn('assist-' + d + '-0', '−', 'basic', !D.canAssist(s, d, -1))}<b>${n}</b>${btn('assist-' + d + '-1', '＋', 'basic', !D.canAssist(s, d, 1))}
    </div>`
}
function deptStatus(s: Game, d: number) {
  const { person, fit, efficiency } = D.leader(s, d),
    budget = D.staffing(s, d)
  const members = D.members(s, d)
    .map((i) => W.getPerson(s, i))
    .filter((p) => p.id)
  const modes = W.modes
  const job = s.studies?.find((j) => j.department === d && !j.paused && j.staff > 0)
  const forecast = job
    ? (speed: number, management: number) => {
        const { next, months } = G.studyEstimate(s, job.key, job, speed, management)
        return `<span class="lead-forecast"><i><i style="width:${next}%"></i></i>${months === 1 ? '月底完成' : '月底 ' + percent(next)}</span>`
      }
    : undefined
  const chosen = person ?? members[0]
  const roster = members
    .map(
      (p) =>
        `<button type="button" data-pick-lead="${p.id}" aria-pressed="${p === chosen}">${face(p.face, W.visibleRank(s, p))}<span>${esc(p.name)}${p === person ? ' · 在任' : ''}</span></button>`,
    )
    .join('')
  const project = job
    ? `<div class="lead-project"><b>${studyTitle(job.key)}</b><span>当前 ${percent(job.progress)} → 月底 ${percent(G.studyEstimate(s, job.key, job).next)}</span></div>`
    : ''
  const rows = members
    .map(
      (p) => `<div class="lead-candidate" data-candidate="${p.id}" ${p === chosen ? '' : 'hidden'}>
    <div class="lead-person"><b>${esc(p.name)}</b><span class="work-style" title="${W.personalities[p.pref].line}">${W.personalities[p.pref].name}</span><small>专业 ${p.skills[0]}　管理 ${p.skills[1]}　信任 ${p.trust}</small></div>
    ${project}${L.managementOptions(s, p, forecast)}</div>`,
    )
    .join('')
  const reclaim = G.initiative(s, 'reclaim-' + d)?.reason
  return `<details class="lead-panel" data-lead="${d}"><summary>
 <span class="lead-label">负责人 <b>${person ? esc(person.name) : '创始人兼管'}</b>${person ? '　' + modes[s.life.mode[person.field]] + ' · 契合 ' + fit + '%' : ''}${W.supported(s, d) ? ' · 亲自带队中' : ''}　研发 ${efficiency}%</span>
 <strong>${person ? '调整' : '安排负责人'} <i></i></strong></summary>
 <div class="lead-picker">
 ${
   rows
     ? `<div class="lead-roster">${roster}</div>${rows}
 <div class="lead-tip">负责人管理能力越强，大团队协作损耗越小。</div>`
     : btn('candidates', '招聘本部门成员')
 }
 <div class="lead-support"><div><b>${W.supported(s, d) ? '亲自带队中' : '本月支援'} · 剩余 ${s.ap} 格</b><small>${origins[s.origin].role}　研发 ${D.leader(s, d, false).efficiency}% → ${D.leader(s, d, true).efficiency}%</small></div>
 <div>${supportControl(s, d)}</div></div>
 ${person ? `<button class="inline" data-act="reclaim-${d}" ${reclaim ? 'disabled' : ''}>${reclaim || '改由我兼管'}</button>` : ''}
 </div></details>
 <div class="dept-status"><span>本月可用 <b>${budget.left / 2} / ${budget.max / 2} 人</b></span><span>研发效率 ${efficiency}%</span></div>`
}
const countText = (label: string, value: number) =>
  label === '训练量'
    ? T.scaleName(value)
    : value.toLocaleString('en-US') + (label === '负责人契合度' ? '%' : '')
type Need = ReturnType<typeof D.criteria>[number]
const needText = (check: Need) =>
  countText(check.label, check.have) + ' / ' + countText(check.label, check.need)
const workBar = (p: NonNullable<ReturnType<typeof D.plan>>) =>
  `<div class="dept-bar" role="progressbar" aria-label="建设进度" aria-valuenow="${p.progress ?? 0}" aria-valuemin="0" aria-valuemax="${p.next.hours}"><i style="width:${(100 * (p.progress ?? 0)) / p.next.hours}%"></i><b style="width:${(100 * p.rate) / p.next.hours}%"></b></div>`
function org(s: Game) {
  return (
    (G.trackOpen(s, 6)
      ? info(`自研编程工具 · 下月日程 +${T.extraActions(s)} ${jump('harness', '研发 Harness')}`)
      : '') +
    departments
      .map((name, d) => {
        const lv = s.levels[d],
          p = D.plan(s, d)
        const people = D.members(s, d).map((i) => esc(W.getPerson(s, i).name))
        const active = p && p.progress !== null
        const preview = !p
          ? ''
          : active
            ? (p.missing?.reason || (!p.rate ? '全员已分配' : '预计 ' + p.months + ' 个月')) +
              ' · ' +
              p.progress! / 2 +
              ' / ' +
              p.next.hours / 2 +
              ' 人月'
            : p.missing
              ? p.missing.label + ' ' + needText(p.missing)
              : G.compact(p.next.cost) + ' · ' + (p.months ? '约 ' + p.months + ' 个月' : '即时')
        return `<article class="option dept">
  <div class="strip"><div class="profile">${sprite(deptArt[d])}<div><h4>${name}${chip('Lv.' + lv)}${steps(s, d)}</h4><p>成员 ${people.length} 人　${people.slice(0, 3).join(' · ')}${people.length > 3 ? ' 等' : ''}</p></div></div>
   ${btn('growth-' + d, (active ? '建设进度' : p ? '建设规划' : '建设历程') + icon('right', 15), 'basic dept-open')}</div>
  <p>${benefits(d, lv)}</p>
  ${deptStatus(s, d)}
  ${p ? `<div class="dept-next"><strong>Lv.${p.target}　${p.name}</strong><span>${preview}</span></div>${active ? workBar(p) : ''}` : ''}
  </article>`
      })
      .join('')
  )
}
function growth(s: Game, d: number) {
  const lv = s.levels[d],
    p = D.plan(s, d),
    a = D.upgrade(s)[d]
  const active = p && p.progress !== null
  const heading = `<div class="dept-heading"><h3>${departments[d]}${chip('Lv.' + lv)}${steps(s, d)}</h3>${jump('departments', '返回部门')}</div>`
  const needs =
    p?.checks
      .map(
        (c) => `<button data-go="${c.go}" class="dept-need ${c.have >= c.need ? 'met' : ''}">
 <span>${icon(c.have >= c.need ? 'check' : 'clock', 15)} ${c.label}</span><strong>${needText(c)}${icon('right', 14)}</strong></button>`,
      )
      .join('') || ''
  const history = `<table class="dept-chart"><thead><tr><th>建设项目</th><th>人数</th><th>${['交付 + 运营', '训练量', '已用卡时'][d]}</th><th>人月</th><th>预算</th></tr></thead><tbody>${D.tiers
    .map((t, i) => {
      const done = i < lv
      const evidence = [t.delivery, T.scaleName(t.tokens), t.gpu.toLocaleString('en-US')][d]
      return `<tr class="${done ? 'past' : i === lv ? 'upcoming' : ''}"><th><span>${done ? icon('check', 14) : i + 1}</span>${D.names[d][i]}</th><td>${t.staff}</td><td>${i < 2 ? '—' : evidence}</td><td>${t.hours / 2 || '—'}</td><td>${G.compact(t.cost)}</td></tr>`
    })
    .join('')}</tbody></table>`
  const detail = [
    `累计交付 ${s.done} 单，API 稳定运营 ${s.org.stableMonths} 个月。${jump('api', '运营')}`,
    '累计已完成的训练量，含预训练和后训练。',
    '月底累计训练、研发、交付与线上服务占用的卡时。空闲卡不计入。',
  ][d]
  return `<div class="dept-plan" data-dept="${d}">${heading}
 <div class="option dept-invest">
 ${
   p
     ? `<div class="strip"><h4>Lv.${p.target}　${p.name}</h4><strong class="gold">${active ? '已投入 ' : ''}${G.money(p.next.cost)}</strong></div>
 <p>${benefits(d, p.target)}</p><div class="dept-needs">${needs}</div>
 ${active ? workBar(p) : ''}
 <div class="dept-commit"><span>${active ? '已建 ' + p.progress! / 2 + ' / ' + p.next.hours / 2 + ' 人月' : p.next.hours ? p.next.hours / 2 + ' 人月' : '即时生效'}${p.months ? ' · 预计 ' + p.months + ' 个月' : ''}</span>
 ${
   active
     ? `<b>${p.missing ? '暂停 · ' + p.missing.reason : '本月底 +' + p.rate / 2 + ' 人月'}</b>`
     : run(s, a, '投资建设')
 }</div>`
     : `<h4>${D.names[d][lv - 1]} · 已建成</h4><p>${benefits(d, lv)}</p>`
 }
 ${deptStatus(s, d)}</div>
 <div class="dept-summary">${detail}</div>
 ${history}
 <div class="dept-summary">月底由本部门空闲成员推进。Lv.5 起需要负责人，Lv.6 起契合度须达 70%。</div>
 </div>`
}
const entryRows = (list: Ledger[]) => list.map((e) => cashLine(e.label, e.amount)).join('')
function balance(s: Game) {
  const { api, fees, delta, bonus, draw } = G.forecast(s)
  return `<div class="allocation forecast">
    ${line('当前资金', money(s.cash), 'gold')}
    ${s.online ? cashLine('API 预计收入', api.income) : ''}${draw ? cashLine('训练专款转入', draw) : ''}
    ${cashLine('团队薪酬', -G.payroll(s))}${cashLine(G.chipName(s) + ' 租金', -G.hardware(s))}
    ${G.upkeep(s) ? cashLine('运维 · ' + s.support.length + ' 个项目', -G.upkeep(s)) : ''}${cashLine('办公室月租', -O.rent(s))}${fees ? cashLine('逾期预赔付', -fees) : ''}
    ${s.debt ? cashLine('过桥贷款本息', -G.payment(s)) : ''}
    ${bonus ? cashLine('预计里程碑奖励', bonus) : ''}${line('预计月底余额', money(s.cash + delta), s.cash + delta >= 0 ? 'mint' : 'negative')}
  </div>`
}
function investorList(s: Game) {
  const closed = s.round >= G.rounds.length
  return (
    '<div class="vc-list">' +
    F.investors
      .map((v, i) => {
        const c = F.contact(s, i),
          q = F.terms(s, i),
          via = F.intro(s, i),
          ready = !q.reason
        const invested = s.deals?.filter((d) => d.investor === i).reduce((sum, d) => sum + d.amount, 0) ?? 0
        const tag = closed
          ? invested
            ? `<b>${G.compact(invested)}</b><small>累计投资</small>`
            : '<small>未参投</small>'
          : `<b>${G.compact(q.amount)}</b><small>${ready ? (q.followOn ? '可跟投' : '可签约') : !via ? '待引荐' : c.round === s.round ? '已见面' : q.followOn ? '待达标' : '可约谈'} · ${q.dilution}%</small>`
        return `<button data-meetable="${!F.meetingReason(s, i)}" class="vc-row ${ready ? 'ready' : ''}" data-go="vc-${i}">${face(v.face)}
  <div><h4>${v.name} <small>${v.firms[s.region]}</small></h4>
  <div class="vc-route">${v.focus} · ${c.last > 0 ? '信任 ' + c.trust : via || v.intro}</div>
  <i class="vc-trust"><i style="width:${c.trust}%"></i></i></div>
  <div class="vc-tag">${tag}</div>${icon('right', 14)}</button>`
      })
      .join('') +
    '</div>'
  )
}
function investor(s: Game, id: number) {
  const v = F.investors[id],
    c = F.contact(s, id),
    q = F.terms(s, id),
    a = G.fund(s, q.lab, id)
  const reason = G.blocked(s, a),
    met = c.round === s.round
  const contact = F.intro(s, id)
  const profile = `<div class="vc-portrait">${face(v.face)}<div><h4>${v.name} · ${v.firms[s.region]}</h4><span>${v.focus}　${contact || v.intro}</span></div>${chip('信任 ' + c.trust, 'mint')}</div>`
  const past =
    s.deals
      ?.filter((d) => d.investor === id && d.promise)
      .map((d) => commitment(d))
      .join('') ?? ''
  if (s.round >= G.rounds.length)
    return profile + past + info(c.memory || '四轮融资已完成。') + btn('finance', '返回财务', 'basic full')
  const card = `<article class="offer-card ${q.lab ? 'lab' : ''}">
  <div class="strip"><h4>${G.rounds[s.round]} · ${q.name}</h4><strong class="gold">${G.compact(q.amount)}</strong></div>
  <div class="offer-terms"><div>本轮出让<b>${q.dilution}%</b></div><div>投后持股<b class="${q.after < 50 ? 'orange' : 'mint'}">${q.after}%</b></div><div>投后估值<b>${G.compact(q.valuation)}</b></div></div>
  <div class="offer-tests">${q.checks.map((x) => `<span class="${x.ok ? 'mint' : ''}">${x.ok ? '✓' : '○'} ${x.label}</span>`).join('')}</div>
  ${q.goal ? '<p class="orange">签约承诺 · ' + dateOf(q.goal.due) + ' 前' + q.goal.label + '。失约信任 −30，声望 −6。</p>' : ''}
  <div class="strip"><div class="offer-links">${price(a)}${[jump('orders', '看订单'), jump('train', '试算训练'), jump('rent', '看集群'), jump('api', '看运营')][id]}</div><button class="primary run" data-act="${a.id}" ${reason ? 'disabled' : ''}>${reason ? (q.checks.some((x) => !x.ok) ? '待达标' : reason) : '签约到账'}</button></div></article>`
  const dialog = `<blockquote class="vc-story">${c.memory ?? '「' + v.quote + '」'}</blockquote>`
  const scene =
    section(met ? '再次约谈' : '约谈', chip('每月外出一次', 'blue')) +
    (F.meetingReason(s, id)
      ? info(F.meetingReason(s, id))
      : dialog +
        [false, true]
          .map((bold) => {
            const opt = G.meetInvestor(s, id, bold),
              offered = F.terms(s, id, bold),
              locked = G.blocked(s, opt)
            return `<button class="vc-choice" data-act="${opt.id}" ${locked ? 'disabled' : ''}><b>${bold ? v.bold : v.safe}</b>
   <span>${locked || '信任 ' + c.trust + ' → ' + offered.trust + '　预计 ' + G.compact(offered.amount) + ' · 出让 ' + offered.dilution + '%'}</span>
   <small>${offered.goal ? '签约后须在 ' + dateOf(offered.goal.due) + ' 底前' + offered.goal.label : '不附业绩承诺'}</small></button>`
          })
          .join(''))
  return (
    profile +
    past +
    (c.memory && F.meetingReason(s, id) ? dialog : '') +
    (met || !reason ? card + scene : scene + card) +
    '<div class="buttons">' +
    btn('finance', '其他投资人') +
    btn('visits', '外出行程') +
    '</div>'
  )
}
function commitment(d: F.Deal) {
  const p = d.promise!
  return `<button class="commitment" data-go="vc-${d.investor}"><b class="${p.result === 'kept' ? 'mint' : 'orange'}">${F.investors[d.investor!].name} · ${p.result === 'kept' ? '已兑现' : p.result === 'missed' ? '已失约' : dateOf(p.due) + ' 底前'}</b><span>${p.label}</span></button>`
}
function costs(s: Game) {
  const unit = regions[s.region].rate
  return `<div class="cost-ref">
  <div class="strip"><h4>预训练算力参考</h4>${s.turn >= turnOf('2023-07-18') ? '<a href="https://huggingface.co/meta-llama/Llama-2-7b/blob/main/README.md" target="_blank" rel="noreferrer">Llama 2 ↗</a>' : ''}</div>
  ${F.benchmarks.map((b) => `<div class="ref-row"><b>${b.size}B</b><span>${b.hours.toLocaleString('en-US')} 卡时</span><strong>${G.compact(b.hours * unit)}</strong></div>`).join('')}
  <small>2T Token · A100 开局价 ${money(unit)} / 卡时。只含单次预训练算力，数据、试验和团队另计。</small>
  </div>`
}
function finance(s: Game) {
  const runway = G.runway(s)
  const capital = G.capital(s)
  const grant = capital.find((a) => a.id === 'grant')!,
    bridge = capital.find((a) => a.id === 'bridge')!
  const next = s.round < G.rounds.length
  return (
    '<div class="fund-layout"><section>' +
    section(
      dateOf(s.turn) + ' · 现金流',
      chip(
        !Number.isFinite(runway) ? '运营自给' : '约 ' + runway.toFixed(1) + ' 个月',
        runway < 3 ? 'orange' : 'mint',
      ),
    ) +
    balance(s) +
    jump('lease', '办公室租赁') +
    (s.backing
      ? `<div class="backing">${line('训练专款余额', G.compact(s.backing), 'mint')}<small>自动转入数据准备费和在训卡租。闲置卡、API 和工资仍付现金。</small></div>`
      : '') +
    '<p class="money-note">按当前固定支出、运维、在训专款与 API 收入估算可用月数，未计待收尾款。</p>' +
    costs(s) +
    '</section><section>' +
    section('股权融资', chip('创始团队持股 ' + G.shares(s) + '%', 'blue')) +
    `<div class="rounds">${G.rounds.map((r, i) => `<span class="${i < s.round ? 'mint' : i === s.round ? 'gold' : ''}">${i < s.round ? '✓ ' : ''}${r}</span>`).join(icon('right', 14))}</div>` +
    (s.life.scandal ? info('融资冻结　' + projectLink(s, 'audit'), 'alert') : '') +
    (next
      ? '<div class="strip pitch-line"><span>选一位约谈 · 每轮可签一份</span>' +
        jump('visits', '外出行程') +
        '</div>' +
        investorList(s)
      : info('四轮融资已完成。', 'check')) +
    (s.deals
      ?.filter((d) => d.promise)
      .map(commitment)
      .join('') ?? '') +
    (s.deals?.length
      ? '<div class="deal-record">' +
        s.deals
          .map((d) =>
            line(
              G.rounds[d.round] +
                ' · ' +
                (d.investor !== undefined ? F.investors[d.investor].name : d.lab ? '基座' : '业务') +
                ' · 出让 ' +
                d.dilution +
                '%',
              G.compact(d.amount),
              'gold',
            ),
          )
          .join('') +
        '</div>'
      : '') +
    '</section></div>' +
    section('非股权资金') +
    `<article class="option"><div class="strip"><h4>研发资助 · ${money(350000)}</h4>${run(s, grant, '申请资助')}</div><p>完成首次训练并达到 18 点技术积累后可申请一次，无需偿还。</p></article>
    <article class="option"><div class="strip"><h4>过桥贷款 · ${money(600000)}</h4>${run(s, bridge, '确认借款')}</div><p>${s.debt ? '剩余 ' + s.debt + ' 期，共 ' + money(s.debt * G.payment(s)) + '。' : '交付首单后可借。自借款当月末起，每期本金 ' + money(100000) + '、利息 ' + money(6000) + '，6 期共还 ' + money(636000) + '。'}本金不计入经营盈余，利息计入支出。</p></article>` +
    (s.ledger.length ? section('本月已发生') + entryRows(s.ledger) : '') +
    (s.reports.length
      ? section('历史月报') +
        s.reports
          .slice()
          .reverse()
          .map((r) =>
            btn(
              'report-' + r.turn,
              dateOf(r.turn) + ' · ' + signed(r.profit) + icon('right', 16),
              'history-link',
            ),
          )
          .join('')
      : '')
  )
}
function trainingStrip(s: Game) {
  const forecast = T.monthProgress(s)
  if (!forecast) return ''
  const { now, next, months } = forecast
  return `<button class="aim-training" data-go="train">
 <b>${T.scaleName(s.project!.size)} · ${T.routeName(s, s.project!.route)}</b><span>${months === 1 ? '预计月底完成' : '预计还需 ' + months + ' 个月'}</span>
 <i><i style="width:${next}%"></i><i style="width:${now}%"></i></i>
 <span>当前 ${now}%</span><span>预计月底 ${next}%</span>
 </button>`
}
function goalBoard(s: Game, letters: string) {
  const r = roadmap(s)
  const [, name, art] = paths[r.path]
  const tabs = pathOptions(s)
    .map((k) => `<button data-go="path-${k}" aria-pressed="${r.path === k}">${paths[k][0]}</button>`)
    .join('')
  const task = objective(s)
  const pending = r.steps.filter((x) => !x.done && x.page !== 'letters')
  const past = [
    ...new Set([
      '训练并启用首个模型',
      '向客户演示',
      ...tech.filter((t) => s.tech[t.key]).map((t) => '研发 · ' + t.name),
      ...stages.slice(0, s.stage).map((g) => g.title),
      ...r.past,
    ]),
  ]
  const actions = [...(r.urgent ? [r.urgent] : []), ...pending, ...r.steps.filter((x) => x.done)]
  const steps = actions
    .map((x) => {
      const active = x === r.next
      if (r.focus && x.page === 'node-' + r.focus) {
        const job = G.studyFor(s, r.focus)
        const end = job ? G.projection(s, job).next : 0
        return `<div class="aim-research">
          <button class="aim-row aim-tech ${active ? 'next' : ''}" data-go="${x.page}">
            ${gem(tiles.indexOf(r.focus))}
            <b>${esc(x.title)}</b>
            <span>${job && job.staff && !job.paused ? `<meter aria-label="月底预计进度" max="100" value="${end}"></meter>` : ''}${esc(x.info)}</span>
          </button>
          <button class="aim-atlas" data-go="tree" aria-label="在科技树中定位${esc(studyTitle(r.focus))}">${icon('spark', 16)}科技树</button>
        </div>`
      }
      const inner = `<i>${icon(x.done ? 'check' : active ? 'spark' : 'right', 15)}</i><b>${esc(x.title)}</b><span>${esc(x.info)}</span>`
      return x.done
        ? `<div class="aim-row met">${inner}</div>`
        : `<button class="aim-row ${active ? 'next' : ''}" data-go="${x.page}">${inner}</button>`
    })
    .join('')
  return `<div class="aim-board">
    <div class="aim-switch" role="group" aria-label="选择长期方向">${tabs}</div>
    <header class="aim-banner">${sprite(art)}<div><small>长期目标</small><h3>${name}</h3>
      <div class="aim-trail" aria-label="当前里程碑 ${r.index + 1} / ${r.total}">${Array.from({ length: r.total }, (_, i) => `<i class="${i === r.index ? 'here' : r.completed[i] ? 'passed' : ''}"></i>`).join('')}</div>
    </div></header>
    ${letters ? `<div class="aim-mail">${section('收到的来信') + letters}</div>` : ''}
    <div class="aim-section"><small>当前里程碑</small><h3>${esc(r.stage)}</h3>${r.hint ? `<p>${esc(r.hint)}</p>` : ''}</div>
    ${trainingStrip(s)}
    ${steps ? `<div class="aim-list">${steps}</div>` : ''}
    ${task.reward ? `<button class="aim-bonus" data-go="${task.page}">${sprite('chest')}<span><small>下一笔奖金</small><b>${esc(task.title)}</b></span><strong>+${money(task.reward)}</strong></button>` : ''}
    <details class="goal-past"><summary>已完成 · ${past.length}</summary>${past
      .reverse()
      .map((t) => `<div>${icon('check', 16)}${esc(t)}</div>`)
      .join('')}</details>
    <div class="strip goal-links">${jump('log', '经营日志')}${jump('album', '创业相册')}</div>
  </div>`
}
function goals(s: Game) {
  const task = objective(s)
  const [done, target] = task.progress ?? [0, 0]
  const percent = target ? Math.min(100, (100 * done) / target) : 0
  const letters = Finale.path(s) + Finale.exits(s)
  if (hasRoadmap(s)) return goalBoard(s, letters)
  const past = [
    ...(s.archive.length || s.model ? ['训练基础模型'] : []),
    ...(s.model ? ['启用首个模型'] : []),
    ...(s.demo ? ['向首位客户演示'] : []),
    ...stages.slice(0, s.stage).map((g) => g.title),
  ]
  return (
    section('当前目标', chip(dateOf(s.turn), 'blue')) +
    `<article class="option goal-task">
      <div class="goal-caption">${sprite(task.art)}<div><h4>${esc(task.title)}</h4><p>${esc(task.detail)}</p></div></div>
      ${target ? `<div class="goal-meter"><i><i style="width:${percent}%"></i></i><b>${target === 100 ? done + '%' : done + ' / ' + target}</b></div>` : ''}
      <div class="strip">${task.reward ? `<span class="goal-reward">${sprite('chest')}+${money(task.reward)}</span>` : ''}
      ${btn(task.page, task.action + icon('right', 16), 'primary')}</div>
    </article>` +
    (letters ? section('收到的来信') + letters : '') +
    (past.length
      ? `<details class="goal-past"><summary>已完成 · ${past.length}</summary>
      ${past
        .reverse()
        .map((title) => `<div>${icon('check', 16)}${esc(title)}</div>`)
        .join('')}</details>`
      : '') +
    `<div class="strip goal-links">${jump('log', '经营日志')}${jump('album', '创业相册')}</div>`
  )
}
function localHistory(s: Game) {
  const waves = s.life.waves
    .flatMap((id, l) => (id < 0 ? [] : [{ l, id, turn: s.life.firms[id].released[l] }]))
    .sort((a, b) => b.turn - a.turn)
  if (!waves.length) return ''
  return (
    section('本局行业首发') +
    waves
      .map(({ id, l, turn }) => {
        const t = W.lanes[l]
        return `<article class="option"><div class="tech-blurb">${gem(t.icons[1])}<div><div class="strip"><h4>${esc(W.firmName(s, id))} · ${t.release}</h4>${chip(dateOf(turn), id ? 'blue' : 'mint')}</div><p>${t.impact}</p>${jump('press-' + l, '阅读头版')}</div></div></article>`
      })
      .join('')
  )
}
function history(s: Game) {
  const archive = timeline.filter((h) => turnOf(h.date) <= s.turn).reverse()
  const newest = turnOf(archive[0].date)
  const group = (head: boolean) => {
    const cards = archive
      .filter((h) => (turnOf(h.date) === newest) === head)
      .map(historyCard)
      .join('')
    return cards ? `<section class="wire-grid">${cards}</section>` : ''
  }
  return (
    `<div class="journal-mast"><span>算力晚报</span><div>${dateOf(s.turn)}　·　行业年表</div>${jump('race', '看同行 ›')}</div>` +
    (s.trophies?.length
      ? section('本局榜首', jump('rank', '模型榜')) + s.trophies.map((n) => bulletin(s, n)).join('')
      : '') +
    group(true) +
    localHistory(s) +
    (archive.some((h) => turnOf(h.date) < newest) ? section('往期要闻') + group(false) : '')
  )
}
function preview(s: Game, setup: boolean) {
  const bg = origins[s.origin],
    r = regions[s.region]
  return (
    `<div class="summary"><b>${esc(s.name)}</b><p>${r.name} · ${r.city} ｜ ${W.founderTitle(s)}</p></div>` +
    section('创始人特长') +
    info('“' + bg.quote + '”<br>' + bg.perk, 'spark') +
    line(
      '按当前支出和 API 收入',
      Number.isFinite(G.runway(s)) ? '约可维持 ' + G.runway(s).toFixed(1) + ' 个月' : '运营自给',
      'gold',
    ) +
    (s.backing ? line('剩余专款 · 数据和训练卡租', money(s.backing), 'mint') : '') +
    (setup ? line('办公室', O.siteName(s) + ' · ' + O.capacity(s) + ' 工位') : leasingLink(s)) +
    section('创业环境') +
    info(r.note + ' 地区差异、设备可用性和价格均为游戏设定，统一以美元计价。') +
    balance(s) +
    section('模型与技术') +
    line(esc(G.modelName(s)) + ' · ' + G.modelVersion(s), '技术积累 ' + G.knowledge(s)) +
    stats(s) +
    section('团队配置') +
    departments
      .map((d, i) =>
        line(
          d + ' Lv.' + s.levels[i],
          G.members(s, i)
            .map((k) => W.getPerson(s, k).name)
            .join(' · '),
        ),
      )
      .join('') +
    `<div class="strip">${jump('history', '行业年表')}${jump('help', '玩法手册')}</div>`
  )
}
function result(r: Report, monthly = false) {
  const insight = r.studies?.reduce((n, k) => n + G.gain(k), 0)
  return (
    (monthly
      ? ''
      : `<div class="summary"><small>${dateOf(r.turn)} · 经营净现金流</small><b class="${r.profit < 0 ? 'negative' : 'mint'}">${signed(r.profit)}</b>
    <p>账面余额 ${money(r.balance)}</p></div>`) +
    (r.studies?.length
      ? `<div class="study-report"><b>研发完成${insight ? ' · 积累 +' + insight : ''}</b>${r.studies.map((k) => `<span>${k.startsWith('fix-') ? sprite('gpu') : gem(tiles.indexOf(k))}${studyTitle(k)}${k === 'data' ? ' · 已解锁预训练语料侧重' : ''}</span>`).join('')}</div>`
      : '') +
    (r.ongoing?.length
      ? `<div class="study-report"><b>在研</b>${r.ongoing.map((x) => `<span>${studyTitle(x.key)}　${percent(x.progress)} ${x.delta ? '（+' + percent(x.delta) + '）' : '暂停'}</span>`).join('')}</div>`
      : '') +
    (r.world
      ? `<div class="monthly-progress">${['体力', '赴约', '叙旧', '运动'].map((x, j) => '<div>' + x + '<b>' + [r.world!.before + ' → ' + r.world!.hp, '+' + r.world!.meet, r.world!.work + ' 格', r.world!.run + ' 格'][j] + '</b></div>').join('')}</div>` +
        r.world.messages.map((m) => info(esc(m), 'activity')).join('')
      : '') +
    (r.failures ? info('本月有 ' + r.failures + ' 笔订单逾期，已退还预付款并赔偿。', 'alert') : '') +
    (r.training ? info(r.training, 'cpu') : '') +
    (r.api ? info(r.api, 'activity') : '') +
    `<details><summary>收支明细 · 共 ${r.entries.length} 笔</summary>${line('月初资金', money(r.start))}${entryRows(r.entries)}${line('月底资金', money(r.balance))}</details>`
  )
}
function monthGoal(s: Game) {
  const r = roadmap(s)
  return `<div class="month-next">${icon('spark', 18)}<span>${paths[r.path][0]}目标</span><b>${esc(r.next.title)}</b></div>`
}
function review(s: Game) {
  const r = s.reports[s.reports.length - 1]
  const h = headlines(s.turn)
  const train = s.project
  const rail = (name: string, p: number) =>
    `<div class="month-rail"><div><b>${name}</b><strong>${percent(p)}</strong></div><i><i style="width:${p}%"></i></i></div>`
  const meters =
    (train && r.training
      ? rail(T.scaleName(train.size) + ' ' + T.routeName(s, train.route), T.percent(train))
      : '') +
    (r.ongoing ?? [])
      .slice(0, 2)
      .map((x) => rail(studyTitle(x.key), x.progress))
      .join('') +
    (r.studies ?? [])
      .slice(0, 1)
      .map((k) => rail(studyTitle(k), 100))
      .join('')
  return (
    `<section class="month-scene sheet-review">
    <div class="scene-back" aria-hidden="true">${officeBackdrop(s)}</div>
    <div class="month-content">
    <div class="month-hero"><div><small>${esc(s.name)}　·　${O.siteName(s)}</small>
    <h2 id="dialog-title">${dateOf(r.turn)} <span>经营月报</span></h2></div>
    <div class="month-cash"><span>经营净现金流</span><strong class="${r.profit < 0 ? 'loss' : ''}">${signed(r.profit)}</strong><span>账面余额　${money(r.balance)}</span></div>
    <div class="month-meters">${meters}</div></div>
    <div class="month-journal" tabindex="0" aria-label="月报明细">` +
    result(r, true) +
    (hasRoadmap(s) && !s.ending ? monthGoal(s) : '') +
    (Fate.needsBreak(s) && !s.ending
      ? info('最近压力太大了。你可以在日程里安排运动、留时间休息，也可以在创业目标中选择卸任。', 'chat')
      : '') +
    (s.ending
      ? ''
      : (h.length ? section('算力晚报 · 行业新闻') + h.map(historyCard).join('') : '') +
        (s.event >= 0 ? info('新情况 · ' + G.currentEvent(s).title, 'chat') : '') +
        (s.orders.some((o) => o.accepted && o.due === s.turn)
          ? info('下个经营月有合同到期，请及时交付。', 'alert')
          : '')) +
    '</div><footer class="month-foot">' +
    btn(
      'reviewed',
      (s.life.ready && s.ending !== 'broke'
        ? '下班赴约'
        : s.ending
          ? '查看结局'
          : s.event >= 0
            ? '处理事件'
            : r.studies?.includes('rsi')
              ? '查看第一封合并请求'
              : '进入 ' + dateOf(s.turn)) +
        ' ' +
        icon('arrow', 18),
      'month-continue',
    ) +
    `</footer></div>
    <div class="month-curtain" aria-hidden="true"><div>${icon('date', 28)}<strong>${dateOf(r.turn)}</strong><span>月末结算</span></div></div></section>`
  )
}
function dilemma(s: Game) {
  const e = G.currentEvent(s)
  return (
    `<div class="story-funds">现金 ${money(s.cash)}　·　声望 ${s.rep}</div>` +
    e.choices
      .map((c, i) => {
        const missing = c.require && !s.tech[c.require]
        const prevented =
          (c.flag === 'scandal' && s.tech.audit) ||
          (c.flag === 'damage' && (s.tech.guard || s.life.flags.backup))
        if (prevented || (c.require && !G.discovered(s, c.require))) return ''
        const disabled = !!(missing || (c.cash && s.cash + c.cash < 0))
        return `<button data-go="choose-${i}" class="story-answer choice" ${disabled ? 'disabled' : ''}><h4>${c.title} ${icon('right', 16)}</h4>
        <div class="tags">
        ${c.cash ? chip(signed(c.cash), c.cash > 0 ? 'mint' : 'orange') : ''}${c.rep ? chip('声望 ' + (c.rep > 0 ? '+' : '') + c.rep, c.rep > 0 ? 'mint' : 'orange') : ''}
        ${c.metric !== undefined ? chip((s.model ? metrics[c.metric] : s.project?.finished ? '候选模型' + metrics[c.metric] : '技术积累') + ' +' + c.gain) : ''}
        ${c.demand ? chip('需求 ' + (c.demand > 0 ? '+' : '') + c.demand + '%', c.demand > 0 ? 'mint' : 'orange') : ''}
        ${disabled ? chip(missing ? '需' + tech.find((t) => t.key === c.require)?.name : '资源不足', 'orange') : ''}
        </div>${c.consequence ? '<p>' + c.consequence + '</p>' : ''}${c.issue ? `<p class="orange">长期影响 · ${c.assist ? responses[c.issue].partial : responses[c.issue].impact}</p>` : ''}</button>`
      })
      .join('') +
    (e.choices[0].issue
      ? info(
          '两种方案都会开启「' +
            responses[e.choices[0].issue].title +
            '」。影响不会自行结束，需在模型研发的专项攻关中完成两步投资。',
          'alert',
        )
      : '')
  )
}
function ending(s: Game, o: Options) {
  if (!Fate.isEnding(s.ending)) return ''
  return (
    Finale.letter(s.ending, s) +
    (s.ending === 'win' ? L.endingCard(s) : '') +
    (s.ending === 'broke' ? info('月底现金不足，无法继续支付账单。', 'alert') : '') +
    '<details><summary>' +
    esc(s.name) +
    ' · 创业记录</summary>' +
    line('经营时间', (s.ending === 'broke' ? s.turn : Math.max(0, s.turn - 1)) + ' 个月') +
    line('账面资金', money(s.cash)) +
    line('创始团队持股', G.shares(s) + '%') +
    line('累计交付', s.done + ' 单') +
    line('公司声望', String(s.rep)) +
    line('近三个月经营净现金流', signed(G.lastQuarter(s)), G.lastQuarter(s) > 0 ? 'mint' : 'negative') +
    line('未解决的长期问题', W.issueCount(s) + ' 项', W.issueCount(s) ? 'negative' : 'mint') +
    localHistory(s) +
    '</details>' +
    (s.ending === 'win' ? btn('continue', '继续经营', 'primary full') : '') +
    '<div class="outro-links">' +
    btn('album', '创业相册', 'basic') +
    (o.checkpoint ? btn('load-confirm', '读取手动存档', 'basic') : '') +
    btn('restart', '重新选择出身', 'basic') +
    btn('title', '返回标题', 'basic') +
    '</div>'
  )
}
function guide(s: Game) {
  return (
    section('从 2022 年 11 月 30 日开始') +
    '<p>ChatGPT 刚刚发布。2022 年 12 月，你和三位同事有了办公桌、显卡和一只猫。第一个模型还在白板上。</p>' +
    btn('album', '创业相册', 'basic full') +
    info(
      '先去算力中心签下第一批显卡。第一次可以用 1B 参数、20B Token 和 2 张 A100 试跑。训练完成后，给模型命名并启用。到模型榜选评测项目，或去商务订单认识第一个客户。',
      'spark',
    ) +
    section('模型与资金') +
    '<p>模型库保留每次训练的权重。可以切换现用模型，也可以选择任一版本作为底座继续训练。从头预训练默认使用通用语料。完成「语料去重与配比」后，可侧重某个领域，其他能力会略有下降。订单按单项能力、效率和可靠性验收。</p><p>每月底扣薪酬、场地费和整月卡租。做好回归评测，在日程里约投资人。点击顶部资金比较报价，每轮签一份。量化创始人的训练专款只支付训练数据和在训卡租。</p>' +
    section('经营目标') +
    '<p>首单后，点主页左下角的目标可切换长期方向。点亮起的事项进入对应页面。切换方向保留进度，里程碑奖金照常发放。伙伴的来信也收在这里。两地账目统一使用美元。</p>' +
    section('训练项目') +
    `<p>从预训练起步。掌握新技术后，训练页会出现对应方案。立项花 1 点行动和数据准备费，集群每月底推进训练，其他部门可并行工作。训练完先对比评分，再决定是否发布。</p>
    <p>参数和数据按十亿（B）计，预训练用 20 倍参数量作数据参考。单次可使用两遍语料，第二遍收益递减。可以在数据工程里购买语料授权、清理重复样本。</p>
    <p>新旗舰进入租赁市场后，只更新性能对比基准。原有卡速度不变。显存不足会卸载，超过 8 卡还要跨机通信。可在算力中心扩卡、换代或研究集群并行。</p>` +
    section('办公室与士气') +
    '<p>点办公室地名或团队里的工位条看房。搬迁需付半个月新租金，月底只扣新址当月租金。工位不足时无法签人。超过四分之三的座位有人，士气目标下降 8，满员下降 18。月底士气向目标靠拢，邀约成功率和同事的心理健康会随士气变化。</p>' +
    section('技术与组织') +
    `<p>开局每月 8 格时间。日程里分配部门支援、叙旧、赴约和运动，余下的时间自动休息。体力影响下月可用时间。招聘交付经理、运营负责人或让达标的模型接入自研编程工具可以增加日程时间，部分事件会削减日程时间。</p>
    <p>科技树会随着前置研究和技术积累展开。完成实验、扩建模型部和招募研究员都能加快积累。每个项目用滑杆分配人力和算力，月底按实际投入推进。实时实验按表现加速 35% 到 60%，纸上推演加速 25%，只取最高值。首次立项前通过实验还能节省 20% 经费。</p>
    <p>产品部影响项目部署费与 API 需求，模型部影响研发预算和技术积累，Infra 部影响集群租金。部门有 7 级。升至 Lv.3 起，月底由空闲成员扩建。Lv.5 起需要负责人，Lv.6 起契合度至少 70%。点击「建设规划」查看各级目标。</p>` +
    section('人脉与行业') +
    '<p>交情达到 65、相识跨月的朋友可以引荐直接认识的人。叙旧、共事和剧情都会影响交情。每月可请托一次、发出一次私人邀约。HR 推荐的简历单独处理。点头像面试，每人最多聊三次。复盘项目、讨论评测泄漏、聊带队可分别了解专业、原则和管理。询问动机有助于谈入职条件。谈条件占一次，合意提高接受率，谈偏会降低接受率，录用后需要兑现。创始人和 HR 中识人更强的一方主面，聊满三次积累经验。</p><p>科技和业务条件达成后，可以在同行页开放权重、公开接口或打价格战。同行会跟进，也可能挖走团队。遇到邀约，在下次结算前谈留任。</p>' +
    section('收入与风险') +
    `<p>第一单通过熟人引荐，后续由产品部走访客户。签约、联调和验收各占用产品部 0.25 人。签约获得 30% 预付，验收收尾款并扣部署费。交付后每月需支付运维费，共六个月。大额项目要等到下月，部分需要联调。逾期退赔并损失声望。</p>
    <p>上线 API 后，算力会被整月预留。超过服务容量 120% 会流失客户。点击顶部资金可融资与查账，点击日期可打开年表。</p>` +
    info(
      '金额、分数、技术解锁和地区差异均为模拟参数。年表列出公开史实，企业经历为虚构情境。游戏本地运行，不会训练真实模型或产生费用。',
    ) +
    jump('history', '查看年表和资料来源')
  )
}

function settings(o: Options) {
  const setting = (name: string, key: string, yes: boolean) =>
    btn(key, name + '<i class="switch ' + (yes ? 'yes' : '') + '"></i>', 'setting')
  return (
    languageMenu() +
    setting('游戏音效', 'sound', o.sound) +
    setting('场景动效', 'motion', o.motion) +
    info(
      o.saved
        ? '进度会自动保存在当前浏览器。手动存档独立于自动进度，重开后也能读取。'
        : '浏览器无法保存进度，本次游戏仅在当前页面有效。',
      o.saved ? 'save' : 'alert',
    ) +
    `<div class="buttons">
    ${!o.setup ? btn(o.checkpoint ? 'save-confirm' : 'save', '手动存档') : ''}
    ${o.checkpoint ? btn('load-confirm', '读取存档') : ''}
    ${!o.setup ? btn('name', '修改公司名') + btn('preview', '公司档案') + btn('album', '创业相册') : ''}${btn('help', '玩法手册')}
    ${!o.setup ? btn('title', '返回标题') + btn('reset', '重新开局', 'basic negative') : ''}
    </div>`
  )
}
function closeMonth(s: Game) {
  const f = G.forecast(s)
  return (
    balance(s) +
    studyList(s, true) +
    (T.active(s)
      ? info(
          T.reserved(s)
            ? `本月训练 ${T.reserved(s)} 卡并行，${T.estimate(s, s.project!, s.project!.done).months === 1 ? '月底完成' : '预计再训练 ' + +T.estimate(s, s.project!).rate.toFixed(2) + 'B Token'}。` +
                jump('train', '查看训练')
            : '训练已暂停。' + jump('train', '查看训练'),
          'cpu',
        )
      : '') +
    L.offer(s) +
    L.onboarding(s) +
    (s.deals
      ?.filter((d) => d.promise && !d.promise.result)
      .map(commitment)
      .join('') ?? '') +
    info(
      `叙旧 ${s.life.plan[0]} 格　赴约 ${s.life.plan[1]} 格　运动 ${s.life.plan[2]} 格　休息 ${s.ap} 格　体力 ${s.life.hp} → ${W.energyAfter(s)}　` +
        jump('calendar', '调整日程'),
      'clock',
    ) +
    (f.due.length
      ? info(
          '有 ' +
            f.due.length +
            ' 笔合同本月到期。现在结算将退赔 ' +
            money(f.fees) +
            '，声望 −' +
            5 * f.due.length +
            '。' +
            jump('orders', '查看订单'),
          'alert',
        )
      : '') +
    (f.api.overload
      ? info('API 预计过载，会造成客户流失和声望下降。' + jump('api', '去调整'), 'alert')
      : '') +
    (f.end < 0 ? info('月底资金将低于零，继续结算会导致破产。' + jump('finance', '查看融资'), 'alert') : '') +
    `<div class="buttons">${btn('back', '再想想')}${btn('commit', f.end < 0 ? '确认破产' : '确认结算', 'primary ' + (f.end < 0 ? 'danger' : ''))}</div>`
  )
}

export function required(s: Game) {
  return s.review
    ? 'review'
    : s.life.ready && s.ending !== 'broke'
      ? 'night'
      : s.ending
        ? 'ending'
        : s.event !== -1
          ? 'event'
          : s.tutorial?.launch === 'huddle'
            ? 'huddle'
            : ''
}
type Spec = [title: string, art: Sprite | Icon, content: () => string]
export function panel(s: Game, page: string, o: Options) {
  if (page === 'huddle') return huddlePage(s)
  if (page === 'review') return review(s)
  if (page === 'night') return storyPage(s, true, L.eveningChoices(s))
  if (page === 'event') return storyPage(s, false, dilemma(s))
  if (page.startsWith('experiment-')) {
    const k = page.slice(11)
    if (!o.setup && !required(s) && G.discovered(s, k))
      return sheet('experiment', '动手实验', 'rd', () =>
        experiment(s, o.trial?.key === k ? o.trial : startTrial(k)),
      )
    page = 'rd'
  }
  if (page === 'scraps' || page.startsWith('scraps-'))
    return sheet('scraps', '故事相册', 'album', () => memories(s.life.journal ?? []))
  if (['calendar', 'circle', 'race', 'rank'].includes(page.split('-')[0])) return L.fullPage(s, page)
  if (page === 'office')
    return `<div class="sheet big-office" aria-label="办公室全景">${office(s, true)}</div>`
  if (page.startsWith('memory-')) {
    const id = page.slice(7)
    if (!Fate.isEnding(id)) page = 'album'
    else return sheet('memory', '结局图鉴', 'album', () => Finale.memory(id, o.collected, o.preview))
  }
  if (page === 'rsi' && !s.tech.rsi) page = 'goal'
  if (page.startsWith('decision-') && G.finishReason(s, page.slice(9) as Fate.Decision)) page = 'goal'
  if (page.startsWith('decision-')) {
    const choice = page.slice(9) as Fate.Decision
    return sheet('decision', '最后的决定', 'chat', () => Finale.confirm(s, choice))
  }
  const specs: Record<string, Spec> = {
    album: ['创业相册', 'album', () => storyTabs(false) + Finale.album(o.collected, o.preview)],
    rsi: ['自主研究', 'model', () => Finale.proposal(s)],
    seats: ['工位图', 'team', () => deskPlan(s)],
    lease: [
      '办公室租赁',
      'team',
      () => properties(s, page.startsWith('lease-') ? Number(page.slice(6)) : s.lease.site),
    ],
    press: ['本局首发', 'rep', () => L.press(s, Number(page.split('-')[1]))],
    detail: [
      '发布方案',
      'rep',
      () =>
        '<div class="life-view detail-view">' + L.industryDetail(s, Number(page.split('-')[1])) + '</div>',
    ],
    vc: ['投资人会客厅', 'coin', () => investor(s, Number(page.split('-')[1]))],
    investors: ['投资人会客厅', 'coin', () => investorList(s) + btn('finance', '财务与融资', 'primary full')],
    visits: ['外出行程', 'date', () => L.visits(s)],
    stafftime: [
      '支援部门',
      'date',
      () => `<section class="help-shifts"><div class="strip"><h3>${origins[s.origin].role}出身</h3><b>剩余 ${s.ap} 格</b></div>
    <div class="founder-stats">${s.life.roster[0].skills
      .slice(0, 3)
      .map((value, i) => `<span>${W.dimensions[i]} <b>${value}</b></span>`)
      .join('')}</div>
    ${departments
      .map((title, d) => {
        const b = D.staffing(s, d)
        const job = s.studies?.find((j) => j.department === d && !j.paused && j.staff > 0)
        const speed = D.leader(s, d, false).efficiency
        const boosted = D.leader(s, d, true).efficiency
        const preview = job ? G.supportPreview(s, job) : undefined
        const active = W.supported(s, d)
        return `<article class="option shift-row"><div class="strip"><div class="tech-blurb">${gem([35, 19, 25][d])}<div><h4>${title}${W.supported(s, d) ? ' · 亲自带队中' : ''}</h4><small>可用 ${b.left / 2} / ${b.max / 2} 人　研发 <span class="shift-speed">${speed}% → <b>${boosted}%</b></span></small>
        </div></div>
      <div>${supportControl(s, d)}</div></div>
      ${
        job && preview
          ? `<div class="shift-forecast ${active ? 'on' : ''}" aria-live="polite">
      <div><b>${studyTitle(job.key)}</b><span>月底预计 ${percent(preview.base)}${active && preview.boost > preview.base ? ` → <strong>${percent(preview.boost)}</strong>` : ''}</span></div>
      <div class="shift-meter"><i style="width:${preview.base}%"></i><i data-support-delta style="width:${active ? Math.max(0, preview.boost - preview.base) : 0}%"></i></div></div>`
          : ''
      }</article>`
      })
      .join('')}
    <p>每个部门最多支援 3 格。金色是亲自带队多推进的部分，月底结算。</p>
    <div class="buttons">${btn('calendar', '回日程')}${btn('orders', '商务订单')}${btn('rd', '模型研发', 'primary')}</div></section>`,
    ],
    timeinfo: ['我的时间', 'date', () => '<div class="life-view detail-view">' + L.timeDetails(s) + '</div>'],
    train: [
      s.project ? (s.project.finished ? '模型评测' : '训练项目') : '新建训练',
      'rd',
      () => studio(s, o.draft),
    ],
    library: ['模型库', 'model', () => library(s)],
    'cancel-run': ['终止训练', 'alert', () => cancelRun(s)],
    tree: [o.practice ? '动手实验' : '科技树', 'model', () => tree(s, o.practice)],
    rd: ['模型研发', 'rd', () => lab(s, o)],
    firstlease: ['租第一批显卡', 'rent', () => firstLease(s, o.cards)],
    rent: ['算力中心', 'rent', () => (s.gpu ? compute(s) : firstLease(s, o.cards))],
    orders: ['商务订单', 'orders', () => orderBook(s)],
    hire: ['团队管理', 'hire', () => team(s, o)],
    api: ['产品运营', 'api', () => api(s, o)],
    finance: ['财务与融资', 'coin', () => finance(s)],
    goal: ['创业目标', 'goal', () => goals(s)],
    help: [
      '玩法手册',
      'help',
      () =>
        (!o.setup ? handbook(s.tutorial?.literacy ?? 1) : '') +
        (!o.setup
          ? btn(
              'coach-on',
              s.coaching
                ? '继续猫咪引导'
                : s.archive.length
                  ? '猫咪引导 · 再训练一轮'
                  : '猫咪引导 · 第一个模型',
              'primary full',
            )
          : '') +
        (!o.setup && s.tutorial
          ? `<div class="buttons lesson-tools">
          ${btn('lesson-reset', '重置分项引导')}</div>`
          : '') +
        glossary() +
        guide(s),
    ],
    preview: ['公司档案', 'team', () => preview(s, o.setup)],
    settings: ['游戏设置', 'settings', () => settings(o)],
    history: ['行业年表', 'date', () => history(s)],
    log: ['经营日志', 'log', () => logs(s.log)],
    ending: ['创业故事', 'rep', () => ending(s, o)],
    settle: ['结束本月', 'date', () => closeMonth(s)],
    name: [
      '公司名称',
      'building',
      () =>
        `<form id="rename"><input aria-label="公司名称" required maxlength="12" pattern=".*[^ ]+.*" value="${esc(s.name)}" autocomplete="off"><button type="button" class="roll-name" data-go="random-name" aria-label="随机公司名" title="随机公司名">${icon('dice', 22)}</button><button class="primary" type="submit">保存</button></form>`,
    ],
    'new-confirm': [
      '开始新游戏',
      'reset',
      () =>
        info('开始后会替换原公司的自动进度，手动存档仍会保留。', 'alert') +
        btn('begin-confirmed', '确认开始', 'primary full') +
        btn('back', '返回选择', 'basic full'),
    ],
    reset: [
      '重新开局',
      'reset',
      () =>
        info('当前自动进度会被替换。已保存的手动存档会保留。', 'alert') +
        btn('restart', '确定重新开局', 'primary full danger'),
    ],
    'save-confirm': [
      '覆盖手动存档',
      'save',
      () => info('用当前公司的进度替换之前的手动存档。', 'alert') + btn('save', '确认保存', 'primary full'),
    ],
    'load-confirm': [
      '读取存档',
      'save',
      () =>
        info('恢复上次手动保存的公司，当前自动进度会被替换。', 'alert') +
        btn('load', '确认读取', 'primary full'),
    ],
    report: [
      '历史月报',
      'log',
      () =>
        result(s.reports.find((r) => r.turn === Number(page.split('-')[1]))!) + jump('finance', '返回财务'),
    ],
  }
  const [title, art, body] =
    specs[
      page.startsWith('lease-')
        ? 'lease'
        : page.startsWith('vc-')
          ? 'vc'
          : page.startsWith('report-')
            ? 'report'
            : page.startsWith('detail-')
              ? 'detail'
              : page.startsWith('press-')
                ? 'press'
                : page
    ]
  return sheet(page, title, art, body)
  function sheet(page: string, title: string, art: Sprite | Icon, body: () => string) {
    const locked = required(s) && !['load-confirm', 'album', 'scraps', 'memory'].includes(page)
    const slim = [
      'new-confirm',
      'name',
      'settings',
      'reset',
      'save-confirm',
      'load-confirm',
      'settle',
    ].includes(page)
    const folio = !['rd', 'train', 'rent', 'orders', 'hire', 'api'].includes(page)
    return `<div class="sheet ${slim ? 'slim' : ''} sheet-${page}${folio ? ' folio' : ''}">
    <div class="modal-title">${['rd', 'coin', 'model', 'goal', 'orders', 'hire', 'team', 'api', 'rent', 'rep'].includes(art) ? sprite(art as Sprite) : icon(art as Icon, 24)}<h2 id="dialog-title">${title}</h2>${locked ? '' : control('close', 'back', '关闭')}</div>
    <div class="modal-body">${body()}</div>
  </div>`
  }
}

function leasingLink(s: Game) {
  const free = O.capacity(s) - s.team.length
  return `<button data-go="lease" class="site-ribbon"><span>${sprite('team')}${O.siteName(s)}</span><span class="${free <= 1 ? 'orange' : ''}">工位 ${s.team.length}/${O.capacity(s)}</span><span class="mint">士气 ${s.lease.morale}</span>${icon('right', 16)}</button>`
}
function properties(s: Game, site: number) {
  const space = O.spaces[site],
    action = O.offers(s)[site]
  const seats = O.capacity(s, site)
  const current = site === s.lease.site
  const bonus = O.moodBonus(s.lease.morale)
  const next = O.nextMorale(s, site),
    target = O.moodTarget(s, site)
  const rent = O.rent(s, site)
  const end = G.forecast(s).end + O.rent(s) - rent - (current ? 0 : action.cost!)
  const effect = (v: number) => (v > 0 ? '+' + v : v < 0 ? String(v) : '±0')
  const impact = effect(bonus) + (O.moodBonus(target) === bonus ? '' : ' → ' + effect(O.moodBonus(target)))
  const locked = G.blocked(s, action)
  return `<div class="property">
    <div class="strip site-bar"><span>${sprite('coin')}${G.compact(s.cash)}</span><span>${sprite('team')}${s.team.length} 人</span>${energy(s)}</div>
    <div class="property-list">${O.spaces
      .map((o, i) => {
        const picked = site === i
        const home = s.lease.site === i
        return `<button class="rental" data-go="lease-${i}" aria-pressed="${picked}">
       <div class="site-picture">${postcard(O.art(s, i))}${home ? '<b>在租</b>' : ''}</div>
       <div class="rental-label"><strong>${O.siteName(s, i).split(' · ')[1]}</strong>
       <em>${G.money(O.rent(s, i))}<small>/月</small></em>
       <span>${O.capacity(s, i)} 工位</span><span>士气 ${O.moodTarget(s, i)}</span></div>
     </button>`
      })
      .join('')}</div>
    <div class="property-offer">
    <div class="strip"><strong>${O.siteName(s, site)}</strong><span class="${s.team.length > seats ? 'orange' : 'mint'}">${s.team.length > seats ? '少 ' + (s.team.length - seats) + ' 个工位' : '余 ' + (seats - s.team.length) + ' 个工位'}</span></div>
    <p>${space.feature}</p>
    <div class="site-seats" style="--seats:${seats}">${Array.from({ length: seats }, (_, i) => `<i class="${i < s.team.length ? 'taken' : ''}"></i>`).join('')}</div>
    <div class="site-mood"><b>士气</b><strong>${s.lease.morale}</strong><div><i style="width:${s.lease.morale}%"></i><em style="left:${target}%"></em></div><span>月底 ${next}　目标 ${target}</span></div>
    <p class="mood-bonuses"><span>邀约成功率 <b>${s.lease.morale > 65 ? '+' : ''}${Math.round((s.lease.morale - 65) * 0.55)}%</b></span><span>员工心理健康 <b>${impact}</b></span><small>每月</small></p>
    ${
      !current
        ? `<div class="site-estimate"><span>搬迁费<b>${money(action.cost!)}</b></span><span>月租变化<b>${G.signed(rent - O.rent(s))}</b></span><span>月底预计余额<b class="${end < 0 ? 'negative' : 'mint'}">${G.compact(end)}</b></span></div>
    <div class="strip sign-lease"><span>${end < 0 ? '<strong class="orange">月底可能破产</strong>' : '本月按新址计租'}</span><button data-act="${action.id}" class="primary" ${locked ? 'disabled' : ''}>${locked || '签约搬入'}</button></div>`
        : `<div class="strip sign-lease"><span>本月租金　<b class="gold">${G.money(rent)}</b></span>${jump('hire', '团队管理')}</div>`
    }
    </div>
    ${current && site === 2 && seats < 192 ? `<div class="strip property-offer"><div><b>增租 48 席</b><p>月租 +${money(regions[s.region].office * 9)} · 扩租费 ${money(G.expansion(s).cost!)}</p></div>${run(s, G.expansion(s), '扩租总部')}</div>` : ''}
    <details><summary>士气如何影响团队？</summary><p>每月底向目标靠近，最多变动 6 点。工位使用率超过 75% 时目标 −8，满员时合计 −18。士气低于 60 时员工心理健康每月 −1，达到 80 时 +1，达到 90 时 +2。士气越高，候选人接受邀约的概率越大。</p></details></div>`
}
