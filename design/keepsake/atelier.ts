import * as G from '../../src/game.ts'
import * as T from '../../src/training.ts'
import * as W from '../../src/world.ts'
import { esc, icon } from '../../src/view.ts'
import { face } from '../../src/sprites.ts'
import { type Options } from '../../src/panels.ts'
import { capacity } from '../../src/offices.ts'
import { departments } from '../../src/content.ts'
import * as D from '../../src/departments.ts'

const menus = ['rd', 'train', 'rent', 'orders', 'hire', 'api']
const element = (tag: string, cls: string, html = '') => {
  const e = document.createElement(tag)
  e.className = cls
  e.innerHTML = html
  return e
}
const get = (parent: ParentNode, selector: string) => parent.querySelector<HTMLElement>(selector)
const list = (parent: ParentNode, selector: string) =>
  Array.from(parent.querySelectorAll<HTMLElement>(selector))
const link = (go: string, txt: string, cl = 'km-link') =>
  `<button class="${cl}" data-go="${go}">${txt} ${icon('right', 15)}</button>`
const move = (from: Element, selector: string, to: Element) =>
  list(from, selector).forEach((e) => to.append(e))
const art = () => element('div', 'km-art', '<i></i>')
const figure = (name: string, value: string) =>
  `<div class="km-fact"><span>${name}</span><strong>${value}</strong></div>`
const goTraining = (s: G.Game) => (s.project?.finished ? '查看成果' : s.project ? '查看训练' : '新建训练')
const details = (text: string) => element('details', 'km-fold', `<summary>${text}</summary>`)

