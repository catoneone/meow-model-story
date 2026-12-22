import { tr, english } from './locale/index.ts'
import * as G from './game.ts'
import * as W from './world.ts'
import * as T from './training.ts'
import { apiStep, objective } from './objectives.ts'
import { dateOf } from './history.ts'
import { esc } from './view.ts'
import { face } from './sprites.ts'
import { portrait } from './founders.ts'
import { offset } from './stories.ts'
import { regions } from './content.ts'
import * as O from './offices.ts'

type Beat = [string, string]
const firstReply = [
  '我就要两个种子用户。你这群里，光管理员就有三个。',
  '实习。等他毕业了，记得把我们公司写进致谢。',
  '好。要是手机又响，你就说我在隧道里。',
  '我解释了一下午。现在他们在问，四比特的年化是多少。',
]
const pitch: Beat[][] = [
  [
    ['许晴', '咱们只有三分钟。你打算花多久讲目录？'],
    ['我', '目录？我已经删了两页了。'],
    ['许晴', '还有三页。把电脑给我，直接讲咱们在训什么。'],
  ],
  [
    ['许晴', '三分钟，六十四页。你是准备让大家看动画吗？'],
    ['我', '最后一页写了应用前景。'],
    ['许晴', '好。我们就从最后一页讲起。'],
  ],
  [
    ['陈川', '主办方刚把 Wi-Fi 密码给了你，怎么连路由器也送过来了？'],
    ['我', '他说现场缺个懂技术的。我拿的是嘉宾证啊。'],
    ['陈川', '路由器归我。台上那三分钟，你想怎么用？'],
  ],
  [
    ['许晴', '孵化器寄来了两张胸牌。一张写着创业者，一张写着投资人。'],
    ['我', '翻过来看看。'],
    ['许晴', '……背面怎么都是你的名字？那谁坐台下给咱们鼓掌？'],
  ],
]
const reactions: Record<string, Beat> = {
  '谁动了我的集群？': ['陈川', '先把现场留好。现在要决定的是，哪批任务先恢复？'],
  'Benchmark 考了 100 分': ['林澈', '题库里有个错字。我遮住答案重跑了一遍，模型连错字都背出来了。'],
  '开源，还是开个源？': ['林澈', '仓库已经有两千颗星了。我要怎么跟他们解释这张图？'],
  猫在机房里有自己的工位: ['许晴', '财务让我补签收人。可以按爪印吗？'],
  甲方说只改一个小地方: ['许晴', '我问了。下周一，指的是下周一早上九点。'],
  '凌晨三点，Loss 画了座珠峰': ['林澈', '先别动纵轴。我想知道这一步喂给了它什么。'],
  '投资人要看 AI 原生': ['许晴', '他问橘子能不能出来讲两句。你先顶一下，我去拆罐头。'],
  我的上下文里没有上下文: ['林澈', '合同第七页写了违约金。它总结出来的金额，是页码。'],
  模型说它是隔壁家的: ['许晴', '客户打过去了。那边真人客服接得还挺快。'],
  '一人公司，四十个群': ['陈川', '我数了一下，今天只有我一个人没有提交代码。也只有我没收到返工通知。'],
  '一夜爆红，账单也红了': ['陈川', '答案我可以背下来。现在谁来帮我背一下账单？'],
  '明天发版，今晚重构': ['我', '陈川，说实话。你搜的那顶帐篷，能睡几个人？'],
  '开会也要消耗 Token': ['许晴', '它们把我请回去了。说会议纪要缺一个人类签字。'],
  大厂递来一份收购意向: ['我', '没人再往白板上写字了。他们在等我开口。'],
  橘子把告警静音了: ['陈川', '别叫醒它。先把键盘从它肚子底下抽出来。'],
  '二手卡，机主说只跑过扫雷': ['陈川', '扫了三年雷，怎么连散热片都挖弯了？'],
  羊驼在群里认亲: ['林澈', '他们已经开始给模型排辈分了。我看了一眼，咱们还挺靠前。'],
  智能体给自己批了年假: ['许晴', '我联系了它的代理。代理把假条转给了我。'],
  论文只有第二作者: ['林澈', '投稿倒计时还有十二分钟。我在系统里找找共同一作。'],
  '发布会前夜，网断了': ['陈川', '手机电量百分之七。演示稿倒是满电，你选吧。'],
  '克劳德喵 Code 突然停用': ['陈川', '最后一条消息是「接下来我会帮你修复这个问题」。然后它就下线了。'],
  教师模型禁止蒸馏: ['林澈', '管线我先关了。剩下这批自有数据，得一条条查授权。'],
  英伟达集群无法续租: ['陈川', '检查点都在。新卡已经插上了，今晚先把第一个算子跑通。'],
  园区发放算力券: ['我', '申请表上就两个框，偏偏只让勾一个。'],
  国内开发者平台推荐: ['陈川', '上次首页推荐，咱们的排队页面拿了全站最高访问量。'],
  云创业额度到期: ['陈川', '我把账单最后一位遮住了。现在看起来正常多了。'],
  湾区人才争夺战: ['我', '早会上有三个人同时接到了同一位猎头的电话。'],
  数据中心限电: ['陈川', '值班工程师在电话那头等着呢。负载往哪儿挪？'],
  开源社区登上热门: ['许晴', '有人把教程翻译成了六种语言。评论区都在要可以直接跑的例子。'],
  竞品绑定办公套件: ['许晴', '客户把续费单放到一边，问我，免费的那个到底差在哪儿。'],
  一场临时的产品演示: ['许晴', '主持人正在念上一家公司的名字。再过两分钟就轮到我们。'],
  一批旧客服工单: ['林澈', '有一条工单只写了「还是不行」。前面还跟着二十个追问。'],
  一份联合研究计划: ['我', '一封邮件问署名顺序，另一封邮件问收款账号。'],
  框架更新了: ['陈川', '发布说明只有四行。兼容性问题的讨论已经翻到第八页。'],
  一场线下开发者大会: ['许晴', '展台最后一个好位置，就在免费咖啡旁边。'],
  '新一轮 API 降价潮': ['许晴', '客户刚转来一张报价单。没打字，只发了一个微笑。'],
  开发者社区邀请: ['我', '评论区已经有人在问，能不能把推理账单也晒出来。'],
  凌晨的报警消息: ['陈川', '现在出故障，叫醒的只有我。再过两个月就不一定了。'],
  长文档的盲区: ['林澈', '我把那一页挪到开头，它就答对了。'],
}
function nightLines(s: G.Game, e: W.Night): Beat[] {
  const who = s.life.roster[e.id].name
  if (!s.life.tales)
    return [
      [who, e.line],
      ['我', firstReply[s.origin]],
      ['', e.text],
    ]
  return [
    ['', e.text],
    [who, e.line],
  ]
}
function eventLines(s: G.Game): Beat[] {
  const e = G.currentEvent(s)
  if (s.turn === 2 && s.event === 0) return pitch[s.origin]
  const lines: Beat[] = [['', e.text]]
  if (reactions[e.title]) lines.push(reactions[e.title])
  return lines
}

