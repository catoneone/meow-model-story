import * as G from './game.ts'
import * as T from './training.ts'
import * as B from './assessment.ts'
import { departments } from './content.ts'

type Reply = [string, string]
const meet: Reply = ['guide-order', '去见客户']
const hire: Reply = ['guide-team', '去看团队']
const operate: Reply = ['guide-price', '去运营']
const finish: Reply = ['guide-free', '回办公室碰个头']

export function launchHint(s: G.Game, page: string, scope: HTMLElement) {
  const stage = s.tutorial?.launch
  if (!stage || s.review || s.life.ready || s.event !== -1 || s.ending) return
  const get = (q: string) =>
    Array.from(scope.querySelectorAll<HTMLElement>(q)).filter(
      (el) => el.getClientRects().length && !el.matches(':disabled,[data-locked]'),
    )
  const dock = (key: string) => `:is(.ks-dock,.op-list) [data-go="${key}"]`
  const first = get('.modal-title, #dialog-title')[0] || get(dock('orders'))[0]
  function hint(topic: string, q: string, label: string, reply?: Reply, read = false, also = '') {
    const targets = get(q)
    const target = targets[0] ?? first
    if (!target) return
    const i = ['debut', 'bench'].includes(topic)
      ? 0
      : topic === 'order'
        ? 1
        : ['hire', 'interview'].includes(topic)
          ? 2
          : 3
    return {
      topic,
      label,
      target,
      reply,
      section: ['1 / 4　评测', '2 / 4　首单', '3 / 4　招聘', '4 / 4　运营'][i],
      speaker: ['林澈', '许晴', '许晴', '陈川'][i],
      allowed: [...(read ? [] : targets), ...(also ? get(also) : [])],
    }
  }
  if (stage === 'test' || stage === 'score') {
    if (!page)
      return hint(
        'debut',
        dock('orders'),
        stage === 'score'
          ? '成绩出来了。咱们先看看，再决定要不要公开。'
          : '客户想试用新模型。先跑一项评测，摸摸底，别让客户替咱们找 bug。',
        ['rank-lab', stage === 'score' ? '查看成绩' : '去评测室'],
        true,
      )
    const test = '.lab-test [data-act^="test-"]:enabled'
    if (stage === 'test' && get(test).length)
      return hint(
        'bench',
        test,
        `还剩 ${T.free(s).toLocaleString('en-US')} 卡时。挑一项跑，结果先只有咱们能看。`,
      )
    const share = '.lab-test [data-act^="share-"]:enabled'
    const button = get(share)[0]
    if (button) {
      const exam = B.exams.find((e) => button.dataset.act === `share-${s.currentId}-${e.key}`)
      const result = s.exams?.find((r) => r.model === s.currentId && r.key === exam?.key)
      const mark = exam && result ? `${exam.name} 跑了 ${B.formatted(result.value, exam)}。` : ''
      return hint('bench', share, mark + '公开后名次会影响声望。也可以只给客户看演示。', [
        'guide-order',
        '保密，去见客户',
      ])
    }
    return hint(
      'bench',
      '.lab-banner',
      stage === 'test' ? '剩余卡时不够，等下个月再测。先给客户做个演示。' : '先带着这版模型去见客户。',
      meet,
      true,
    )
  }
  if (stage === 'order') {
    if (!page) return hint('order', dock('orders'), '客户发来了样本。去订单里看看能不能接。')
    if (page !== 'orders')
      return hint(
        'order',
        '.lab-test:has(.shared) footer',
        '成绩已经公开。客户更想知道，这个模型能干好他们的活吗？',
        meet,
        true,
      )
    if (!s.demo && get('[data-act="showcase"]:enabled').length)
      return hint('order', '[data-act="showcase"]', '先用客户的样本做演示。他们看过效果，才会把合同发过来。')
    const o = s.orders.find((x) => x.accepted) ?? s.orders[0]
    if (o) {
      const action = `[data-act="order${o.id}"]:enabled`
      const rating = G.orderSkills(s, o)
      const enough = G.qualified(s, o) && o.need.every((v, i) => rating[i] >= v)
      if (enough && get(action).length)
        return hint(
          'order',
          action,
          !o.accepted
            ? `指标够了！签约先收 30% 预付款，合计 ${G.money(G.deposit(o))}。记得在截止前交付。`
            : o.work
              ? '客户的系统还没接通。派产品部联调，占用 0.25 人。'
              : `验收通过就能收尾款 ${G.money(o.price - G.deposit(o))}，另扣部署费。点交付试试。`,
        )
      return hint(
        'order',
        '.contract .reqs',
        !enough
          ? '指标还差一点，先别承诺交付。看看谁能帮上忙。'
          : G.waiting(s, o)
            ? '客户还在测试，下月再验收。先看看团队。'
            : '本月还做不了这一步，去看看团队的人手。',
        hire,
        true,
      )
    }
    return hint('order', '.product-hours', '暂时没有可签的合同。去看看产品部还能派谁跑客户。', hire, true)
  }
  if (stage === 'team') {
    const bottleneck = departments
      .map((name, i) => ({ name, ...G.staffing(s, i) }))
      .sort((a, b) => a.left - b.left)[0]
    if (!page || page === 'orders')
      return hint(
        'hire',
        page ? '.product-hours [data-go="hire"]' : dock('hire'),
        `${s.done ? '首单交付了！' : ''}产品部本月还剩 ${G.staffing(s, 0).left / 2} 人可用。点开团队，看看哪里最缺人。`,
      )
    if (page === 'hire') {
      const who = 'button[data-go^="resume-"], .applicants button'
      if (get(who).length) return hint('hire', who, '挑一份简历。看看做过什么项目，再听本人怎么说。')
      const market = '[data-go="candidates"]:not(.selected)'
      if (get(market).length)
        return hint(
          'hire',
          market,
          `${bottleneck.name}只剩 ${bottleneck.left / 2} / ${bottleneck.max / 2} 人可用。去人才市场看看能补谁。`,
        )
    }
    if (page === 'circle') {
      const ask = '.interview-talk > .question-btn:enabled'
      if (!get('.interview-talk p').length && get(ask).length)
        return hint('interview', ask, '最多聊三轮。想核实技术经历，还是先问为什么想换工作？')
      const offer = '[data-act^="hire"]:enabled,[data-act^="sign-"]:enabled'
      const chance = get('.contact-chance strong')[0]?.textContent
      const odds = chance && /^\d+%$/.test(chance) ? '接受率 ' + chance + '。' : ''
      const more = ask + ', .negotiation summary, .negotiation .question-btn:enabled'
      return hint(
        'interview',
        get(offer).length ? offer : '.contact-chance',
        odds +
          (get(offer).length ? '可以发邀约，也可以先把签字费留给运营。' : '暂时无法邀约，先去看看运营。') +
          (get(ask).length ? '想再了解些就接着问。' : ''),
        ['guide-price', '暂不邀约，去运营'],
        !get(offer).length,
        more,
      )
    }
    return hint('hire', '.modal-title', '这一轮暂时没人可面试，下月再看。去算算上线成本。', operate, true)
  }
  if (stage === 'finish')
    return hint(
      'service',
      page ? '.allocation.forecast' : dock('api'),
      `API 已上线，占用 ${s.online} 张卡，还能分配 ${T.idle(s)} 张。月底看实际收入。许晴在群里喊我们了。`,
      finish,
      true,
    )
  if (page !== 'api')
    return hint(
      'service',
      page ? '.contact-chance, .modal-title' : dock('api'),
      '接单赚的是项目款。开放 API 后，客户每次调用都能带来收入。来算一笔账。',
      operate,
      true,
    )
  const plans = '.plans .plan'
  if (stage === 'price')
    return hint('service', plans, '先选报价。降价能吸引更多人，涨价能提高单次收入。先试算，不扣钱。')
  if (stage === 'cards' && T.apiSlots(s))
    return hint(
      'service',
      '#cards',
      `可用 ${T.free(s).toLocaleString('en-US')} 卡时。上线要按整张留卡，每张 ${G.HOURS} 卡时，最多分 ${T.apiSlots(s)} 张。`,
    )
  const launch = '[data-act^="api"]:enabled'
  const deficit = [
    s.stats[0] < 40 ? '模型能力差 ' + (40 - s.stats[0]) + ' 点' : '',
    s.stats[2] < 60 ? '可靠性差 ' + (60 - s.stats[2]) + ' 点' : '',
  ]
    .filter(Boolean)
    .join('，')
  const ok = get(launch).length > 0
  const warning = deficit
    ? deficit + '，回去试试更大的底座或后训练。'
    : !T.apiSlots(s)
      ? '没有空闲整卡，下月再部署。'
      : '当前条件还不足，先按试算看收支。'
  return hint(
    'service',
    ok ? launch : '.allocation.forecast',
    ok
      ? `看扣掉卡租后还剩多少。首次上线要付 ${G.money(G.apiLaunchFee)}，也可以暂缓。`
      : warning + '试算不会扣费或占卡。',
    ok ? ['guide-free', '暂缓上线，回去碰头'] : finish,
    !ok,
    '#cards,' + plans,
  )
}
