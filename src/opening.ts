import { experience, promises, type Familiarity } from './literacy.ts'
import { defaultName } from './naming.ts'
import { english, languageMenu } from './locale/index.ts'
import * as G from './game.ts'
import * as W from './world.ts'
import * as T from './training.ts'
import { origins, regions } from './content.ts'
import { dateOf } from './history.ts'
import { branch, livingRoom } from './loft.ts'
import { spotFor } from './actors.ts'
import { avatar, groupChat, introductions, portrait, type Line } from './founders.ts'
import { control, icon, esc, sprite } from './view.ts'

const sky = `<div class="title-sky" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 31.413 + 2) % 100}%;top:${(i * 21.71 + 5) % 55}%;--delay:-${(i * 3.35) % 8}s;--d:${4 + (i % 7)}px"></i>`).join('')}</div>`
const soundKey = (sound: boolean) => control(sound ? 'on' : 'off', 'sound', sound ? '关闭音效' : '开启音效')
export function title(resume: G.Game | null, checkpoint: boolean, sound: boolean) {
  const item = (id: string, text: string, extra = '') =>
    `<button data-go="${id}" class="title-item"><i aria-hidden="true"></i><span>${text}${extra}</span></button>`
  return `<main class="title-screen">
 ${languageMenu()}
 <div class="startup-rooftop" aria-hidden="true"></div>
 <div class="startup-portrait-cover" aria-hidden="true"></div>${sky}
 <div class="title-controls">${control('album', 'album', '创业相册')}${soundKey(sound)}${control('help', 'help', '玩法手册')}</div>
 <div class="title-center">
 <h1 class="startup-wordmark" aria-label="大模型物语">${english ? '<span>Meow</span><span>Model Story</span>' : ''}</h1>
 <nav class="title-actions" aria-label="标题菜单">
 ${resume ? item('resume', '继续游戏', `<small>${esc(resume.name)}　${dateOf(resume.turn)}</small>`) : ''}
 ${item('new', '新游戏')}
 ${checkpoint ? item('load-confirm', '读取存档') : ''}
 ${item('settings', '游戏设置')}
 </nav>
 </div></main>`
}

export function roomArt(s: G.Game, interactive = true) {
  const scene = T.scene(s)
  const layer = scene === 'hz-loft' ? livingRoom() : branch(scene)
  return `<div class="office-art living ${scene}" data-city="${s.region}" ${interactive ? '' : 'inert aria-hidden="true"'}>${layer}
 ${interactive ? `<button data-go="cat" class="spot cat" ${spotFor(scene, 4)} aria-label="摸摸橘猫"></button>` : ''}</div>`
}
const perks = [
  '产品部 Lv.2　·　自带种子用户',
  '模型部 Lv.2　·　自带数理题库',
  'Infra 部 Lv.2　·　首租可选 8 卡',
  '自投 $14M，含 $12.6M 训练专款',
]
const compactPerks = ['产品部 Lv.2', '模型部 Lv.2', '首租 8 卡', '自投 $14M']
const landmark = (i: number) =>
  `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${i ? 'M2 17h20M6 5v15M18 5v15M2 12Q5 11 6 6Q12 18 18 6Q19 11 22 12M10 12v5m4-5v5' : 'M12 2v3l-7 4h14l-7-4M8 9v2l-4 3h16l-4-3V9M7 14v3l-4 3h18l-4-3v-3M12 14v6M10 20v2m4-2v2'}"/></svg>`
const birthplace = (s: G.Game) =>
  regions
    .map(
      (r, i) =>
        `<button data-go="region-${i}" aria-pressed="${s.region === i}">
${landmark(i)}${r.city}</button>`,
    )
    .join('')
function comparison(s: G.Game) {
  const num = G.compact
  const item = (img: 'coin' | 'gpu' | 'team', label: string, n: string) =>
    `<span>${sprite(img)}<span><small>${label}</small><b>${n}</b></span></span>`
  return `${item('coin', '启动现金', num(s.cash))}${item('gpu', '首租可选', '最多 ' + G.firstFleet(s) + ' × ' + T.chipName(s))}${item('team', '租卡前月支出', num(-G.forecast(s).delta))}${icon('right', 18)}`
}
const tradeoff = (s: G.Game) =>
  s.region ? '扩卡快，订单报价高 40%，团队薪资较高。' : '用人成本较低，首租现货即到，后续扩卡需留意交期。'
