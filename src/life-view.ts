import { tr } from './locale/index.ts'
import { postcard } from './actors.ts'
import { roomFor } from './offices.ts'
import * as G from './game.ts'
import * as W from './world.ts'
import { origins } from './content.ts'
import { dateOf, timeline, turnOf, headlineArt } from './history.ts'
import { photo } from './journal.ts'
import { esc, icon } from './view.ts'
import { gem, face, glyph, badge, interviewGem } from './sprites.ts'
import { endings } from './stories.ts'
import { ranking } from './bench.ts'
type S = G.Game
const hue = ['#c49eff', '#67e6c0', '#83c1ff']
const paint = (l: number) => 'style="--tone:' + hue[l] + '"'
const go = (id: string, txt: string, cls = '', lock = false) =>
  `<button class="${cls}" data-go="${id}" ${lock ? 'disabled' : ''}>${txt}</button>`
const pic = (s: S, id: number) => face(s.life.roster[id].face)
const company = (s: S, id: number) => `<span class="corp f${id}">${badge(id)}${esc(W.firmName(s, id))}</span>`
const show = (n: number) => (n > 0 ? '+' + n : String(n))
function button(s: S, key: string, klass = 'primary', text?: string) {
  const a = G.initiative(s, key)
  if (!a) return ''
  const why = G.blocked(s, a)
  const label = klass === 'selected' || klass === 'question-btn' ? text : why || text
  return `<button class="${klass}" data-act="${key}" ${why ? 'disabled title="' + why + '"' : ''}>${label || a.title}${!why && a.cost ? '　' + G.money(a.cost) : ''}</button>`
}
export function managementOptions(
  s: S,
  p: W.Person,
  preview?: (efficiency: number, management: number) => string,
) {
  const lead = s.life.leaders[p.field] === p.id
  return `<div class="lead-methods">${W.styles
    .map((style, i) => {
      const selected = lead && s.life.mode[p.field] === i
      const { fit, efficiency, management, trust } = W.leadership(s, p, i)
      const key = 'coach-' + p.id + '-' + i
      const reason = !selected && G.initiative(s, key)?.reason
      const agenda = style.agenda ? '下月日程 ' + show(style.agenda) + ' 格' : '日程不变'
      const actualTrust = W.clamp100(p.trust + trust) - p.trust
      const actualManagement = Math.min(management, 99 - p.skills[1])
      const increase = (name: string, value: number, current: number, cap: number) =>
        name + (value ? ' ' + show(value) : current >= cap ? '已满' : '不变')
      return `<button type="button" aria-pressed="${selected}" title="${style.description}" data-act="${key}" ${selected || reason ? 'disabled' : ''}>
    <span>${selected ? '✓ ' : ''}${style.name}</span>
    <span class="lead-trade">${agenda}</span>
    <b>研发 ${efficiency}%</b>
    <span class="lead-fit">契合 ${fit}%</span>
    <span class="lead-growth"><span>${increase('管理', actualManagement, p.skills[1], 99)}</span><span class="${actualTrust < 0 ? 'lead-loss' : ''}">${increase('信任', actualTrust, p.trust, 100)}</span></span>
    ${reason ? '<span class="lead-fit">' + reason + '</span>' : ''}
    ${preview?.(efficiency, p.skills[1]) ?? ''}</button>`
    })
    .join('')}</div>`
}
const portrait = (s: S, p: W.Person) => face(p.face, W.visibleRank(s, p))
export const profileLink = (s: S, i: number) =>
  go(
    (!s.team.includes(i) && !W.united(s, W.pid(i)) ? 'resume-' : 'person-') + W.pid(i),
    portrait(s, W.getPerson(s, i)) + '<b>' + W.getPerson(s, i).name + '</b>',
    'contact-icon',
  )
