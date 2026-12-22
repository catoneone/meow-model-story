import { localize } from './locale/index.ts'
import { makeGate, lessonOptions } from './lesson-gate.ts'
import { explain } from './literacy.ts'
import { forecast, supportPreview, studyFor, studyEstimate, type Game } from './game.ts'
import { calendarStep, firstCrew, firstCards, firstStudy, cardDay } from './tutorial.ts'
import { energyAfter } from './world.ts'
import * as T from './training.ts'
import { lesson } from './lessons.ts'
import { launchHint } from './launch-guide.ts'
import { portrait } from './founders.ts'
import { icon } from './view.ts'

// The guide observes the real controls. It never submits a job or spends a turn.
type Hint = [stage: number, selector: string, label: string, scroll?: boolean]
const fields = ['size', 'tokens', 'people', 'cards']
const train = '.ks-dock [data-go="train"], .workplace .run-chip'
const close = '.modal-title [data-go="back"]'
function next(s: Game, page: string, p: T.Plan, touched: Set<string>): Hint | undefined {
  const job = s.project
  const step = calendarStep(s)
  const planned = !step && (s.ap < s.capacity || !!job?.months)
  if (!page) {
    if (!s.gpu) return [0, '.ks-dock [data-go="rent"], .op-list [data-go="rent"]', '先去看看租卡报价']
    if (job?.finished) return [3, train, '出炉了，去取个名字']
    if (!job) return [0, train, s.archive.length ? '再开一轮预训练' : '一起训练第一个模型吧']
    if (step === 'allocate') return [1, train, '给研发腾出人手和显卡']
    if (step === 'research') return [1, '.ks-dock [data-go="rd"], .op-list [data-go="rd"]', '去研发立项']
    if (!T.reserved(s)) return [1, train, '训练暂停了，看看分配']
    if (!planned)
      return [1, '.ks-dock [data-go="calendar"], .office-hub [data-go="calendar"]', '训练时，你也能安排日程']
    return [2, '[data-go="settle"]', '到月底看训练进度']
  }
  if (page === 'rd' && step === 'research') {
    const scope = '[data-funding="data"]'
    const holder = document.querySelector(scope + '[open]')
    if (!holder) return [1, scope + ' summary', '展开「语料去重与配比」，分配人手和卡时']
    const staff = holder.querySelector<HTMLInputElement>('[data-budget="staff"]')!.valueAsNumber
    const hours = holder.querySelector<HTMLInputElement>('[data-budget="hours"]')!.valueAsNumber
    if (!staff) return [1, scope + ' [data-budget="staff"]', '拖到 0.5 人，让林澈用半个月做研发']
    if (hours < firstStudy.hours)
      return [
        1,
        scope + ' [data-budget="hours"]',
        `把每月算力拉满，让这张卡跑 ${firstStudy.hours / cardDay} 天`,
      ]
    const estimate = studyEstimate(s, 'data', { staff, hours })
    return [1, '[data-act="rd-data"]:enabled', `预计要 ${estimate.months} 个月。先立项，再去日程帮林澈一把`]
  }
  if (page === 'calendar' && job && !job.finished) {
    if (step === 'coffee') return [1, '.catchups', '约人叙旧 · 点头像，月底交情 +15']
    if (step === 'date') {
      return [1, '[data-go="plus-1"]', '咖啡约好了。再给下班后的饭局留 1 格']
    }
    if (step === 'finish-date')
      return [1, '[data-go="book-night"],[data-go="plus-1"]', '再排 1 格，月底赴约，解锁故事']
    if (step === 'exercise') return [1, '[data-go="plus-2"]', '赴约排好了。再运动 1 格，恢复 8 点体力']
    if (step === 'support') return [1, '[data-go="stafftime"]', '去支援模型部，看看项目能快多少']
    if (step) return [1, `[data-go="${step}"]`, '先减掉一格，腾点时间']
    return [
      2,
      '.cal-foot [data-go="settle"]',
      s.ap ? `余下 ${s.ap} 格自动休息，体力 ${s.life.hp} → ${energyAfter(s)}` : '日程排满了，看看月末账单',
    ]
  }
  if (page === 'stafftime' && job && s.turn === 1) {
    if (step === 'support') return [1, '[data-go="assist-1-1"]', '点一下 ＋，用 1 格时间带队清洗语料']
    const study = studyFor(s, 'data')
    if (study && s.life.assist?.[1]) {
      const { base, boost } = supportPreview(s, study)
      return [
        1,
        '.help-shifts [data-go="calendar"]',
        boost === 100 && base >= 50 && base < 100
          ? '工期 2 个月 → 1 个月，月底就能完成！回日程约朋友吧'
          : `月底预计 ${Math.floor(base * 10) / 10}% → ${Math.floor(boost * 10) / 10}%。回日程约朋友吧`,
      ]
    }
  }
  if (page === 'settle' && job && !job.finished) {
    const f = forecast(s)
    if (f.end < 0) return [2, '.modal-body [data-go="finance"]', '现金不够，先看看融资']
    if (f.due.length) return [2, '.modal-body [data-go="orders"]', '先看看要到期的订单']
    return [2, '[data-go="commit"]', '结算工资和卡租，推进一个月']
  }
  if (page !== 'train') return
  if (job?.finished)
    return touched.has('name')
      ? [3, '[data-job="publish"]', '启用它，随时能换']
      : [3, '#model-name', '给你的模型起个名字']
  if (job) {
    if (step === 'allocate') return [1, '[data-job="allocate"]:enabled', '确认调整，留半个人月和显卡给研发']
    if (!T.reserved(s)) {
      if (!T.slots(s)) return [1, '.assist [data-go="rent"]', '先腾出一张卡']
      if (!p.cards) return [1, '[data-field="cards"][data-value="1"]', '分一张卡继续跑']
      if (!T.crewLimit(s)) return [1, '.assist [data-go="rd"]', '研发占满了人手']
      return [1, '[data-job="allocate"]:enabled', '恢复训练']
    }
    return [1, close, '已经开跑，回办公室吧']
  }
  if (!T.crewLimit(s)) return [0, '.assist [data-go="rd"]', '给训练留半个人月']
  if (!T.slots(s)) return [0, '.assist [data-go="rent"]', '先腾出一张卡']
  const invalid =
    !Number.isFinite(p.size) || p.size < 0.5 || p.size > T.maxSize || !Number.isInteger(p.size * 2)
      ? 0
      : !Number.isInteger(p.tokens) || p.tokens < 1 || p.tokens > 2 * T.corpus(s)
        ? 1
        : T.crewError(s, p)
          ? 2
          : !Number.isInteger(p.cards) || p.cards < 1 || p.cards > T.slots(s)
            ? 3
            : -1
  const n = invalid >= 0 ? invalid : fields.findIndex((key) => !touched.has(key))
  if (n >= 0) {
    const limit = Math.min(T.corpus(s), T.dataTarget(p))
    // Prefer an available preset. A slider may have placed the draft far outside
    // the visible choices or beyond the available clean corpus.
    const samples = Array.from(
      document.querySelectorAll<HTMLButtonElement>('[data-field="tokens"]:not([hidden])'),
      (b) => Number(b.dataset.value),
    ).filter((v) => v <= limit)
    const size = samples.length ? Math.max(...samples) : limit
    const split = s.turn === 1 && !s.archive.length
    const values = [
      1,
      size,
      split ? firstCrew(s) : Math.min(1, T.crewLimit(s)),
      split ? firstCards(p.size, T.slots(s)) : Math.min(T.slots(s), 2),
    ]
    const field = fields[n],
      value = values[n]
    const labels = [
      '先试试 1B 小模型',
      `给它 ${T.scaleName(size)} 语料`,
      split ? `训练分 ${value} 人，留人做研发` : value === 1 ? '分一位同事来带训练' : '先分半个人月',
      split ? `拨 ${value} 张卡训练，剩下的留给研发` : `拨 ${value} 张卡跑一轮`,
    ]
    const fallback = [
      '先用 1B 试跑',
      `语料不够，试试 ${T.scaleName(size)}`,
      `先分 ${value} 人`,
      `先用 ${value} 张卡`,
    ]
    const pick = `[data-field="${field}"][data-value="${value}"]:not([hidden])`
    const visible = document.querySelector(pick)
    return [0, visible ? pick : '#param-' + field, invalid >= 0 ? fallback[n] : labels[n]]
  }
  if (T.reason(s, p))
    return [0, '#estimate .project-budget [data-go="finance"],#estimate [data-job="launch"]', '看看还缺什么']
  const months = T.estimate(s, p).months
  return [0, '[data-job="launch"]', `预计 ${months} 个月，开跑吧`]
}