function roster(s: G.Game) {
  return origins
    .map(
      (_, i) => `<button class="origin-pick" data-go="origin-${i}" aria-pressed="${s.origin === i}">
 ${avatar(i)}<span><b>${W.founderTitle(s, i)}</b><small>${perks[i]}</small><small class="short-perk">${compactPerks[i]}</small></span><i class="origin-check">${icon('check', 16)}</i></button>`,
    )
    .join('')
}
type WelcomeStep = 'city' | 'origin' | 'ready' | 'level'
export function welcome(root: HTMLElement, s: G.Game, step: WelcomeStep = 'city', level: Familiarity = 0) {
  root.querySelectorAll<HTMLButtonElement>('.ai-level button').forEach((el, i) => {
    el.setAttribute('aria-pressed', String(i === level))
  })
  const quote = root.querySelector<HTMLElement>('.quote')!
  const hint = step !== 'ready'
  quote.classList.toggle('welcome', hint)
  if (hint) {
    quote.innerHTML = `<i aria-hidden="true" class="ks-obj greeter">🐱</i><span>${step === 'level' ? promises[level] : step === 'city' ? '先选座城市，再挑个出身吧！' : '换个出身，看看钱和卡有多少。'}</span>`
  } else quote.textContent = origins[s.origin].quote
}
export function creation(s: G.Game, sound: boolean) {
  return `<main class="creation">${sky}
 <div class="creation-inner">
 <header><button data-go="title" class="home-key" aria-label="返回标题">${icon('arrow', 24)}</button>
 <h1>创办公司</h1><span class="create-rule"></span><div class="title-controls">${soundKey(sound)}${control('settings', 'settings', '游戏设置')}</div></header>
 <div class="create-grid">
   <section class="create-setting">
     <div class="city-heading"><div class="pick-locations" role="group" aria-label="创业地点">${birthplace(s)}</div><span class="start-stamp">${english ? 'Dec 2022' : '2022 <b>年</b> 12 <b>月</b>'}</span></div>
     <div class="scene create-view">${roomArt(s)}</div>
     <div class="create-info">
       <p class="quote" aria-live="polite">${origins[s.origin].quote}</p>
       <button class="initial-numbers" data-go="preview" aria-label="查看开局条件">${comparison(s)}</button>
       <p class="tradeoff">${icon('info', 15)}<span>${tradeoff(s)}</span></p>
     </div>
   </section>
   <section class="create-form">
     <label for="start-name">公司名称</label>
     <div class="start-field"><i class="brand-mark" aria-hidden="true"></i><input id="start-name" maxlength="12" autocomplete="off" value="${esc(s.name)}" placeholder="${defaultName}"><button type="button" class="roll-name" data-go="random-name" aria-label="随机公司名" title="随机公司名">${icon('dice', 22)}</button></div>
     <div class="origin-line"><h2 id="origin-heading">创始人背景</h2></div>
     <div class="pick-origins" role="group" aria-labelledby="origin-heading">${roster(s)}</div>
     <div class="origin-line start-level"><h2>大模型术语</h2></div>
     ${experience(0)}
     <button class="launch-key" data-go="begin">开始创业 ${icon('next', 24)}</button>
   </section>
 </div>
 </div></main>`
}
// Only a city change requires new artwork. The actors, weather, and their
// animation clocks remain attached to the same scene on founder selection.
export function refreshCreation(root: HTMLElement, s: G.Game, sound: boolean) {
  const scene = root.querySelector<HTMLElement>('.create-view')!
  if (scene.querySelector<HTMLElement>('.living')?.dataset.city !== String(s.region)) {
    scene.innerHTML = roomArt(s)
    root.querySelectorAll('.origin-pick b').forEach((el, i) => {
      el.textContent = W.founderTitle(s, i)
    })
    root.querySelector('.tradeoff span')!.textContent = tradeoff(s)
  }
  root
    .querySelectorAll('.origin-pick')
    .forEach((el, i) => el.setAttribute('aria-pressed', String(s.origin === i)))
  root
    .querySelectorAll('.pick-locations button')
    .forEach((el, i) => el.setAttribute('aria-pressed', String(s.region === i)))
  const audio = root.querySelector('button[data-go="sound"]')!
  if (audio.getAttribute('aria-label') !== (sound ? '关闭音效' : '开启音效'))
    audio.outerHTML = soundKey(sound)
  const name = root.querySelector<HTMLInputElement>('#start-name')!
  if (name.value !== s.name) name.value = s.name
  root.querySelector('.initial-numbers')!.innerHTML = comparison(s)
}