export function officeBackdrop(s: G.Game) {
  const art = O.art(s)
  return art === 'hz-loft'
    ? '<div class="scene-office office-art living"><div class="rain-art"></div></div>'
    : `<div class="scene-office office-art ${art}"></div>`
}
function scenery(s: G.Game, night?: W.Night) {
  if (night?.art === 'noodles' && !s.region)
    return `<div class="scene-pan noodles">
    <i class="lantern-glow"></i><i class="soup-steam"></i><i class="soup-steam second"></i></div>`
  if (night && ['office', 'sf-loft'].includes(night.art)) return officeBackdrop(s)
  // Frame the night market separately from the lakeside illustration.
  const n = night
    ? night.scene === '机房走廊'
      ? 5
      : night.art === 'noodles'
        ? 7
        : 1
    : s.event === offset + 3
      ? 6
      : G.eventPhoto(s)
  return `<div class="scene-print news-atlas" style="background-position:${(n % 3) * 50}% ${Math.floor(n / 3) * 50}%"></div>`
}

export function storyPage(s: G.Game, night: boolean, choices: string) {
  const e = night ? W.night(s) : undefined
  const title = e?.name ?? G.currentEvent(s).title
  const location = e?.scene ?? (s.event === 0 ? '路演后台' : O.siteName(s))
  const when = night ? dateOf(Math.max(1, s.turn - 1)) + '　21:30' : dateOf(s.turn)
  const lines = e ? nightLines(s, e) : eventLines(s)
  return dialogue(
    lines,
    title,
    location,
    when,
    choices,
    scenery(s, e),
    e ? 'night-event sheet-night' : 'event-copy sheet-event',
    e ? '' : regions[s.region].city + ' · 虚构经营事件',
  )
}

