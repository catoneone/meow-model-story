import type { Game } from './game.ts'
import { face } from './sprites.ts'
import { esc } from './view.ts'

export type Line = [speaker: string, words: string]
export const avatar = (n: number) =>
  `<i aria-hidden="true" class="startup-portraits" style="background-position:${(n % 2) * 100}% ${Math.floor(n / 2) * 100}%"></i>`

const teammates = ['许晴', '林澈', '陈川'] as const
const roles = ['产品', '模型', '算力']
export function portrait(s: Game, speaker: string) {
  const id = teammates.findIndex((name) => name === speaker)
  return speaker === '我' ? avatar(s.origin) : id >= 0 ? face(id) : ''
}

// Each exchange ends in an explicit yes. The second person brings in the last
// one, so inviting the two in a different order also changes their connection.
export function introductions(s: Game, choice?: number) {
  const first = [0, 1, 2, 2][s.origin]
  const options = [0, 1, 2].filter((i) => i !== first)
  const second = options.find((n) => n === choice) ?? options[0]
  const third = options.find((n) => n !== second)!
  const order = [first, second, third]
  const starts = [
    [
      '许晴，咱俩把那张便利贴做出来吧。你来管产品，用户那边我去道歉。',
      '行。我把那位骂得最狠的用户约出来了。他带了三十份文档。',
    ],
    [
      '林澈，我想好了。出去自己租卡，你愿意跟我一起训吗？',
      '算我一个。老师批了题库，条件是每周给他发一次进展。群里谁写周报？',
    ],
    [
      '陈川，你要是肯来管集群，咱俩立个规矩，半夜只叫醒一个人。',
      '成交。单号我值班，双号你值班。橘子负责把该醒的人踩醒。',
    ],
    [
      '陈川，跟我出来做模型吧。你管集群，预算我出。这回不考核年化。',
      '那我来。机器终于能跑过夜了，不用早上九点半准时给交易让路。',
    ],
  ][s.origin]
  const ask = [
    '许晴，有人愿意把最难用的文档借我测测吗？我们还缺个敢说难用的人。',
    '林澈，上次你说，哪怕只有几张卡，也想从头训一次。还算数吗？',
    '陈川，听说你把上次断电的训练救回来了。来救救我们这家新公司？',
  ]
  const answer = [
    '我有个客户，每周五都要从几百页里找一句话。我来做产品，先把他的周五还给他。',
    '我加入！以前我只管论文里的那张表。这回从第一批数据到上线，我都想跟。',
    s.region
      ? '我来管集群。湾区这边我能问到卡，你们可别拿它挖矿。'
      : '我来。杭州那批卡我去谈，先说好，租到了谁都不许拿去跑游戏。',
  ]
  const connect = [
    [
      '',
      '林澈，我攒了一年的用户差评，够不够换你过来训个模型？',
      '陈川，你给我修过那台演示机。我们现在缺个能把整排机器都管起来的人。',
    ],
    [
      '许晴，上次你拿一份扫描件把我的模型问傻了。来管产品，接着挑刺吧。',
      '',
      '陈川，实验室那套断点续训是你写的吧？我们想把作者也请来。',
    ],
    [
      '许晴，我只能保证机器一直开着。至于开着给谁用，得你来。',
      '林澈，你还记得上回排在你前面的四百多个任务吗？这次你排第一。',
      '',
    ],
  ]
  const lines: Line[] = [
    ['我', starts[0]],
    [teammates[first], starts[1]],
    ['我', ask[second]],
    [teammates[second], answer[second]],
    [teammates[second], connect[second][third]],
    [teammates[third], answer[third]],
  ]
  return { lines, order, options }
}

export function groupChat(s: Game, group: ReturnType<typeof introductions>, at: number) {
  const chosen = group.order.slice(0, Math.floor((at + 1) / 2))
  const faces = [avatar(s.origin), ...chosen.map((n) => face(n))]
  // Keep the invitation and its reply together, including on short screens.
  const start = at - (at % 2)
  const feed = group.lines
    .slice(start, at + 1)
    .map(([speaker, words], offset) => {
      const i = start + offset
      const mine = speaker === '我'
      const join = i % 2 === 1
      return `<div class="crew-msg${mine ? ' mine' : ''}${i === at ? ' newest' : ''}">
     ${portrait(s, speaker)}
     <div><b>${speaker}${join ? `<small>${roles[group.order[(i - 1) / 2]]}</small>` : ''}</b><p>${esc(words)}</p></div>
   </div>`
    })
    .join('')
  return `<div class="crew-bar"><div><b>${esc(s.name)}</b><span>筹备群 · ${faces.length} 人</span></div>
  <div class="crew-roster" aria-label="${['我', ...chosen.map((n) => teammates[n])].join('、')}">${faces.join('')}</div></div>
  <div class="crew-feed" aria-live="polite">${feed}</div>
  ${at === 1 ? `<div class="crew-options"><b>接下来找谁？</b><div>${group.options.map((i) => `<button data-go="invite-${i}">${face(i)}<span>${teammates[i]}<small>${roles[i]}</small></span></button>`).join('')}</div></div>` : ''}`
}
