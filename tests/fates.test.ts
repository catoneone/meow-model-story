import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import * as W from '../src/world.ts'
import * as F from '../src/fates.ts'
import { randomName } from '../src/naming.ts'
import { legacyText } from '../src/usd.ts'
import { required } from '../src/panels.ts'
import { dateOf } from '../src/history.ts'

test('公司名可自取或摇骰子，两城的卡时、薪资和预算都以美元展示', () => {
  for (const region of [0, 1]) {
    const s = G.init(undefined, region, 3, 73)
    assert.equal(s.name, '喵算智能')
    assert.equal(G.compact(s.cash), '$1.4M')
    assert.equal(G.compact(s.backing!), '$12.6M')
    assert.equal(G.money(G.rentRate(s)), region ? '$1.68' : '$2.52')
    assert.equal(G.money(G.payroll(s)), region ? '$36,960' : '$16,800')
    assert.equal(G.signed(-40), '−$5.60')
  }
  let last = '喵算智能'
  for (let n = 0; n < 60; n++) {
    const next = randomName(last)
    assert.notEqual(next, last)
    assert.ok(next.length <= 12)
    last = next
  }
  assert.equal(G.init('取名真难').name, '取名真难')
})

test('旧存档中的文本数字一次性折算，自动存档重读不缩水，旧考核可以直接接着经营', () => {
  const s = G.init('小公司', 0, 0, 184)
  s.ending = 'miss'
  s.turn = 50
  s.log[0].text = '现金 1,000 万，另有 9,000 万训练专款。'
  s.log[1].text = '余额 ¥350,000。'
  const x = G.hydrate(G.hydrate(structuredClone(s)))
  assert.equal(x.ending, '')
  assert.equal(x.cash, s.cash)
  assert.equal(x.log[0].text, '现金 $1.4M，另有 $12.6M 训练专款。')
  assert.equal(x.log[1].text, '余额 $49,000。')
  assert.equal(legacyText('API 单月实收 20,000 元'), 'API 单月实收 $2,800')
  G.settle(x)
  assert.equal(dateOf(x.turn), '2027 年 2 月')
})

function complete(s: G.Game) {
  G.settle(s)
  assert.ok(s.review)
  s.review = false
  if (s.life.ready) W.afterHours(s, 0)
  if (s.event >= 0) G.decide(s, 1)
}

test('创始人的心态和体力分开变化，透支可以主动选择休整或卸任', () => {
  const s = G.init('是不是又在开会', 0, 0, 125)
  assert.equal(G.finish(s, 'rest'), false)
  for (let n = 0; n < 5 && !F.needsBreak(s); n++) {
    while (W.schedule(s, 0, 1)) {}
    while (W.schedule(s, 1, 1)) {}
    complete(s)
  }
  assert.equal(F.needsBreak(s), true)
  const quit = structuredClone(s)
  assert.ok(G.finish(quit, 'rest'))
  assert.equal(required(quit), 'ending')
  assert.equal(quit.ending, 'rest')
  assert.equal(G.act(quit, 'rd-eval'), undefined)
  const before = s.life.roster[0].skills[3]
  for (let n = 0; n < 5; n++) {
    assert.ok(W.schedule(s, 2, 1))
    assert.ok(W.schedule(s, 2, 1))
    complete(s)
  }
  assert.ok(s.life.roster[0].skills[3] > before)
  assert.equal(F.needsBreak(s), false)
  assert.equal(s.ending, '')
  s.life.roster[0].skills[3] = 23
  assert.ok(F.needsBreak(s))
})

test('收购报价根据回款、声望、债务与股权计算，融资和未花掉的训练专款不计入', () => {
  const s = G.init()
  assert.ok(!G.finish(s, 'sale'))
  complete(s)
  s.rep = 80
  s.reports[0].entries.push({ kind: 'sales', label: '合同尾款', amount: 1000000 })
  s.round = 1
  s.debt = 3
  const bid = F.buyout(s)
  assert.equal(bid.price, 1000000 * 4 * 7 - 106000 * 3)
  assert.equal(bid.proceeds, bid.price * 0.85)
  s.reports[0].entries.push({ kind: 'finance', label: '融资', amount: 5000000 })
  s.backing = 90000000
  assert.deepEqual(bid, F.buyout(s))
  assert.equal(G.finish(s, 'sale'), false)
})

test('创业结局不能越过事件强行触发，算力和技术存在缺口时深空任务不可用', () => {
  const s = G.init()
  for (const id of [...F.personal, ...F.routes]) assert.ok(!G.finish(s, id))
  s.tech.rsi = 1
  s.frontier = 1
  s.model = 1000
  s.stats = [88, 45, 90]
  for (const [key] of F.safeguards) s.tech[key] = 1
  assert.equal(G.finish(s, 'space'), false)
  s.gpu = 256
  s.used = 1
  assert.equal(G.finish(s, 'space'), false)
  s.used = 0
  s.event = 0
  assert.equal(G.finish(s, 'space'), false)
  s.event = -1
  s.review = true
  assert.equal(G.finish(s, 'space'), false)
  s.review = false
  assert.ok(G.finish(s, 'space'))
  assert.equal(s.ending, 'voyager')
  assert.equal(F.ids.length, new Set(F.ids.map((id) => F.cards[id].art)).size)
})

test('时间没有硬上限，长期经营仍能查看近三月现金流和最近的月报', () => {
  const s = G.init('长跑', 1, 0, 417)
  s.cash = 500000000
  for (let i = 0; i < 180; i++) {
    complete(s)
    assert.equal(s.ending, '')
  }
  assert.equal(s.turn, 181)
  assert.equal(s.reports.length, 52)
  assert.equal(s.reports.at(-1)?.turn, 180)
  assert.equal(
    G.lastQuarter(s),
    s.reports.slice(-3).reduce((sum, r) => sum + r.profit, 0),
  )
})