// The six windows reuse the real game's controls. The actions, prices and locks stay authoritative.
export function fitPanel(dialog: HTMLElement, page: string, s: G.Game, o: Options) {
  const tabs = get(dialog, '.map-tabs')
  if (tabs) {
    const me = W.player(s)
    if (s.life.offer) get(tabs, '[data-go=circle]')?.classList.add('has-news')
    if (me.points.some((x, i) => x >= 34 && !me.released[i]))
      get(tabs, '[data-go=race]')?.classList.add('has-news')
  }
  const n = menus.indexOf(page)
  if (n < 0) return
  const sheet = get(dialog, '.sheet')!,
    head = get(sheet, '.modal-title')!,
    body = get(sheet, '.modal-body')!
  if (!sheet || !head || !body) return
  sheet.classList.add('km-sheet')
  sheet.style.setProperty('--art-x', n % 2 ? '100%' : '0%')
  sheet.style.setProperty('--art-y', Math.floor(n / 2) * 50 + '%')
  get(head, '.sprite')?.remove()
  const stock = element(
    'nav',
    'km-stock',
    `<button data-go="finance" title="资金">${icon('money', 19)}${G.compact(s.cash)}</button>
 <button data-go="rent" title="空闲算力">${icon('cpu', 18)}可用 ${page === 'train' ? T.idle(s) + ' × ' + T.chipName(s) : G.free(s).toLocaleString('en-US') + ' 卡时'}</button>
 <button data-go="calendar" title="日程时间">${icon('clock', 17)}${s.ap} / ${s.capacity}</button>`,
  )
  head.insertBefore(stock, get(head, '.control'))
  get(body, ':scope>.stock')?.remove()
  if (!s.model && (page === 'api' || page === 'orders')) return waiting(sheet, body, s, page === 'api')
  const wrap = element('div', 'km-layout')
  const side = element('aside', 'km-side')
  sheet.append(wrap)
  if (page === 'train' && !s.project?.finished) {
    wrap.append(body)
    sheet.classList.add('km-workshop')
    training(body, s)
    const summary = element('button', 'km-jump')
    wrap.prepend(summary)
    const top = () =>
      get(body, '#estimate')!.getBoundingClientRect().top -
      wrap.getBoundingClientRect().top -
      summary.offsetHeight
    const watch = () =>
      summary.classList.toggle(
        'to-top',
        top() <= 14 || wrap.scrollTop + wrap.clientHeight >= wrap.scrollHeight - 2,
      )
    wrap.addEventListener('scroll', watch, { passive: true })
    summary.addEventListener('click', () =>
      wrap.scrollTo({
        top: summary.classList.contains('to-top') ? 0 : wrap.scrollTop + top(),
        behavior: 'instant',
      }),
    )
    refreshForecast(dialog)
    return
  }
  side.append(art())
  const meta = element('div', 'km-meta')
  side.append(meta)
  wrap.append(side, body)
  switch (page) {
    case 'rd':
      research(body, meta, s, o)
      break
    case 'hire':
      team(body, meta, s)
      break
    case 'rent':
      compute(body, meta, s)
      break
    case 'train':
      move(body, '.run-title', meta)
      move(body, '.studio-links', meta)
      move(body, '.model-nav', meta)
      break
    default: {
      const api = page === 'api'
      meta.innerHTML = `<div class="km-cap">${api ? '线上模型' : '演示模型'}</div>
    <button class="km-model" data-go="library">${esc(G.modelName(s))} ${icon('right', 15)}</button>
    ${figure('模型规模', G.modelVersion(s))}
    ${figure('模型能力', String(s.stats[0]))}${figure('可靠性', String(s.stats[2]))}
    ${api ? figure('线上算力', s.online + ' × ' + T.chipName(s)) : figure('累计交付', s.done + ' 单')}
    <nav class="km-related">${link('library', '模型库') + link(api ? 'rent' : 'rd', api ? '调整算力' : '研发')}</nav>`
      break
    }
  }
}
function waiting(sheet: HTMLElement, body: HTMLElement, s: G.Game, api: boolean) {
  sheet.classList.add('km-wait')
  const pick = !!s.archive.length && !s.project
  const route = pick ? 'library' : 'train'
  const txt = pick ? '从模型库启用' : goTraining(s)
  const trained = !!(s.project?.finished || s.archive.length)
  const task = s.project?.finished
    ? '等待命名'
    : s.project
      ? T.scaleName(s.project.size) + ' · ' + T.percent(s.project) + '%'
      : pick
        ? '待启用'
        : '未开始'
  body.replaceChildren(
    art(),
    element(
      'section',
      'km-welcome',
      `
 <div class="km-kicker">${icon(api ? 'spark' : 'deal', 18)} ${api ? '首次上线' : '首次客户演示'}</div>
 <h3>${api ? '等第一个请求' : '给客户看点真的'}</h3>
 <blockquote>${api ? '「发布稿写好了。等接口能跑，我就把『即将』两个字删掉。」' : '「演示就跑客户自己的题吧。PPT 先放一边，橘子已经帮我们翻到最后一页了。」'}</blockquote>
 <ol><li class="${trained ? 'checked' : 'active'}"><i>${trained ? icon('check', 14) : 1}</i>训练基础模型<b>${trained ? '已完成' : task}</b></li>
 <li class="${trained ? 'active' : ''}"><i>2</i>命名并启用模型${trained ? '<b>' + task + '</b>' : ''}</li>
 <li><i>3</i>${api ? '开放 API' : '预约客户演示'}</li></ol>
 ${link(route, txt, 'primary km-next')}
 `,
    ),
  )
}
function research(body: HTMLElement, side: HTMLElement, s: G.Game, o: Options) {
  get(body, '.training-link')?.remove()
  if (!s.model) get(body, '.model-preview')?.remove()
  side.innerHTML = `<div class="km-cap">研究方向<strong>技术积累 ${G.knowledge(s)}</strong></div>`
  move(body, '.tracks', side)
  const locked = list(side, '.sealed-track')
  if (locked.length) {
    const slot = locked.shift()!
    locked.forEach((el) => el.remove())
    slot.textContent = '？？？'
    slot.setAttribute('aria-label', `还有 ${locked.length + 1} 个未发现的方向`)
    get(side, '.tracks')?.append(slot)
  }
  for (const card of list(body, '.rd-option')) {
    const counter = get(card, 'h4 .tag')
    if (counter?.textContent === '0/1') counter.remove()
    const funding = get(card, '.funding')
    if (funding) {
      // Idle studies only show the commitment. Expanding the budget reveals the full forecast.
      if (!card.classList.contains('scheduled')) funding.removeAttribute('open')
      const quote = get(card, '.tech-blurb q')
      if (quote) get(funding, '.funding-setup')?.append(quote)
    }
  }
  side.insertAdjacentHTML('beforeend', link('tree', icon('spark') + ' 打开科技树', 'km-gold'))
  const links = get(body, '.lab-links')
  if (links) {
    get(links, '[data-go=tree]')?.remove()
    links.classList.add('km-related')
    side.append(links)
  }
  const title = get(side, '.tab.selected')?.textContent || '研发'
  body.prepend(element('div', 'km-intro', `<h3>${esc(title)}</h3>${link('train', goTraining(s))}`))
  const intro = get(body, ':scope>.hint.info div')
  if (intro && o.track !== 4 && intro.innerHTML.includes('技术积累')) {
    const lines = intro.innerHTML.split('<br>')
    if (lines.length > 1) {
      const more = details('本月研究条件')
      more.append(element('div', 'hint', lines[0]))
      const tail = get(body, ':scope>.hint:last-child')
      if (tail && !tail.contains(intro)) more.append(tail)
      body.append(more)
      intro.innerHTML = lines.slice(1).join('<br>')
    }
  }
}
function team(body: HTMLElement, side: HTMLElement, s: G.Game) {
  const plan = get(body, '.dept-plan')
  if (plan) {
    const d = Number(plan.dataset.dept)
    const image = [5, 0, 2][d]
    const pane = side.closest<HTMLElement>('.km-sheet')!
    pane.style.setProperty('--art-x', image % 2 ? '100%' : '0%')
    pane.style.setProperty('--art-y', Math.floor(image / 2) * 50 + '%')
    const count = D.members(s, d).length,
      head = D.leader(s, d)
    const time = D.staffing(s, d)
    const leader = head.person ? '负责人 · ' + esc(head.person.name) : '安排负责人'
    const project = D.plan(s, d)
    get(plan, '.dept-status')?.remove()
    side.innerHTML = `<div class="dept-meta-list">
      ${link('lead-' + d, leader, 'km-model')}
      ${figure('部门人数', count + ' 人')}
      ${figure('本月可用', time.left / 2 + ' / ' + time.max / 2 + ' 人')}
      ${figure('公司工位', s.team.length + ' / ' + capacity(s))}
      ${!project ? figure('建设进度', '已全部建成') : project.progress !== null ? figure('建设进度', project.progress / 2 + ' / ' + project.next.hours / 2 + ' 人月') : figure('立项方式', head.delegated ? '负责人授权' : '部门出资')}
      <nav class="km-related">${link('candidates', '人才市场') + link('members', '团队成员') + link('lease', '搬迁')}</nav>
    </div>`
    return
  }
  side.innerHTML = `<button data-go="lease" class="km-model">${T.officeName(s)}${icon('right', 16)}</button>
 ${figure('已用工位', s.team.length + ' / ' + capacity(s))}${figure('团队士气', s.lease.morale + ' / 100') + figure('每月薪酬', G.money(G.payroll(s)))}
 <nav class="km-related">${link('seats', '工位图') + link('circle', '关系网') + link('calendar', '日程')}</nav>`
  get(body, '.site-ribbon')?.remove()
  get(body, ':scope>.line')?.remove()
  get(body, ':scope>.strip [data-go=seats]')?.parentElement?.remove()
  const team = list(body, '.dept')
  if (!team.length) return
  const top = get(body, ':scope>.hint:has([data-go=harness])')
  if (top) side.append(top)
  team.forEach((el, d) => {
    const faces = element('div', 'km-faces')
    const ids = G.members(s, d)
    for (const i of ids.slice(0, 3)) {
      const p = W.getPerson(s, i)
      faces.insertAdjacentHTML(
        'beforeend',
        `<button data-go="lead-${d}-${p.id}" title="${esc(p.name)}" aria-label="${esc(p.name)}">${face(p.face, W.visibleRank(s, p))}</button>`,
      )
    }
    if (ids.length > 3)
      faces.insertAdjacentHTML('beforeend', `<button data-go="lead-${d}">+${ids.length - 3}</button>`)
    if (!ids.length) faces.innerHTML = icon('deal', 22)
    get(el, '.profile .sprite')?.replaceWith(faces)
    el.setAttribute('aria-label', departments[d])
    const picker = get(el, '.lead-picker')
    const benefits = get(el, ':scope > p')
    if (picker && benefits) picker.prepend(benefits)
    const next = get(el, '.dept-next')
    if (next && !get(el, '.dept-bar')) {
      const open = get(el, '.dept-open')
      if (open) open.title = next.innerText
      next.remove()
    }
    const efficiency = get(el, '.dept-status span:last-child')
    if (efficiency) efficiency.remove()
    const available = get(el, '.dept-status')
    const profile = get(el, '.profile p')
    if (available && profile) {
      const names = profile.textContent ?? ''
      profile.title = names
      profile.textContent = available.textContent
      available.remove()
      if (picker) picker.prepend(element('p', 'dept-names', esc(names)))
    }
  })
}
function compute(body: HTMLElement, side: HTMLElement, s: G.Game) {
  get(body, '.training-link')?.remove()
  const alloc = get(body, '.allocation')!
  side.append(alloc)
  side.insertAdjacentHTML(
    'beforeend',
    figure('当前月租', G.money(G.hardware(s))) +
      figure('每卡时', G.money(G.rentRate(s))) +
      `<nav class="km-related">${link('train', goTraining(s)) + link('infra', '优化并行')}</nav>`,
  )
  const help = get(body, ':scope>.hint:last-child')
  if (help) {
    const rules = details('租用规则')
    rules.append(help)
    body.append(rules)
  }
}
function training(body: HTMLElement, s: G.Game) {
  const knobs = get(body, '.knobs')
  if (knobs) {
    const samples = list(knobs, ':scope>.sample-plans,:scope>.scale-preview,:scope>.arch')
    const heading = get(knobs, '.training-title')
    const first = get(knobs, ':scope>p:first-of-type')
    if (heading) {
      heading.textContent = '预训练'
      heading.classList.add('km-method')
    }
    if (samples.length) {
      const fold = details('参考配置')
      samples[0].before(fold)
      fold.append(...samples)
      if (heading) heading.append(fold)
    }
    if (first && heading) first.remove()
    const foot = get(knobs, ':scope>.footnote')
    if (foot) {
      const notes = details('规模与训练说明')
      notes.append(foot)
      knobs.append(notes)
    }
  }
  // Preserve the exact numeric fields, sliders and every preset. Keep the current range on one line.
  for (const row of list(body, '.param .quick')) {
    const presets = list(row, 'button[data-value]')
    if (presets.length <= 4) continue
    const value = Number(row.closest('.param')?.querySelector('input')?.value)
    const indices = presets.map((b) => Number(b.dataset.value))
    const i = indices.findIndex((n) => n >= value)
    const start = Math.max(0, Math.min(indices.length - 3, (i < 0 ? indices.length : i) - 1))
    const compact = presets.slice(start, start + 3)
    if (indices[0] === 0 && start > 0) compact.unshift(presets[0])
    const toggle = element('button', 'range-toggle')
    toggle.setAttribute('type', 'button')
    row.classList.add('compact-presets')
    row.append(toggle)
    const display = (expanded: boolean) => {
      for (const option of presets) option.hidden = !expanded && !compact.includes(option)
      toggle.textContent = expanded ? '收起' : '更多'
      toggle.setAttribute('aria-expanded', String(expanded))
    }
    toggle.addEventListener('click', () => display(toggle.getAttribute('aria-expanded') !== 'true'))
    display(false)
  }
  const strip = get(body, '.studio-links')
  if (strip) strip.classList.add('km-related')
  const grid = get(body, '.studio-grid')
  if (grid && s.project) {
    const left = grid.firstElementChild!
    const title = get(body, '.run-title')
    if (title) left.prepend(title)
    grid.classList.add('km-running')
  }
}
// Keep the right column coupled to the original slider and manual numeric input handlers.
export function refreshForecast(dialog: HTMLElement) {
  const el = get(dialog, '.km-workshop #estimate')
  if (!el) return
  const time = get(el, '.time-card')
  const label = element('div', 'km-experiment')
  label.append(art())
  if (time) label.append(time)
  el.prepend(label)
  const lines = list(el, ':scope>.line')
  if (lines.length) {
    const info = details('配置与并行效率')
    lines[0].before(info)
    info.append(...lines)
  }
  const fields = get(el, ':scope > .specialties')
  if (fields) {
    const fold = details('各领域能力')
    fields.before(fold)
    fold.append(fields)
  }
  const budget = get(el, '.project-budget')
  if (budget) {
    const bill = details('费用明细')
    const detail = list(budget, ':scope>.line:not(:has(.gold,.mint,.negative)),:scope>.footnote')
    bill.append(...detail)
    budget.append(bill)
  }
  const jump = get(dialog, '.km-jump')
  if (jump) {
    const eta = get(el, '.time-card > div')?.textContent?.trim() || '检查参数'
    const price = get(el, '.project-budget .gold')?.textContent || ''
    jump.innerHTML = `<span>${icon('clock', 15)} ${eta}</span><b>${price}</b><em>查看预估</em><em>调整参数</em>${icon('right', 15)}`
  }
  const bars = list(dialog, '.param [type=range]') as HTMLInputElement[]
  bars.forEach(configureScale)
  list(el, 'details').forEach((node, i) => {
    const fold = node as HTMLDetailsElement
    fold.open = el.dataset['open' + i] === '1'
    fold.addEventListener('toggle', () => {
      if (fold.isConnected) el.dataset['open' + i] = fold.open ? '1' : '0'
    })
  })
}