// Office dialogue hands the player straight to the same live controls as the dock.
function firstDay(s: Game, stage: number, touched: Set<string>) {
  if (s.archive.length || (s.turn !== 1 && !s.project?.finished)) return ''
  const reply = (go: string, label: string) => `<button data-go="${go}">${label}</button>`
  let speaker = '',
    line = '',
    responses = ''
  if (!s.gpu) {
    speaker = '陈川'
    line = '人到齐了，显卡还一张都没有。林澈想先跑个小模型，咱们去算算租几张？'
    responses = reply('rent', '看看租卡报价')
  } else if (!s.project && !touched.has('opened')) {
    const compare = touched.has('compare')
    speaker = compare ? '陈川' : '林澈'
    if (compare) {
      const cards = firstCards(3, s.gpu)
      const trial = { ...T.planFor(s), size: 3, tokens: 40, people: firstCrew(s), cards }
      line =
        (s.tutorial?.literacy === 0 ? '3B 有 30 亿个参数。' : '3B 配 40B 语料。') +
        `用 ${cards} 张卡训练要 ${T.estimate(s, trial).months} 个月，剩下的卡可以同时做研发。`
    } else {
      line = [
        '许晴把文档发来了。第一版，先用 1B 小模型跑通？',
        '这回不用排队了。先训个 1B 的，试试老师那套题？',
        '陈川把断点续训装好了。咱们先拿 1B 试跑？',
        '老板，第一笔仓位怎么开？先训个 1B 的？',
      ][s.origin]
      if (s.tutorial?.literacy === 0)
        line = '先做个 1B 的小模型？1B 就是 10 亿个参数，起步少花点钱，早点给客户看。'
    }
    if (!compare) line = `${s.gpu} 张卡到位了！` + line
    responses =
      reply('first-1', compare ? '还是先试 1B' : '好，先试 1B') +
      (compare ? reply('first-3', '试试 3B') : reply('first-compare', '3B 要多久？'))
  } else if (s.project?.finished && stage === 3) {
    speaker = '林澈'
    line = '训练跑完了！文件还叫「最终版_真的最终版」。你来取个名字？'
    responses = reply('train', '我来取名')
  } else if (calendarStep(s) === 'allocate') {
    speaker = '陈川'
    line = '林澈还想研究怎么清洗语料。训练挪一点人手和卡出来，两个项目就能一起跑。'
    responses = reply('train', '调整训练分配')
  } else if (calendarStep(s) === 'research') {
    speaker = '林澈'
    line = '同一篇文章，我都读第八遍了。给我半个月和一张卡试试去重？下次训练还能调编程、数学的比例。'
    responses = reply('rd', '去研发立项')
  } else if (calendarStep(s) === 'support') {
    speaker = '林澈'
    const { base } = supportPreview(s, studyFor(s, 'data')!)
    line = `照现在的人手，月底能做到 ${Math.floor(base * 10) / 10}%。你来帮我定一下，转载和原文该留哪一篇？`
    responses = reply('calendar', '排日程，支援模型部')
  } else if (s.project && stage === 1 && T.reserved(s)) {
    speaker = '许晴'
    line =
      s.ap < s.capacity
        ? '训练还在跑。咱们接着把这个月的日程排完吧。'
        : '方夏喊你月底去吃面。白天也约个老朋友喝咖啡吧，别整个月都盯着训练曲线。'
    responses = reply('calendar', '排我的日程')
  } else return ''
  return `<div class="desk-talk"><div class="desk-words">${portrait(s, speaker)}<div class="desk-script">
 <div class="desk-head"><b>${speaker}</b></div>
 <p id="coach-copy" role="status">${line}</p></div></div>
 <div class="desk-replies">${responses}</div></div>`
}