export function script(s: G.Game, choice?: number) {
  const { city } = regions[s.region],
    gpu = G.firstFleet(s)
  const me = s.life.roster[0]
  const location = s.origin === 1 ? me.school : me.last
  const first: Line[][] = [
    [
      ['许晴', '快看，ChatGPT 发布了。你猜它刚帮我干了什么？'],
      ['我', '写周报？'],
      ['许晴', '写了份需求被砍的复盘。它建议我们，先问问用户。'],
      ['我', '……难怪你让我把这张便利贴从垃圾桶里捡回来。'],
      ['许晴', '上面写着「让用户直接跟文档聊天」。谁给毙的？'],
      ['我', '我。走，咱们自己做。我连第一批用户都想好了。'],
    ],
    [
      ['林澈', 'ChatGPT 发布了！你说，咱们实验室能不能也训一个？'],
      ['我', '我排上卡了。'],
      ['林澈', '这么快？'],
      ['我', '前面还有四百三十八个任务。橘子踩了一下回车，我现在排了两次。'],
      ['导师', '你不是一直想独立做研究吗？卡的事也独立解决一下。'],
      ['我', '好。老师，您那套数学题库，能让我带一份吗？'],
    ],
    [
      ['值班机器人', '凌晨 02:17。告警已恢复。'],
      ['我', '我才刚到机房。'],
      ['陈川', 'ChatGPT 刚发布。我让它写了个排障脚本，有一行特别眼熟。'],
      ['我', '哪一行？'],
      ['陈川', '「如果以上方法均无效，请联系值班工程师。」'],
      ['我', '把我从通讯录里删了吧。咱们自己训一个，先教它怎么让我睡个整觉。'],
    ],
    [
      ['老同事', '你发群里那张图我看了。跌了整整一夜，你还不止损？'],
      ['我', '你把图放大，看看纵轴写的什么。'],
      ['陈川', '……训练损失？你把回测集群拿去干什么了？'],
      ['我', 'ChatGPT 发布了。我想试试，能不能把咱们读过的论文都讲明白。'],
      ['陈川', '那预算表里的一千四百万美元，也不是模拟盘？'],
      ['我', '拿一成开公司，剩下九成都留给训练。这次，投自己。'],
    ],
  ]
  const opening: Line[] = first[s.origin]
  const group = introductions(s, choice)
  const replies: Line[] = [
    ['我', '挂白板旁边。还有，那张便利贴再也不许扔了。'],
    ['我', '门牌先等等。老师刚发来消息，问咱们这儿招不招博后。'],
    ['陈川', '对了，我把值班群建好了。你是群主，橘子是管理员。'],
    ['林澈', '面试的时候我就想问了。你们以前说的量化，是几比特的？'],
  ]
  const next: Line[] = [
    ['许晴', `${city}的办公室签下来了。「${s.name}」，门牌挂哪儿？`],
    [
      '陈川',
      s.region
        ? `靠窗吧。云厂商留了 ${gpu} 张 A100，咱们还没签。先算算用得上几张？`
        : `先靠门放吧。我问到 ${gpu} 张 A100 现货。租几张你定，签了才开始算钱。`,
    ],
    replies[s.origin],
  ]
  return {
    location,
    city,
    group,
    lines: [...opening, ...group.lines, ...next],
    chatAt: opening.length,
    moveAt: opening.length + group.lines.length,
  }
}
export function playIntro(root: HTMLElement, s: G.Game, finish: () => void) {
  let story = script(s)
  root.innerHTML = `<main class="intro-film">
   <div class="intro-art prologue-${s.origin}" aria-hidden="true"></div>
   <div class="intro-office scene" aria-hidden="true"></div>
   <div class="film-shade"></div>
   <header><div class="film-location"></div><div><button data-go="pause-intro" aria-pressed="true">Ⅱ　自动</button><button data-go="skip-intro">快进剧情 ${icon('next', 18)}</button></div></header>
   <button class="advance-film" data-go="next-intro" aria-label="下一句"></button>
   <section class="script-box">
     <div class="crew-chat"></div>
     <div class="film-caption" aria-live="polite" aria-atomic="true"></div>
     <div class="film-rail">
       <button class="previous-line" data-go="prev-intro" aria-label="上一句">${icon('right', 20)}</button>
       <div class="line-meter" aria-hidden="true">${story.lines.map(() => '<i></i>').join('')}</div>
       <button class="next-line" data-go="next-intro"></button>
     </div>
   </section></main>`
  const film = root.querySelector<HTMLElement>('.intro-film')!
  const clock = film.querySelector<HTMLElement>('.film-location')!
  const chat = film.querySelector<HTMLElement>('.crew-chat')!
  const advance = film.querySelector<HTMLButtonElement>('.advance-film')!
  const caption = film.querySelector<HTMLElement>('.film-caption')!
  const next = film.querySelector<HTMLButtonElement>('.next-line')!
  const back = film.querySelector<HTMLButtonElement>('.previous-line')!
  const pause = film.querySelector<HTMLButtonElement>('[data-go="pause-intro"]')!
  const room = film.querySelector<HTMLElement>('.intro-office')!
  const marks = Array.from(film.querySelectorAll<HTMLElement>('.line-meter i'))
  let index = 0,
    auto = true,
    elapsed = 0,
    duration = 0,
    closed = false,
    frame = 0,
    now = performance.now()
  const choosing = () => index === story.chatAt + 1
  function draw() {
    const atOffice = index >= story.moveAt
    const chatting = index >= story.chatAt && !atOffice
    film.classList.toggle('in-group', chatting)
    film.classList.toggle('picking-partner', choosing())
    advance.disabled = choosing()
    chat.innerHTML = chatting ? groupChat(s, story.group, index - story.chatAt) : ''
    if (atOffice && !room.firstElementChild) room.innerHTML = roomArt(s, false)
    film.classList.toggle('moved-in', atOffice)
    clock.innerHTML = `<time>${chatting || atOffice ? '2022.12' : '2022.11.30'}</time><span>${esc(atOffice || chatting ? story.city : story.location)}</span>`
    const [speaker, words] = story.lines[index]
    caption.innerHTML = chatting ? '' : `<b>${portrait(s, speaker)}${speaker}</b><p>${esc(words)}</p>`
    back.disabled = index === 0
    next.innerHTML =
      (index === story.lines.length - 1
        ? '进入公司'
        : index === story.chatAt - 1
          ? '找伙伴'
          : index === story.moveAt - 1
            ? '去办公室'
            : '下一句') + icon('right', 20)
    const feed = chat.querySelector<HTMLElement>('.crew-feed')
    if (feed) {
      feed.scrollTop = feed.scrollHeight
    }
    elapsed = 0
    duration = Math.max(3200, 1500 + Array.from(words).length * 128)
    marks.forEach((el, i) => el.style.setProperty('--read', i < index ? '100%' : '0%'))
  }
  function action(key: string) {
    if (closed) return
    if (choosing() && key.startsWith('invite-')) {
      const id = Number(key.slice(7))
      if (!story.group.options.includes(id)) return
      story = script(s, id)
      index++
      draw()
      return
    }
    if (choosing() && key === 'next-intro') return
    if (key === 'pause-intro') {
      auto = !auto
      pause.setAttribute('aria-pressed', String(auto))
      pause.textContent = auto ? 'Ⅱ　自动' : '▶　播放'
    } else if (key === 'skip-intro' || (key === 'next-intro' && index === story.lines.length - 1)) {
      closed = true
      cancelAnimationFrame(frame)
      finish()
    } else if (key === 'next-intro' || (key === 'prev-intro' && index > 0)) {
      index += key === 'next-intro' ? 1 : -1
      draw()
    }
  }
  function tick(at: number) {
    if (closed || !film.isConnected) return
    if (auto && !document.hidden && !choosing()) {
      elapsed += Math.max(0, Math.min(120, at - now))
      marks[index].style.setProperty('--read', Math.min(100, (100 * elapsed) / duration) + '%')
      if (elapsed >= duration) action('next-intro')
    }
    now = at
    if (!closed) frame = requestAnimationFrame(tick)
  }
  draw()
  frame = requestAnimationFrame(tick)
  return action
}