// Logarithmic travel makes single-digit sizes usable alongside trillion-parameter models.
// The original number field remains authoritative, including its real bounds and step.
function configureScale(slider: HTMLInputElement) {
  const input = slider.closest('.param')!.querySelector<HTMLInputElement>('input[type="number"]')!
  const lo = +input.min,
    hi = +input.max,
    step = +input.step
  if (lo === hi) {
    slider.disabled = true
    slider.style.setProperty('--progress', '100%')
    return
  }
  const toDial = (x: number) =>
    Math.round((Math.log1p((x - lo) / step) / Math.log1p((hi - lo) / step)) * 10000)
  const fromDial = (u: number) =>
    lo + Math.round(Math.expm1((u / 10000) * Math.log1p((hi - lo) / step))) * step
  if (!slider.dataset.dial) {
    slider.dataset.dial = '1'
    slider.min = '0'
    slider.max = '10000'
    slider.step = '1'
    const update = (value: number) => {
      input.value = String(Math.min(hi, Math.max(lo, value)))
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }
    slider.addEventListener('input', (ev) => {
      ev.stopPropagation()
      update(fromDial(+slider.value))
    })
    slider.addEventListener('keydown', (ev) => {
      const inc = ['ArrowUp', 'ArrowRight'].includes(ev.key)
        ? 1
        : ['ArrowLeft', 'ArrowDown'].includes(ev.key)
          ? -1
          : 0
      if (!inc) return
      ev.preventDefault()
      update(+input.value + inc * step)
    })
  }
  const value = Math.max(lo, Math.min(+input.value, hi))
  slider.value = String(toDial(value))
  slider.setAttribute('aria-valuetext', input.value)
  slider.style.setProperty('--progress', Number(slider.value) / 100 + '%')
}