// On first contact, a colleague explains the tradeoff. Later steps stay short.
const advice: Record<string, [string, string]> = {
  'goals-0': ['许晴', '白板上的计划都在这儿。拿不准下一步做什么，就来看看。'],
  'goals-1': ['许晴', '想先做生意、练模型，还是带团队？随时能换，已经做的都算数。'],
  'goals-2': ['许晴', '每个里程碑下面都有几件可以动手做的事。'],
  'research-0': ['林澈', '我想先清洗语料。做完「语料去重与配比」，下次预训练就能偏重编程或数学了。'],
  'atlas-0': ['林澈', '想做的技术还差一步？顺着连线往回找，先补前置研究。'],
  'trial-0': ['林澈', '正式立项前先拿小样本练手。实验做得好，团队能少走弯路。'],
  'specialize-0': ['林澈', '代码多喂一点，编程会更强。别的科目就得让出些份额。'],
  'weights-0': ['林澈', '客户想要代码版？从这里接着练，原来的模型还能留着接单。'],
  'hire-0': ['许晴', '简历上个个都写着「主导」。咱们挑个人，问问他到底做了哪一段。'],
  'interview-0': ['许晴', '问一次就少一次机会。是先聊项目看本事，还是问问他为什么想走？'],
  'expansion-0': ['陈川', '扩部门要看人手和预算。把大家都派去做项目，月底就没空搞建设了。'],
  'lead-0': ['许晴', '找个能跟团队合拍的人带队，同样的人手，项目也能做得更快。'],
  'office-0': ['许晴', '工位快坐满时，招人和士气都受影响。搬家前先看看下月房租。'],
  'network-0': ['许晴', '我能帮你介绍朋友。先约认识的人聊聊，熟了才好开口。'],
  'bench-0': ['林澈', '客户要的是能干活的模型。拿同一套题跟同行比比，先挑客户在意的那科。'],
  'bench-1': ['陈川', '一张卡跑一小时，算一个卡时。先用空闲的卡测，分数可以留在公司里。'],
  'order-0': ['许晴', '有位老客户愿意拿自己的文档来试。演示过关，才肯把订单给咱们。'],
  'fund-0': ['许晴', '钱能多撑几个月，可股份也要分出去。先找愿意见我们的投资人。'],
  'support-0': ['林澈', '你来带队，我能省些协调时间。不过见投资人就得少排一场了。'],
  'calendar-0': ['许晴', '见人、带队、休息都得你自己来。排满了，下个月可能没精神。'],
  'trips-0': ['许晴', '这月只能出门跑一场，见投资人还是认识客户，你来定。'],
  'rivals-0': ['许晴', '这家刚发布新模型。翻翻他们的团队，看有没有老同事。'],
  'compute-0': ['陈川', '咱们按整批付月租。填 8 张就是一共要 8 张，别把现有的再加一遍。'],
  'service-0': ['陈川', '客户通过 API 调用模型。定价影响需求，留给线上的卡决定每月能接多少。'],
}
export function makeCoach(dialog: HTMLDialogElement, persist: () => void) {
  const gate = makeGate()
  let event = ''
  let previousPage = ''
  const touched = new Set<string>()
  let draw = 0,
    anchor: HTMLElement | undefined,
    tip: HTMLElement | undefined
  function clear() {
    gate.clear()
    cancelAnimationFrame(draw)
    anchor?.classList.remove('coach-target')
    anchor?.removeAttribute('aria-describedby')
    tip?.remove()
    tip = anchor = undefined
  }
  function place() {
    if (!anchor || !tip || !anchor.isConnected) return
    const r = anchor.getBoundingClientRect()
    const sheet = dialog.open ? dialog.getBoundingClientRect() : null
    const mid = r.left + r.width / 2
    const center = r.top + r.height / 2
    const hit = document.elementFromPoint(mid, center)
    const shown =
      // The loading curtain can cover a resumed lesson until the assets finish.
      !!hit?.closest('#boot') ||
      tip.dataset.lesson === 'goals' ||
      anchor.contains(hit) ||
      anchor.inert ||
      !!tip.querySelector('button') ||
      anchor.dataset.go === 'settle'
    tip.style.visibility = shown ? 'visible' : 'hidden'
    const width = tip.offsetWidth,
      height = tip.offsetHeight
    const left = Math.max(7, Math.min(innerWidth - width - 7, mid - width / 2))
    const below =
      r.top < height + 21 ||
      ((!!anchor.dataset.budget ||
        anchor.dataset.act === 'rd-data' ||
        anchor.dataset.act?.startsWith('share-') ||
        anchor.dataset.act?.startsWith('api') ||
        !!anchor.dataset.field ||
        anchor.dataset.job === 'launch' ||
        anchor.dataset.job === 'publish' ||
        r.top < innerHeight * 0.32) &&
        r.bottom + height + 22 < innerHeight)
    const y = Math.max(6, Math.min(innerHeight - height - 6, below ? r.bottom + 14 : r.top - height - 14))
    tip.classList.toggle('offscreen', r.top >= innerHeight || r.bottom <= 0)
    tip.style.left = left - (sheet?.left || 0) + 'px'
    tip.style.top = y - (sheet?.top || 0) + 'px'
    tip.style.setProperty('--beak', Math.max(12, Math.min(width - 14, mid - left)) + 'px')
    tip.classList.toggle('below', below)
  }
  document.addEventListener('scroll', place, true)
  window.addEventListener('resize', place)
  dialog.addEventListener('animationend', place)
  function show(s: Game, page: string, draft: T.Plan) {
    clear()
    const command = event
    event = ''
    if (s.ending || (!s.coaching && s.tutorial?.quiet)) return
    const changed = previousPage !== page
    previousPage = page
    const parent = dialog.open ? dialog : document.body
    if (s.coaching && page === 'firstlease') {
      gate.restrict(parent, Array.from(parent.querySelectorAll<HTMLElement>('.first-fleet button:enabled')))
      return
    }
    if (page === 'train') touched.add('opened')
    const intro = s.coaching ? next(s, page, draft, touched) : undefined
    const flow = !intro && s.tutorial?.launch ? launchHint(s, page, parent) : undefined
    const extra =
      !flow && !intro && s.tutorial && !s.tutorial.quiet && (dialog.open || !page)
        ? lesson(parent, s, page, command)
        : undefined
    if (!intro && !extra && !flow) return
    const seen = s.tutorial?.seen
    // Save individual steps, so leaving the leaderboard before running a test
    // doesn't consume the later cue about keeping the result private.
    const step = extra ? extra.topic + '-' + extra.index : ''
    if (extra && (seen?.includes(extra.topic) || (step !== 'goals-0' && seen?.includes(step)))) return
    const [stage, selector, label, scroll = true] = intro ?? [
      extra?.index ?? 0,
      '',
      flow?.label ?? extra!.label,
      true,
    ]
    const trail = extra?.steps ?? (['cpu', 'date', 'clock', 'save'] as const)
    // Keep naming and saving together, even with the phone keyboard open.
    if (intro && page === 'train' && s.project?.finished) {
      const row = parent.querySelector('.name-run')
      const actions = parent.querySelector('[data-job="publish"]')?.closest('.buttons')
      if (row && actions && row.nextElementSibling !== actions) row.after(actions)
    }
    const target =
      flow?.target ??
      extra?.target ??
      Array.from(parent.querySelectorAll<HTMLElement>(selector)).find(
        (el) => el.getClientRects().length && !el.matches(':disabled,[data-locked]'),
      )
    if (!target || target.hasAttribute('data-locked')) return
    // The translated layout can change the target's scroll position on small screens.
    localize(parent)
    if (
      scroll &&
      dialog.open &&
      !(document.activeElement?.id === 'model-name' && target.dataset.job === 'publish')
    ) {
      const r = target.getBoundingClientRect()
      if (
        (target.dataset.budget &&
          target.closest('.trial-budget') &&
          (r.top < 278 || r.bottom > innerHeight - 190)) ||
        (changed && (!!extra || !!flow) && r.top > innerHeight * 0.84) ||
        r.top < (parent.querySelector('.modal-title')?.getBoundingClientRect().bottom ?? 0) + 8 ||
        !target.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) ||
        r.bottom > innerHeight - 14
      )
        target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
    }
    anchor = target
    anchor.classList.add('coach-target')
    anchor.setAttribute('aria-describedby', 'coach-copy')
    tip = document.createElement('aside')
    tip.className = 'coach'
    tip.dataset.lesson = extra?.topic || 'training'
    if (flow) {
      tip.classList.add('briefing', 'launch-talk')
      tip.dataset.lesson = flow.topic
      tip.innerHTML =
        portrait(s, flow.speaker) +
        `<span class="scene-copy" id="coach-copy" role="status"><b>${flow.speaker}<small>${flow.section}</small></b>${label}${flow.reply ? `<button data-go="${flow.reply[0]}">${flow.reply[1]} ›</button>` : ''}</span>`
      parent.append(tip)
      gate.restrict(parent, [...flow.allowed, ...tip.querySelectorAll('button')])
      place()
      draw = requestAnimationFrame(place)
      return
    }
    const face =
      document.querySelector('.ks-identity .ks-o0')?.outerHTML ||
      '<b class="whiskers" aria-hidden="true"></b>'
    const talk = !page && intro ? firstDay(s, stage, touched) : ''
    const speaker =
      step === 'goals-2' && target.matches('.aim-row') && parent.querySelector('.aim-tech')
        ? ['林澈', '训练时也能做研发。点研发项目看预算，点科技树找前置。']
        : step === 'order-0' && s.life.tales > 0 && !s.demo && !s.interviewedClient
          ? ['许晴', '方夏饭局上提到的那位客户发来样本了。咱们试试给他跑一遍？']
          : step === 'research-0' && !target.closest('[data-funding="data"]')
            ? ['林澈', '训练和研发都要用人和卡。留给研究的资源越多，项目通常做得越快。']
            : advice[step]
    const story = speaker
      ? `${portrait(s, speaker[0])}<span class="scene-copy" id="coach-copy" role="status"><b>${speaker[0]}</b>${speaker[1]}<strong>${label}</strong></span>`
      : ''
    if (talk) tip.classList.add('conversation')
    const subject = extra
      ? step
      : page === 'train'
        ? target.dataset.field || target.dataset.param || target.dataset.job || ''
        : ''
    const note = explain(s.tutorial?.literacy, subject, Number(target.dataset.value))
    if (speaker) tip.classList.add('briefing')
    if (extra?.topic === 'goals') tip.classList.add('launch-talk', 'goal-intro')
    else if (note) tip.classList.add('explaining')
    tip.innerHTML =
      talk ||
      story ||
      `${face}<span><strong id="coach-copy" role="status">${label}</strong>${note ? `<span class="lesson-note">${note}</span>` : ''}<span class="coach-trail" aria-hidden="true">${trail.map((kind, i) => `<i class="${i < stage ? 'done' : i === stage ? 'current' : ''}">${icon(i < stage ? 'check' : kind, 14)}</i>`).join('')}</span></span>`
    parent.append(tip)
    let choices: HTMLElement[]
    if (talk) {
      choices = Array.from(tip.querySelectorAll<HTMLButtonElement>('.desk-replies button'))
      // A highlighted shortcut is equivalent only if it chooses the exact same reply.
      if (target.dataset.go && choices.some((b) => b.dataset.go === target.dataset.go)) choices.push(target)
      else {
        target.classList.remove('coach-target')
        tip.classList.add('reply-only')
      }
    } else if (extra) {
      const { enabled, confirm } = lessonOptions(parent, step, target)
      choices = enabled
      if (confirm) {
        const accept = document.createElement('button')
        accept.type = 'button'
        accept.dataset.lessonChoice = step
        accept.textContent = confirm
        tip.append(accept)
        choices.push(accept)
      }
    } else if (page === 'calendar') {
      const schedule = target.matches('.catchups')
        ? '.coffee-card'
        : target.dataset.go === 'settle'
          ? '.agenda-lines .cal-counter button,.coffee-card,.cal-tag,.cal-foot [data-go="settle"]'
          : `[data-go="${target.dataset.go}"]`
      choices = Array.from(parent.querySelectorAll<HTMLElement>(schedule)).filter(
        (el) => !el.matches(':disabled,[data-locked]'),
      )
    } else {
      choices = [target]
      if (
        page === 'rd' &&
        calendarStep(s) === 'research' &&
        (target.dataset.budget === 'hours' || target.dataset.act === 'rd-data')
      ) {
        choices.push(...parent.querySelectorAll<HTMLInputElement>('.trial-budget [data-budget]'))
      }
      if (target.dataset.job === 'publish') {
        const name = parent.querySelector<HTMLElement>('#model-name')
        if (name) choices.push(name)
      }
    }
    localize(tip)
    const current = tip
    gate.restrict(
      parent,
      choices,
      extra
        ? () => {
            if (seen && !seen.includes(step)) {
              seen.push(step)
              persist()
            }
            // Controls like a leader portrait update in place without re-rendering the page.
            queueMicrotask(() => {
              if (tip === current) clear()
            })
          }
        : undefined,
    )
    place()
    draw = requestAnimationFrame(place)
  }
  return {
    clear,
    show,
    note: (cmd: string) => {
      event = cmd
    },
    reset: () => {
      event = ''
      previousPage = ''
      clear()
      touched.clear()
    },
    mark: (key: string) => touched.add(key),
  }
}