export function huddlePage(s: G.Game) {
  const lines: Beat[] = []
  const buyer = s.clients?.find((c) => c.completed)
  lines.push([
    '许晴',
    buyer
      ? `${G.client(s, buyer.kind)}的尾款到了！我把到账截图发进群，橘子踩着键盘，回了个「再来一单」。`
      : '客户的要求我记在白板上了。下一次见面，咱们得拿能过验收的版本去。',
  ])
  const tight = G.runway(s) < 3
  const referral = s.done > 0 && !s.secondIntro && !G.blocked(s, G.showcase(s, true))
  const options: { page: string; action: string; note: string }[] = []
  const goal = objective(s)
  if (tight) {
    lines.push(['陈川', '照这个花法，账上的钱撑不到三个月。趁还有时间，得找人聊聊融资。'])
    options.push({ page: 'finance', action: '看看融资条件', note: '现金不足三个月' })
  }
  if (!s.online) {
    const step = apiStep(s)
    if (step.page === 'prepare-api') {
      lines.push([
        '林澈',
        `「${G.modelName(s)}」的能力是 ${s.stats[0]}，上线要 40。我算了份 3B 的训练方案，你看看值不值得投。`,
      ])
    } else if (step.page === 'api') {
      lines.push([
        '陈川',
        `「${G.modelName(s)}」够上线了。手里还能分 ${T.apiSlots(s)} 张卡，咱们可以先算算每月能赚多少。`,
      ])
    } else lines.push(['林澈', step.detail])
    options.push({
      ...step,
      note: step.page === 'prepare-api' ? '训练室' : step.page === 'api' ? '运营' : '准备上线',
    })
  } else if (G.service(s).overload) {
    lines.push(['陈川', 'API 刚开门就排起队了。照这速度，月底要掉声望。看看能不能调一下报价和卡数？'])
    options.push({ page: 'api', action: '调整线上容量', note: '需求过高' })
  } else {
    lines.push([
      '陈川',
      `「${G.modelName(s)}」已经在接请求了。${s.online} 张卡留在线上，月底咱们就能看到第一份用量账单。`,
    ])
  }
  if (!s.done) options.unshift({ page: 'orders', action: '核对验收条件', note: '首单' })
  else
    options.push({
      page: 'orders',
      action: referral ? '看看老客户的引荐' : '找下一笔订单',
      note: referral ? (G.introduction(s, true).kind === 2 ? '物流助手' : '数学答疑') : '订单',
    })
  if (options.length === 1 && s.ap > 0)
    options.push({ page: 'calendar', action: '安排本月日程', note: `还剩 ${s.ap} 格` })
  lines.push(['我', `我把「${goal.title}」写在白板上。接下来，咱们先忙哪件事？`])
  const answers = [...options.slice(0, 2), { page: 'home', action: '先回办公室', note: '左下角可选长期方向' }]
  return dialogue(
    lines,
    buyer ? '第一笔回款' : '散会之前',
    O.siteName(s),
    dateOf(s.turn),
    answers
      .map(
        (o) =>
          `<button class="story-answer" data-go="huddle-${o.page}"><b>${esc(o.action)}</b><span>${esc(o.note)}</span></button>`,
      )
      .join(''),
    officeBackdrop(s),
    'team-huddle',
    '',
  )
}

function dialogue(
  lines: Beat[],
  title: string,
  location: string,
  when: string,
  choices: string,
  backdrop: string,
  kind: string,
  stamp: string,
) {
  return `<section class="story-stage ${kind}" data-lines="${esc(JSON.stringify(lines))}">
    <div class="scene-back" aria-hidden="true">${backdrop}</div>
    <header class="story-top"><div><small>${when}　·　${esc(location)}</small><h2 id="dialog-title">${esc(title)}</h2></div>
    <div class="story-tools"><button data-vn="prev" disabled>‹ 上一句</button><button data-vn="auto" aria-pressed="false">▷ 自动</button></div></header>
    <button class="story-surface" data-vn="next" aria-label="继续对话"></button>
    <div class="story-bottom">
      <div class="story-answers" hidden>${choices}</div>
      <button class="story-caption" data-vn="next">
        <span class="story-by"></span>
        <span class="story-copy" aria-live="polite"></span>
        <span class="story-meta"><span class="story-count"></span><span class="story-more"></span></span>
      </button>
    </div>
    ${stamp ? `<small class="story-stamp">${esc(stamp)}</small>` : ''}
  </section>`
}