export const offer = (s: S) => {
  const o = s.life.offer
  return !o
    ? ''
    : go(
        'person-' + o.id,
        pic(s, o.id) +
          `<span>${company(s, o.from)} 邀请了 ${s.life.roster[o.id].name}${o.followers.length ? ' 等 ' + (1 + o.followers.length) + ' 人' : ''}</span><b>谈留任 ›</b>`,
        'attempt',
      )
}
export function calendar(s: S) {
  const w = s.life,
    t = W.night(s),
    [work, meet, run] = w.plan,
    hp = W.energyAfter(s),
    mood = W.moodAfter(s)
  const forecast = meet + w.outings,
    base = Math.max(0, Math.floor(w.tales / 3) * 9 - 1)
  const done = w.outings - base,
    total = forecast - base,
    cap = base ? 9 : 8
  const ready = forecast >= W.nextNight(s)
  const counts = [W.timeUsed(s), work, meet, run, s.ap]
  const available = w.friends
    .filter((id) => id && !w.meetups.includes(id) && w.roster[id].bond < 100)
    .sort((a, b) => w.roster[a].bond - w.roster[b].bond)
  const row = (label: string, key: 'work' | 'meet' | 'run' | 'rest' | 'visit', i: number) => {
    const n = counts[i + 1]
    return `<div class="agenda-row ink-${key}">${glyph(key)}<b>${label}${i === 0 ? '<small class="guide-gain">交情 +15</small>' : ''}</b>${
      i === -1
        ? go('stafftime', n + ' 格　安排 ›', 'text-link')
        : i === 3
          ? '<span><strong>' + n + '</strong> 格</span>'
          : `<div class="cal-counter" role="group" aria-label="${label}">${go('minus-' + i, '−', '', !n)}<b>${n}</b>${go('plus-' + i, '+', '', !s.ap || n >= [3, 3, 2][i] || (!i && !available.length))}</div>`
    }</div>`
  }
  return `<div class="cal-layout">
 <div class="panel cal-night">
 <div class="cal-view ${t.art}">${postcard(t.art)}<div><span>${t.scene}　·　21:30</span><h2>${t.name}</h2></div></div>
 <div class="cal-speech">${pic(s, t.id)}<div><b>${w.roster[t.id].name}</b><p>${t.line}</p></div>
 <button class="cal-tag ${ready ? 'lit' : ''}" data-go="book-night" ${ready || !s.ap ? 'disabled' : ''}>${ready ? '月底赴约' : '还差 ' + (W.nextNight(s) - forecast) + ' 格 ＋'}</button></div>
 <div class="cal-trail"><div class="strip"><h2>${glyph('rest')}下班以后</h2><span>${t.series}　<b>${done} → ${Math.min(cap, total)}</b> / ${cap}${total > cap ? '　+' + (total - cap) : ''}</span></div>
 <div class="stroll"><div class="rail">${Array.from({ length: cap }, (_, i) => `<i class="${i < done ? 'past' : i < total ? 'planned' : ''}"></i>`).join('')}</div>
 ${t.titles
   .map((name, i) => {
     const pos = cap - 6 + 3 * i
     return `<div style="left:${(pos / cap) * 100}%" class="story-stop ${w.tales % 3 > i ? 'seen' : total >= pos ? 'lit' : ''}"><div>${w.tales % 3 > i ? '✓' : glyph(total >= pos ? 'visit' : 'star')}</div><span>${name}</span></div>`
   })
   .join('')}</div>
 </div></div>
 <aside class="panel cal-organizer"><div class="strip"><h2>我的时间</h2>${s.turn === 1 && !s.tutorial?.open.includes('finance') ? '' : go('visits', '外出行程 ›', 'text-link')}<b>${s.capacity} 格</b></div>
 <div class="paint" style="--slots:${s.capacity}">${['visit', 'work', 'meet', 'run', 'rest'].map((key, i) => `<i class="ink-${key}" style="flex:${counts[i]}"></i>`).join('')}</div>
 <div class="agenda-lines">${row('支援部门', 'visit', -1)}${row('约人叙旧', 'work', 0)}${row('下班赴约', 'meet', 1)}${row('运动健身', 'run', 2)}${row('空闲休息', 'rest', 3)}</div>
 <div class="hp-box"><div class="strip"><b>${glyph('star')}心态</b><strong>${w.roster[0].skills[3]} → <span class="${mood < w.roster[0].skills[3] ? 'bad' : 'plus'}">${mood}</span></strong></div><div class="strip"><b>${glyph('hp')}体力</b><strong>${w.hp} → <span class="${hp < w.hp ? 'bad' : 'plus'}">${hp}</span></strong></div>
 <div class="hp-line"><i style="width:${hp}%"></i><em style="left:${w.hp}%"></em></div>
 <div class="strip">${go('timeinfo', '时间怎么算？', 'quiet')}<span>下月基础 <b>${W.time(hp)}${W.teamActions(s) ? '　带队 ' + show(W.teamActions(s)) : ''} 格</b></span></div></div>
 <div class="cal-foot">${go('back', '回公司', 'basic')}${go('settle', '结束本月 ›', 'primary')}</div></aside>
 <div class="cal-projects panel"><div class="strip"><h2>约谁喝咖啡</h2><b>${work} / 3</b>${go('circle', '通讯录 ›', 'text-link')}</div>
 <div class="catchups">${
   [...w.meetups, ...available]
     .slice(0, 6)
     .map((id) => {
       const q = w.roster[id],
         booked = w.meetups.includes(id)
       return `<button class="coffee-card" data-go="coffee-${id}" aria-pressed="${booked}" ${!booked && (!s.ap || work >= 3) ? 'disabled' : ''}>${pic(s, id)}<span><b>${q.name}</b><small>交情 ${q.bond}${booked ? ' → ' + Math.min(100, q.bond + 15) : ''}</small></span><strong>${booked ? '✓' : '＋'}</strong></button>`
     })
     .join('') || '<small>老朋友都见过了，出去认识几个新朋友吧。</small>'
 }</div></div></div>${offer(s)}`
}
export function visits(s: S) {
  return `<div class="strip"><span>${dateOf(s.turn)}　·　外出 ${Number(s.life.trips.includes(s.turn))} / 1</span><span class="gold">${G.money(s.cash)}　⚡${s.ap}</span></div>
 ${W.visits(s)
   .map(
     (
       event,
       j,
     ) => `<article class="option"><div class="tech-blurb">${gem(event.icon)}<div><h4>${event.name}</h4><p>${event.quote}</p></div></div>
 <div class="strip"><span class="mint">${event.gain}</span>${j === 0 ? go('investors', '约投资人', 'basic') : button(s, 'visit-' + j, 'basic')}</div></article>`,
   )
   .join('')}
 <div class="buttons">${go('calendar', '回到日程', 'basic')}${go('finance', '洽谈融资', 'primary')}</div>`
}
export function timeDetails(s: S) {
  return `<div class="info-table">${[
    ['支援部门', '带队提速', '−3'],
    ['约人叙旧', '交情 +15', '−5'],
    ['下班赴约', '故事进度 +1', '−2'],
    ['运动健身', '每月最多两格', '+8'],
    ['剩余时间', '自动休息', '+4'],
  ]
    .map(([a, b, v]) => `<div><b>${a}</b><span>${b}</span><strong>${v}</strong></div>`)
    .join('')}</div>
 <div class="log-gains"><div>体力 0–41<b>6 格</b></div><div>42–84<b>8 格</b></div><div>85–100<b>9 格</b></div></div>
 <p>选一位熟人喝咖啡，每人每月一次。交情达到 65 且相识跨月后，可以请对方引荐朋友。</p><p>下班赴约累计 2 格开启第一晚，以后每 3 格推进一篇。没用完的进度留到下月。</p>
 <p>心态受忙碌程度和办公室士气影响。排满日程、体力过低或连续叙旧 3 格都会增加压力。赴约、运动和休息能改善心态。</p><p>日程只安排创始人的时间。每格支援占用本月 1 格日程，提升研发效率。首次支援该部门时，你会亲自带队到月底，研发提速取决于你的出身专长和当前能力。产品部看重沟通，模型部看重专业，Infra 部兼看专业和管理。支援的部门当月有项目投入，月底你的专业会提升 1 点，每月最多一次。后两格各增加首格四分之一的加成。每个目标授权的部门让下月多 1 格。经理和编程助手也能增加时间。</p>
 ${go('calendar', '回日程', 'primary full')}`
}
export function eveningChoices(s: S) {
  const e = W.night(s)
  return (
    (e.penalty ? `<span class="story-penalty">声望 −${e.penalty}</span>` : '') +
    e.options
      .map((o, i) =>
        go('evening-' + i, '<b>' + esc(o.caption) + '</b><span>' + esc(o.gain) + '</span>', 'story-answer'),
      )
      .join('')
  )
}
export function endingCard(s: S) {
  const [title, note, art] = endings[W.companyStory(s)]
  return `<div class="life-view"><div class="end-scene cal-view ${s.region ? 'sf' : 'hz'}-hq">${postcard(s.region ? 'sf-hq' : 'hz-hq')}${gem(art)}<div><h2>${title}</h2><p>${note}</p></div></div></div>`
}
export function industry(s: S) {
  const w = s.life
  const recentNews = timeline.filter((h) => turnOf(h.date) <= s.turn).at(-1)!
  return `<section class="panel market-news">${photo(headlineArt(recentNews))}<div>
  <div class="strip"><b>算力晚报　·　${recentNews.date}</b>${go('history', '行业年表 ›', 'text-link')}</div>
  <h2>${esc(recentNews.title)}</h2><p>${esc(recentNews.fact)}</p></div></section>
  <section class="panel rivals-list"><div class="strip"><h2>同行近况</h2>${go('rank', '模型榜 ›', 'text-link')}</div>
  ${w.firms
    .slice(1)
    .map((c, j) => {
      const id = j + 1
      const known = w.friends.filter((i) => w.roster[i].firm === id)
      const strength = c.points.indexOf(Math.max(...c.points))
      const recent = c.released.map((turn, k) => ({ turn, k })).sort((a, b) => b.turn - a.turn)[0]
      return `<div class="rival-summary">${company(s, id)}<b>${['基础模型', '企业产品', '推理服务'][strength]}</b><span>${recent.turn ? dateOf(recent.turn) + '　' + W.lanes[recent.k].release : '尚无公开消息'}</span>${go('atfirm-' + id, known.length ? '认识 ' + known.length + ' 人 ›' : '暂无联系人', 'text-link', !known.length)}</div>`
    })
    .join('')}</section>
  ${W.lanes
    .map((t, l) => {
      if (W.player(s).released[l] || W.gate(s, l)) return ''
      const subject = [G.modelName(s), '已交付 ' + s.done + ' 单', s.online + ' 张卡在线'][l]
      return `<div class="panel market-choice">${gem(t.icons[1])}<div><b>${t.release}</b><span>${esc(subject)}</span></div>${go('detail-' + l, '查看方案 ›', 'basic')}</div>`
    })
    .join('')}
  <div class="dispatch">${
    w.news
      .filter((n) => !n.personal)
      .slice(0, 10)
      .map((n) => `<p><b>${dateOf(n.turn)}</b>${esc(n.msg)}</p>`)
      .join('') || '<p>许晴　“他们在找机房，咱们先找谁试用？”</p>'
  }</div>`
}
export function industryDetail(s: S, l: number) {
  const w = s.life,
    t = W.lanes[l],
    first = w.waves[l],
    done = W.player(s).released[l]
  return `<div class="tech-blurb">${gem(t.icons[1])}<div><h2>${t.release}</h2><p>${t.impact}</p></div></div>
 <div class="option">${first < 0 ? '首发收益' : company(s, first) + '　' + dateOf(w.firms[first].released[l])}<p>${t.advantage}</p>
 ${first >= 0 ? go('press-' + l, '阅读报道 ›', 'text-link') : ''}</div>
 ${!done && W.gate(s, l) ? '<p>还需 ' + W.gate(s, l) + '</p>' : ''}
 <div class="buttons">${go('race', '同行动态', 'basic')}${done ? '' : W.gate(s, l) ? go('rd', '查看研发', 'primary') : button(s, 'publish-' + l)}</div>`
}
const fan = [
  [16, 17],
  [50, 15],
  [84, 17],
  [16, 50],
  [84, 50],
  [16, 83],
  [50, 85],
  [84, 83],
]
let center = 0,
  via = -1,
  bond = -1,
  offset = 0,
  category = 0,
  pageNo = 0,
  search = ''
