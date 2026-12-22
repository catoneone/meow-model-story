import type { Game } from './game.ts'
import { goalLesson } from './roadmap.ts'
import type { Icon } from './view.ts'

export type Lesson = { topic: string; target: HTMLElement; label: string; steps: Icon[]; index: number }
// A cue is attached to a real choice, cost or result. Never make a decision
// on the player's behalf, especially when spending cash or disclosing a score.
export function lesson(root: HTMLElement, s: Game, page: string, event: string): Lesson | undefined {
  const get = (q: string) =>
    Array.from(root.querySelectorAll<HTMLElement>(q)).find(
      (el) => el.getClientRects().length && !el.hasAttribute('data-locked'),
    )
  const cue = (
    topic: string,
    steps: Icon[],
    index: number,
    selector: string | HTMLElement | undefined,
    label: string,
  ) => {
    const target = typeof selector === 'string' ? get(selector) : selector
    if (target) return { target, label, steps, index, topic }
  }
  if (goalLesson(s)) {
    const trail: Icon[] = ['award', 'bars', 'check']
    if (!page)
      return cue('goals', trail, 0, '.ks-note[data-go="goal"], .mission[data-go="goal"]', '打开「创业目标」')
    if (page === 'goal') {
      if (!s.tutorial?.seen.includes('goals-1'))
        return cue('goals', trail, 1, '.aim-switch', '选一个你想走的方向')
      const next = get('.aim-row.next')
      return cue(
        'goals',
        trail,
        2,
        next || get('.aim-mail') || '.aim-section',
        next ? '点亮起的事项就能去办。' : '打开来信，听听大家怎么说。',
      )
    }
  }
  if (page === 'tree') {
    const goal = get('.invention[data-aim]')
    return cue(
      'atlas',
      ['spark'],
      0,
      goal || '.invention.available',
      goal ? '点目标卡，查看研发安排' : '点亮起的技术卡',
    )
  }
  if (page.startsWith('node-'))
    return cue('trial', ['spark'], 0, '.trial-cta [data-go^="experiment-"]', '试一次实验')
  if (page === 'train' && !s.project && s.tech.data)
    return cue('specialize', ['cpu'], 0, '.focus-options [data-go="corpus-2"]', '按目标选择语料侧重')
  if (page === 'library' && !s.project)
    return cue('weights', ['cpu'], 0, '[data-go^="derive-"]', '选择训练底座')
  if (page === 'lease')
    return cue('office', ['money'], 0, '.rental[aria-pressed="false"]', '点办公室比较费用')
  if (page === 'rd') {
    const study = (i: number, q: string | HTMLElement | undefined, label: string) =>
      cue('research', ['spark', 'cpu', 'clock'], i, q, label)
    if (/^(rd-|assign-)/.test(event)) {
      const key = event.replace(/^(rd-|assign-)/, '')
      return study(
        2,
        `[data-study="${key}"] [data-forecast], [data-funding="${key}"] summary`,
        '每月结算，月底看进度',
      )
    }
    const open = get('.rd-option:not(.scheduled) .funding[open]')
    if (open) {
      const start = open.closest('article')?.querySelector<HTMLElement>('[data-act^="rd-"]:enabled')
      if (event === 'budget' && start) return study(2, start, '确认预算后再立项')
      const slider = open.querySelector<HTMLElement>('input[data-budget]:enabled')
      if (slider) return study(1, slider, '拖一拖，对比预计工期')
      return study(
        1,
        start || open.querySelector<HTMLElement>('summary')!,
        start ? '确认预算后再立项' : '看看还缺多少资源',
      )
    }
    return study(
      0,
      get('.rd-option [data-funding="data"] summary') ||
        get('.rd-option:has([data-act^="rd-"]:enabled) .funding summary') ||
        get('.rd-option .funding summary') ||
        get('[data-go="track-0"]'),
      '展开一项研究，分配资源',
    )
  }
  if (page === 'hire') {
    if (get('.dept-plan')) return cue('expansion', ['bars'], 0, '.dept-needs button', '先补齐建设条件')
    const leader = get('.lead-panel[open] .lead-roster button')
    if (leader) return cue('lead', ['chat'], 0, leader, '比较人选和管理方式')
    const who = get('button[data-go^="resume-"],.applicants button')
    return who
      ? cue('hire', ['deal', 'chat'], 1, who, '挑份简历，点头像面试')
      : cue('hire', ['deal', 'chat'], 0, '[data-go="candidates"]:not(.selected)', '去人才市场看看')
  }
  if (page === 'circle') {
    if (get('.interview-progress')) {
      const interview = (index: number, q: string, label: string) =>
        cue('interview', ['chat', 'bars', 'deal'], index, q, label)
      if (/^hire\d|^sign-/.test(event)) return
      if (/^(ask|screen)-/.test(event) && get('.negotiation > summary')) {
        return interview(1, '.negotiation > summary', '谈条件也占一轮，承诺要兑现')
      }
      if (/^(ask|screen)-/.test(event) || !get('.question-btn:enabled')) {
        return interview(2, '.contact-chance', '先看接受率，再决定邀约')
      }
      return interview(0, '.interview-talk > .question-btn:enabled', '挑一个问题，面试最多三轮')
    }
    if (/^hire\d|^sign-|^screen-|^ask-/.test(event)) return
    if (get('.friendship'))
      return cue(
        'network',
        ['chat', 'spark'],
        1,
        '.friendship [data-go^="coffee-"]',
        '叙旧能加交情，熟了能引荐',
      )
    if (get('.contact-trace'))
      return cue('network', ['chat', 'spark'], 1, '.contact-trace', '通过共同好友认识对方')
    return cue('network', ['chat', 'spark'], 0, '.star.near:not(.selected)', '点头像，看看共同好友')
  }
  if (page === 'rank' || page.startsWith('rank-')) {
    const assess = (i: number, q: string | HTMLElement | undefined, label: string) =>
      cue('bench', ['bars', 'cpu', 'award'], i, q, label)
    if (page === 'rank-news' || page.startsWith('rank-vs') || event.startsWith('share-')) return
    if (!page.startsWith('rank-lab'))
      return assess(0, '.score-ribbon [data-go="rank-lab"]', '去评测室测自己的模型')
    const tested = event.startsWith('test-')
      ? get(`[data-act="${event.replace('test-', 'share-')}"]`) || get('[data-act^="share-"]')
      : undefined
    if (tested) return assess(2, tested.closest<HTMLElement>('footer')!, '成绩默认保密，公开才上榜')
    const exam = get('.lab-test [data-act^="test-"]:enabled')
    if (exam) return assess(1, exam, '先花卡时跑一项评测')
    return assess(
      2,
      get('.lab-test:has(.private) footer') || get('.lab-banner'),
      get('.private') ? '公开前先看看预估排名' : '看看还剩多少空闲卡时',
    )
  }
  if (page === 'orders') {
    const order = (i: number, q: string | HTMLElement | undefined, label: string) =>
      cue('order', ['chat', 'deal', 'cpu', 'money'], i, q, label)
    if (!s.demo) return order(0, '[data-act="showcase"]', '给第一位客户演示模型')
    if (s.done && event.startsWith('order')) return
    const contract = get('.contract.live') || get('.contract:not(.live)')
    if (!contract) return order(0, '[data-act="prospect"]', '派产品部去找客户')
    const action = contract.querySelector<HTMLButtonElement>('[data-act^="order"]')!
    const o = s.orders.find((o) => 'order' + o.id === action?.dataset.act)
    if (!o) return
    if (!o.accepted) return order(1, contract.querySelector<HTMLElement>('.reqs')!, '看清验收门槛再签约')
    if (action.disabled) return order(2, action, '条件不足，留意验收期限')
    return o.work ? order(2, action, '联调会占用产品部人手') : order(3, action, '验收收尾款，留好运维费')
  }
  if (page === 'finance' || page === 'investors' || page.startsWith('vc-')) {
    const fund = (i: number, q: string | HTMLElement | undefined, label: string) =>
      cue('fund', ['wallet', 'chat', 'deal'], i, q, label)
    if (page.startsWith('vc-')) {
      if (get('.vc-choice:enabled') && !event.startsWith('meet-'))
        return fund(1, '.vc-choice:enabled', '比较承诺和出让比例再谈')
      return fund(2, '.offer-terms', '签约前看清投后持股')
    }
    if (event.startsWith('fund')) return
    const options = Array.from(root.querySelectorAll<HTMLElement>('.vc-row'))
    return fund(0, options.find((b) => b.dataset.meetable === 'true') || options[0], '选位投资人，对比条件')
  }
  if (page === 'calendar') {
    if (event === 'plus-0' || event.startsWith('coffee-'))
      return cue(
        'coffee',
        ['chat'],
        0,
        get('.coffee-card[aria-pressed="true"]') || get('.agenda-row.ink-work'),
        '点已约头像可取消叙旧',
      )
    if (event === 'plus-1' || event === 'book-night')
      return cue('story', ['date'], 0, '.cal-trail .stroll', '走到节点，月底触发故事')
    if (event === 'plus-2') return cue('health', ['activity'], 0, '.hp-box .hp-line', '体力影响下月可用时间')
    if (s.turn === 1 && s.project) return
    if (!event || event === 'calendar')
      return cue('calendar', ['date'], 0, '.cal-organizer .paint', '点加号排日程，空格留给休息')
  }
  if (page === 'stafftime') {
    return event.startsWith('assist-')
      ? cue(
          'support',
          ['activity', 'trend'],
          1,
          `.option:has([data-go="${event}"]) .shift-speed`,
          '带队效果取决于你的专长',
        )
      : cue(
          'support',
          ['activity', 'trend'],
          0,
          '[data-go^="assist-"][data-go$="-1"]:enabled',
          '拿一格时间支援部门',
        )
  }
  if (page === 'visits')
    return cue(
      'trips',
      ['date'],
      0,
      '.option [data-act^="visit-"]:enabled, .option [data-go="investors"]',
      '每月只能外出一次',
    )
  if (page === 'race')
    return cue('rivals', ['bars'], 0, '.rival-summary [data-go^="atfirm-"]:enabled', '从同行里找熟人')
  if (page === 'rent') {
    if (event === 'fleet')
      return cue('compute', ['cpu', 'money'], 1, '.fleet-figures', '确认前对比月租和等效算力')
    return cue('compute', ['cpu', 'money'], 0, '.fleet-counts', '试改总卡数，先看报价')
  }
  if (page === 'api') {
    if (event.startsWith('plan-'))
      return cue('service', ['money', 'cpu'], 1, '#cards', '线上用卡会挤占训练算力')
    return cue('service', ['money', 'cpu'], 0, '.plans .plan', '切换报价，比较预计收入')
  }
}