// Playback only changes the presentation. The existing choice handlers still
// commit the decision and save before showing its closing line.
export function startScene(
  root: HTMLElement,
  s: G.Game,
  motion: boolean,
  play: (key: string) => void,
  leave: () => void,
) {
  const lines: Beat[] = JSON.parse(root.dataset.lines!)
  for (const line of lines) line[1] = tr(line[1])
  const get = (q: string) => root.querySelector<HTMLElement>(q)!
  const text = get('.story-copy'),
    by = get('.story-by'),
    answers = get('.story-answers')
  const prev = get('[data-vn="prev"]') as HTMLButtonElement
  const auto = get('[data-vn="auto"]')
  const more = get('.story-more')
  const roadshow = s.turn === 2 && s.event === 0
  const night = root.classList.contains('night-event') ? W.night(s) : undefined
  const slow = motion && !matchMedia('(prefers-reduced-motion: reduce)').matches
  let index = 0,
    timer = 0,
    automatic = false,
    typing = false,
    closed = false,
    ending = false
  function stop() {
    clearTimeout(timer)
    closed = true
  }
  function waitNext() {
    if (automatic && !ending && answers.hidden)
      timer = window.setTimeout(forward, Math.max(1450, lines[index][1].length * 90))
  }
  function finish() {
    clearTimeout(timer)
    typing = false
    text.textContent = lines[index][1]
    const choosing = !ending && index === lines.length - 1
    answers.hidden = !choosing
    root.classList.toggle('choosing', choosing)
    more.textContent = choosing ? '' : ending ? '继续  ◆' : '下一句  ▾'
    if (choosing) {
      automatic = false
      auto.setAttribute('aria-pressed', 'false')
      auto.textContent = '▷ 自动'
      auto.hidden = true
    }
    waitNext()
  }
  function draw() {
    clearTimeout(timer)
    answers.hidden = true
    auto.hidden = ending
    prev.disabled = index === 0
    root.classList.remove('choosing')
    const [speaker, words] = lines[index]
    const actor =
      night && speaker === s.life.roster[night.id].name
        ? face(s.life.roster[night.id].face)
        : portrait(s, speaker)
    by.innerHTML = speaker ? actor + '<b>' + esc(speaker) + '</b>' : ''
    by.hidden = !speaker
    get('.story-count').textContent = ending ? '' : index + 1 + '  /  ' + lines.length
    more.textContent = '···'
    text.textContent = ''
    if (!slow) {
      finish()
      return
    }
    typing = true
    const chars = Array.from(words)
    let n = 0
    function type() {
      if (closed) return
      if (n >= chars.length) {
        finish()
        return
      }
      const char = chars[n++]
      text.textContent += char
      timer = window.setTimeout(type, /[，。！？….?!]/.test(char) ? 90 : english ? 13 : 25)
    }
    type()
  }
  function forward() {
    if (closed) return
    if (typing) {
      finish()
      return
    }
    if (ending) {
      stop()
      leave()
      return
    }
    if (index < lines.length - 1) {
      index++
      draw()
    }
  }
  function control(action: string) {
    if (closed) return
    if (action === 'next') forward()
    if (action === 'prev' && index > 0 && !ending) {
      index--
      draw()
    }
    if (action === 'auto' && !ending && answers.hidden) {
      automatic = !automatic
      auto.setAttribute('aria-pressed', String(automatic))
      auto.textContent = automatic ? 'Ⅱ 暂停' : '▷ 自动'
      if (!typing) {
        clearTimeout(timer)
        waitNext()
      }
    }
  }
  root.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLElement>('[data-vn]')
    if (!button) return
    e.stopPropagation()
    play('tap')
    control(button.dataset.vn!)
  })
  draw()
  return {
    stop,
    key(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return
      if (
        e.target instanceof HTMLButtonElement &&
        e.target.closest('.story-stage') &&
        ['Enter', ' '].includes(e.key)
      )
        return
      if (e.key === 'ArrowLeft' || [' ', 'Enter', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        control(e.key === 'ArrowLeft' ? 'prev' : 'next')
      }
    },
    resolve(n: number, bonus: string) {
      if (ending || closed) return
      const m = s.life.journal?.[0]
      const outcome = night?.options[n]
      ending = true
      automatic = false
      root.classList.add('resolved')
      get('.story-tools').style.visibility = 'hidden'
      answers.replaceChildren()
      let reply: Beat
      if (outcome) reply = ['', outcome.thanks]
      else if (roadshow)
        reply =
          n === 0
            ? ['许晴', '计时开始！台下第一排那个人点头了。好，下一页。']
            : ['陈川', '我把第二把椅子拉过来了。一起看日志？']
      else reply = ['我', m?.choice ?? '就这么定了。']
      lines.splice(0, lines.length, reply)
      index = 0
      get('.story-meta').insertAdjacentHTML(
        'afterbegin',
        `<strong>${esc((outcome?.gain || m?.result || '') + bonus)}</strong>`,
      )
      draw()
      get('.story-caption').focus({ preventScroll: true })
    },
  }
}