export function resetCircle() {
  center = 0
  via = -1
  bond = -1
  offset = 0
  category = 0
  pageNo = 0
  search = ''
}
export function explore(id: string, s?: S) {
  const [cmd, arg] = id.split('-'),
    v = Number(arg)
  switch (cmd) {
    case 'resume':
      // Only resume-<person id> opens a CV. The title screen owns plain "resume".
      if (!arg || !Number.isInteger(v)) return
      via = -2
      center = v
      bond = -1
      offset = 0
      return 'circle'
    case 'person':
      via = center
      center = v
      bond = -1
      offset = 0
      return 'circle'
    case 'link':
      bond = bond === v ? -1 : v
      offset = 0
      return 'circle'
    case 'friends':
      offset += 8
      return 'circle'
    case 'atfirm':
      category = 3 + v
      center = s?.life.friends.find((id) => s.life.roster[id].firm === v) ?? 0
      via = -1
      bond = -1
      offset = 0
      pageNo = 0
      search = ''
      return 'circle'
    case 'previous':
      pageNo = Math.max(0, pageNo - 1)
      return 'circle'
    case 'forward':
      pageNo++
      return 'circle'
    default:
      return ''
  }
}
const saying = [
  [
    '博士毕业那天，导师问我能不能再补一个实验。',
    '评测集见过我，我保证没见过它。',
    '论文说跑了三轮。附录里还有三百轮。',
    '复现要多少卡？看你想在哪年毕业。',
    '训到最后，最擅长的是回答自己是谁。',
  ],
  [
    '把用户请到现场，需求池当场浅了一半。',
    '用户只提了一个需求，把另外九个都做完。',
    '上次拉的小群，现在还在加人。',
    '演示得用真账号。别问我怎么知道的。',
    '客户说挺好的，我一般等他把后半句说完。',
  ],
  [
    '我的梦想是半夜开免打扰。',
    '上周大盘一片绿，因为挂的是监控。',
    '周五别上线。我说的是任何一个周五。',
    '你说的跑满，是卡跑满还是人跑满？',
    '机柜最贵的功能，是给猫供暖。',
  ],
]
export const biography = (s: S, p: W.Person) => {
  const text =
    p.id === 0
      ? origins[s.origin].quote
      : p.id === 4
        ? '给新人留个自己的课题。学生那边，我来问。'
        : p.id === 5
          ? '那次涨了十八分，前十二分来自修好评测脚本。'
          : saying[p.field][(p.id + p.years) % 5]
  return `<div class="identity">${portrait(s, p)}<div><strong>${p.name}</strong><p>${p.role}　·　${p.years} 年</p><p>${p.school}　·　前${p.last}</p></div></div><blockquote>“${text}”</blockquote>`
}
export function onboarding(s: S, people = s.team.map((i) => W.getPerson(s, i))) {
  return people
    .map((p) => {
      const promise = W.onboardingStatus(s, p)
      if (!promise) return ''
      const link = p.onboarding === 5 ? 'person-' + p.id : 'stafftime'
      const label = promise.kept ? '✓ 信任 +10' : '待安排 −20'
      const status =
        p.onboarding === 5 && people.length === 1
          ? '<b>' + label + '</b>'
          : go(link, label + ' ›', 'text-link')
      return `<div class="strip join-reminder"><span>入职承诺 · ${promise.task}</span>${status}</div>`
    })
    .join('')
}
function conversation(s: S, p: W.Person, resume: boolean) {
  const path = (resume ? 'screen-' : 'ask-') + p.id + '-'
  const history = W.dialogue(p)
  const term = W.agreedTerm(p)
  const price = G.money(G.salary(s, W.sid(p.id)))
  const department = W.fields[p.field] + '部'
  const terms = [
    '入职拨款 ' + price + '，专业 +2（上限 99）',
    '入职月底担任' + department + '负责人',
    '入职当月，日程支援' + department + ' 1 格',
  ]
  const experience = [
    ['从清洗语料到跑消融，翻我提交记录就能复现。', '训练脚本是我接的，架构是师兄定的。'],
    ['砍掉三个没人点的入口，续费率倒是涨了。', '做了首版原型，客户是销售签的。'],
    ['把凌晨三点的断点恢复做成自动的，终于能睡了。', '我盯告警，真炸了还得找组长。'],
  ][p.field][p.skills[0] >= 80 ? 0 : 1]
  const reply = [
    experience,
    [
      '先撤榜。留一套谁也没碰过的新题再跑。',
      '先告诉客户，别让人家拿这个分数去投标。',
      '带新人把泄漏链路找全，别让实习生一个人背锅。',
      '先公布没被污染的几项，其他的今晚补跑。',
      '更正成绩，致谢里加上发现问题的人。',
    ][p.value],
    W.personalities[p.pref].line,
    W.motivation(s, p).line,
  ]
  const records = history
    .map((i) => {
      if (i < 4)
        return `<p><b>${[W.fields[p.field], W.values[p.value], W.personalities[p.pref].name, '动机'][i]}</b>　${reply[i]}</p>`
      if (!term) return ''
      const match = W.pitchBonus(s, p) > 0
      return `<p><b>${term.name} · ${match ? '合意' : '不合意'}</b>　${match ? term.reply : '这不是我想换工作的理由。'}</p>`
    })
    .join('')
  const choices = W.interviewTopics
    .map(({ title, prompt }, i) =>
      W.asked(p, i) ? '' : button(s, path + i, 'question-btn', `<b>${title}</b><span>${prompt}</span>`),
    )
    .join('')
  const deal = term
    ? ''
    : `<details class="negotiation">
    <summary>谈入职条件 <span>选一项 · 占 1 次</span></summary>
    ${W.terms.map((t) => button(s, path + t.id, 'question-btn', `<b>${t.name}</b><span>${terms[t.id - 4]}</span>`)).join('')}
    <small>带队和带教承诺月底核对，兑现信任 +10，失约 −20。</small>
  </details>`
  return `<div class="answers interview-talk">${records}${history.length < W.interviewLimit ? choices + deal : ''}</div>
    ${term ? `<div class="join-promise">已承诺 · ${terms[term.id - 4]}${term.id === 4 ? '（计入邀约）' : '，失约信任 −20'}</div>` : ''}`
}
function interview(s: S, p: W.Person) {
  const w = s.life,
    mine = p.firm === 0,
    { count, examiner, possible, skill: insight } = W.assessment(s, p)
  const view = (i: number) => {
    if (!mine && !(p.questions & 15))
      return `<div><span>${W.dimensions[i]}</span><i class="gauge"></i><b>?</b></div>`
    const score = p.skills[i]
    const relevant = [0, 2, 3, 2, 1][i]
    const spread = mine
      ? 0
      : Math.max(
          3,
          Math.round(
            40 - insight * 0.17 - (count - Number(!!W.agreedTerm(p))) * 3 - (W.asked(p, relevant) ? 13 : 0),
          ),
        )
    // Keep the interpretation of one résumé consistent across visits and saves.
    const bias = (((Math.imul(w.seed + p.id * 91 + i * 7, 2654435761) >>> 8) % 151) - 75) / 100
    const estimate = score + Math.round(bias * spread)
    // Near either end of the scale, clipping shouldn't turn a first impression into a precise score.
    const lo = Math.max(0, Math.min(100 - spread, estimate - spread)),
      hi = Math.min(100, Math.max(spread, estimate + spread))
    return `<div><span>${W.dimensions[i]}</span><i class="gauge"><i style="margin-left:${mine ? 0 : lo}%;width:${mine ? score : hi - lo}%;background:${mine ? 'var(--mint)' : 'var(--gold)'}"></i></i><b>${mine ? score : lo + '–' + hi}</b></div>`
  }
  const skill = `<div class="grade">${[0, 1, 2, 3, 4]
    .filter((i) => mine || i < 3 || (i === 4 && W.asked(p, 1)))
    .map(view)
    .join('')}</div>`
  if (mine) {
    const o = w.offer
    const lead = w.leaders[p.field] === p.id
    const tag = o && (o.id === p.id || o.followers.includes(p.id))
    return (
      skill +
      onboarding(s, [p]) +
      (tag && o
        ? `<div class="counter-offer"><b>${company(s, o.from)}　月底转签</b>
   <div class="bring">${[o.id, ...o.followers].map((id) => go('person-' + id, pic(s, id) + w.roster[id].name)).join('')}</div>
   <small>${p.id === o.id ? '留住带头人，整组都会留下。' : '单独谈留任只能留下这位同事。'}</small>${button(s, 'retain-' + p.id, 'primary full')}</div>`
        : '') +
      (p.id === 0
        ? `<div class="founder-support"><small>亲自带队 · 个人加成（百分点）</small><div>${W.deptFor.map((f, d) => `<span>${W.fields[f]}<b>+${W.supportBoost(s, d)}</b></span>`).join('')}</div></div>` +
          go('calendar', '我的日程 ›', 'primary full')
        : `
   <div class="strip"><span>${W.personalities[p.pref].name} · ${W.values[p.value]}　信任 ${p.trust}</span><b>${lead ? '在任' : '安排带队'}</b></div>
   ${managementOptions(s, p)}
   <div class="strip"><small>按月底选择结算</small>${go('stafftime', W.supported(s, W.deptFor[p.field]) ? '亲自带队中 ›' : '日程支援 ›', 'text-link')}</div>`)
    )
  }
  const resume = via === -2 && W.market(p) && !W.united(s, p.id)
  if (!resume && !W.signable(s, p)) return ''
  const key = resume ? 'hire' + W.sid(p.id) : 'sign-' + p.id + '-0'
  const a = resume ? G.hire(s)[W.sid(p.id) - 4] : G.initiative(s, key)!
  const why = G.blocked(s, a)
  const result =
    possible.length === 0
      ? '<span aria-label="未确定">?</span>'
      : possible.length === 2
        ? possible.map(interviewGem).join('或')
        : '✓' + interviewGem(possible[0])
  const progress = `<div class="interview-progress">
    <b>面试 ${count}/${W.interviewLimit}</b>
    <span title="专业背景、管理、沟通和面试经验影响判断">${examiner.name} · 识人 ${examiner.skill}</span>
    <div class="interview-result">${result}</div>
  </div>`
  return `${progress}${skill}${conversation(s, p, resume)}
 ${!roomFor(s) ? go('lease', '查看空余工位', 'basic full') : ''}
 <div class="strip contact-chance"><b>接受邀约</b><strong>${why || W.offerChance(s, p) + '%'}</strong></div>
 ${!why ? `<button class="primary full" data-act="${key}">发出邀约　${G.money(a.cost!)}</button>` + (resume || W.offerChance(s, p, true) === W.offerChance(s, p) ? '' : button(s, 'sign-' + p.id + '-2', 'basic full', '加签字费 ' + W.offerChance(s, p, true) + '%')) : ''}`
}
function profile(s: S, p: W.Person) {
  const id = p.id,
    path = W.pathTo(s, id, via).length === 2 ? W.pathTo(s, id, via) : W.pathTo(s, id),
    known = W.united(s, id)
  const booked = s.life.meetups.includes(id)
  const ids = known ? [] : path
  const canMeet = booked || (s.ap && s.life.meetups.length < 3 && p.bond < 100)
  return `<aside class="panel circle-profile"><div class="strip">${company(s, p.firm)}<b class="gold">${G.money(G.salary(s, W.sid(p.id)))} / 月</b></div>
 ${biography(s, p)}
 ${
   known && id
     ? `<div class="friendship"><div class="strip"><b>交情　${p.bond}</b><small>${W.canRefer(s, p) ? (s.life.lastIntro === s.turn ? '本月已请托' : '可以请托') : p.met >= s.turn ? '刚认识' : '65 可请托'}</small>${go('coffee-' + id, booked ? '✓ 已约' : '叙旧 ＋15', 'basic', !canMeet)}</div><div class="bond-line"><i style="width:${p.bond}%"></i></div></div>`
     : !known && !W.signable(s, p) && via !== -2 && ids.length === 2
       ? `<div class="contact-trace">${ids.map((x, i) => (i ? '›' : '') + go('person-' + x, pic(s, x) + s.life.roster[x].name)).join('')}</div>${button(s, 'intro-' + id + '-' + ids[0], 'primary full')}`
       : ''
 }
 ${interview(s, p)}
 ${!p.firm ? go('finddesk-' + s.desks.indexOf(W.sid(p.id)), '去工位', 'basic full') : ''}</aside>`
}
function directory(s: S) {
  const list = s.life.roster.filter(
    (p) =>
      p.id !== 0 &&
      (category === 2
        ? W.pathTo(s, p.id).length === 2
        : W.united(s, p.id) &&
          (!category || (category === 1 && W.canRefer(s, p)) || category === 3 + p.firm)) &&
      [p.name, p.school, p.role, p.last, W.firmName(s, p.firm)]
        .map(tr)
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  const pages = Math.max(1, Math.ceil(list.length / 10))
  pageNo = Math.min(pages - 1, pageNo)
  return `<div class="directory-grid">${
    list
      .slice(pageNo * 10, pageNo * 10 + 10)
      .map((p) =>
        go(
          'person-' + p.id,
          `${portrait(s, p)}<div><b>${badge(p.firm)}${p.name}${W.united(s, p.id) ? '<em>✓</em>' : ''}</b><small>${p.role}</small></div>`,
          p.id === center ? 'lit' : '',
        ),
      )
      .join('') || '没找到匹配的人'
  }</div>
  <div class="directory-nav">${go('previous', '‹ 上一页', 'quiet', pageNo === 0)}<span>${pageNo + 1} / ${pages}　·　${list.length} 人</span>${go('forward', '下一页 ›', 'quiet', pageNo >= pages - 1)}</div>`
}
export function searchCircle(s: S, id: string, value: string) {
  if (id === 'search-people') search = value
  else if (id === 'filter-people') category = Number(value)
  else return
  pageNo = 0
  const hits = document.getElementById('matches')
  if (hits) hits.innerHTML = directory(s)
}
export function circle(s: S) {
  const w = s.life
  if (
    !w.roster[center] ||
    (!W.pathTo(s, center).length &&
      !W.fromHR(s, w.roster[center]) &&
      !(via === -2 && W.market(w.roster[center])))
  )
    center = 0
  const p = w.roster[center],
    known = W.united(s, center)
  const visible = p.links.filter((e) => W.united(s, e.id) || (known && W.canRefer(s, p)))
  if (center === 0)
    for (const id of w.friends) {
      if (!id || visible.some((e) => e.id === id)) continue
      const q = w.roster[id]
      visible.push({ id, kind: 4, student: false, via: q.firm === 0 ? '同事' : q.via ? '引荐' : '朋友' })
    }
  const all = visible.filter((e) => bond < 0 || e.kind === bond)
  if (offset >= all.length) offset = 0
  const links = all.slice(offset, offset + 8)
  const places = [
    [],
    [1],
    [3, 4],
    [1, 5, 7],
    [0, 2, 5, 7],
    [1, 3, 4, 5, 7],
    [0, 2, 3, 4, 5, 7],
    [0, 1, 2, 3, 4, 5, 7],
    [0, 1, 2, 3, 4, 5, 6, 7],
  ][links.length]
  const node = (id: number, x: number, y: number, label: string) => {
    const q = w.roster[id]
    return `<button data-go="person-${id}" class="star near f${q.firm} ${id === center ? 'selected' : ''}" style="left:${x}%;top:${y}%" title="${esc(W.firmName(s, q.firm))} · ${label}"><div>${pic(s, id)}${badge(q.firm)}${W.united(s, id) ? '<em>✓</em>' : ''}</div><b>${q.name}</b></button>`
  }
  const map = `<section class="panel circle-map"><div class="network-head"><h2>熟人圈</h2><div>${W.connections.map((name, i) => go('link-' + i, '<i></i>' + name, 'key t' + i + (bond === i ? ' lit' : ''))).join('')}</div></div>
 <div class="web cal-web">${links
   .map((e, i) => {
     const [x, y] = fan[places[i]]
     return `<div class="tie connected t${e.kind}"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><line vector-effect="non-scaling-stroke" x1="50" y1="50" x2="${x}" y2="${y}"/></svg><small style="left:${(50 + x) / 2}%;top:${(50 + y) / 2}%">${e.kind === 4 ? e.via : e.kind === 2 ? (e.student ? '学生' : '导师') : W.connections[e.kind]}</small></div>${node(e.id, x, y, e.via)}`
   })
   .join(
     '',
   )}${node(p.id, 50, 50, p.role)}${!links.length ? (bond >= 0 ? go('link-' + bond, '查看全部', 'empty-web') : '<small class="empty-web">' + (known ? '暂时没有可引荐的朋友' : '见面聊聊，先认识一下') + '</small>') : ''}</div>
 <div class="strip circle-foot">${go('person-0', '回到我', 'text-link')}<span>${p.name}　·　${all.length} 位熟人</span>${all.length > 8 ? go('friends', '换一组 ⇄', 'text-link') : '<small>✓ 已认识的人</small>'}</div></section>`
  return `${offer(s)}<div class="circle-main">${map}${profile(s, p)}</div>
 <section class="panel directory"><div class="strip"><h2>通讯录 <small>${w.friends.length - 1} 位朋友</small></h2>
 <div><select aria-label="筛选通讯录" id="filter-people">${['已认识', '可请托', '待引荐', ...w.firms.map((_, i) => esc(W.firmName(s, i)))].map((name, i) => `<option value="${i}" ${category === i ? 'selected' : ''}>${name}</option>`).join('')}</select>
 <input id="search-people" type="search" placeholder="姓名、学校、公司、岗位" aria-label="搜索人脉" value="${esc(search)}"></div></div>
 <div id="matches">${directory(s)}</div></section>`
}
export function candidateGrid(s: S) {
  return `<div class="option"><div class="strip"><h4>${s.life.hr ? '本月新简历' : '每月筛选 6 份新简历'}</h4>${button(s, 'hr', 'basic')}</div>
 <div class="applicants">${W.applicants(s)
   .map((p) =>
     go(
       'person-' + p.id,
       `${portrait(s, p)}<div><b>${p.name}　${p.role}</b><p>${p.school} · 前${p.last}</p></div>`,
     ),
   )
   .join('')}</div></div>`
}
export function fullPage(s: S, page: string) {
  const items = [
    ['calendar', '我的日程'],
    ['circle', '关系网'],
    ['race', '同行动态'],
    ['rank', '模型榜'],
  ]
  const subpage = page
  page = page.split('-')[0]
  const content =
    page === 'calendar'
      ? calendar(s)
      : page === 'circle'
        ? circle(s)
        : page === 'rank'
          ? ranking(s, subpage)
          : industry(s)
  return `<div class="sheet atlas-window folio folio-${page}"><div class="modal-title"><h2 id="dialog-title">${dateOf(s.turn)}</h2>
 <div class="map-tabs">${items.map(([key, title]) => go(key, title, key === page ? 'on' : '')).join('')}</div>
 <strong class="gold">${G.money(s.cash)}</strong><b>⚡${s.ap}</b><button data-go="back" class="control" aria-label="关闭">${icon('close')}</button></div>
 <div class="modal-body life-view"><div class="calendar-shell">${content}</div></div></div>`
}

export function press(s: S, l: number) {
  const w = s.life,
    first = w.waves[l],
    t = W.lanes[l],
    date = w.firms[first].released[l]
  const headline = ['权重公开了，今晚谁都别想睡', '甲方群里只剩一张接入表', '一夜之间，报价单全得重印'][l]
  const line = [
    '凌晨两点，仓库里收到一份新手指南。作者是昨天还在问「怎么下载」的那个人。',
    '今天的招标会上，客户第一次把「兼容 ' + W.firmName(s, first) + ' 」填进了技术要求。',
    '客服还没背完新价格，三家同行就来问了同一个问题。「能不能也给我们开个账号？」',
  ][l]
  return `<article class="press-cover life-view" ${paint(l)}>
 <div class="mast"><b>算力晚报</b><span>创业特刊　·　第 ${G.pad(date)} 期<br>${dateOf(date)}</span></div>
 <div class="cal-view ${s.region ? 'sf' : 'hz'}-${l === 1 ? 'hq' : 'lab'}">${postcard((s.region ? 'sf-' : 'hz-') + (l === 1 ? 'hq' : 'lab'))}
 <div><span>${first === 0 ? '你的公司登上头版' : '行业快讯'}　•　${t.wave}</span><h2>${headline}</h2></div></div>
 <div class="byline">${gem(t.icons[1])}<div><h3>${esc(W.firmName(s, first))}率先${t.release}</h3><p>${esc(line)}</p></div></div>
 <div class="press-impact"><b>行业变化</b><p>${t.impact}</p><b>首发收益</b><p>${t.advantage}</p></div>
 </article><div class="buttons">${go('history', '行业年表', 'basic')}${go('race', '看同行反应', 'primary')}</div>`
}
