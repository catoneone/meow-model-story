import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import { assist } from '../src/departments.ts'
import * as W from '../src/world.ts'
import * as T from '../src/training.ts'
import { models, labels, ranking } from '../src/bench.ts'
import { headlines, turnOf, timeline } from '../src/history.ts'
import { offset } from '../src/stories.ts'
import { existing, nextMonth } from './company.ts'
import { season } from '../design/keepsake/season.ts'

test('未启用模型时只显示三条基础方向，产品试点是智能体工程的入口', () => {
  const s = G.init('试点', 0, 3, 10)
  s.insight = 200
  const tracks = (game: G.Game) => Array.from({ length: 10 }, (_, i) => i).filter((i) => G.trackOpen(game, i))
  assert.deepEqual(tracks(s), [0, 5, 7])
  for (const k of ['quant', 'sft', 'sdk', 'pilot', 'repo']) assert.equal(G.act(s, 'rd-' + k), undefined)
  const current = existing('试点', 0, 3, 10)
  current.insight = 20
  current.gpu = 16
  assert.deepEqual(tracks(current), [0, 1, 2, 3, 5, 7])
  assert.ok(G.act(current, 'rd-sft'))
  assert.equal(G.discovered(current, 'pilot'), false)
  assert.ok(G.act(current, 'rd-sdk'))
  assert.equal(G.discovered(current, 'pilot'), false)
  nextMonth(current)
  assert.equal(G.discovered(current, 'pilot'), true)
  assert.equal(G.trackOpen(current, 6), false)
  assert.equal(G.act(current, 'rd-repo'), undefined)
  assert.ok(G.act(current, 'rd-pilot'))
  assert.equal(G.trackOpen(current, 6), false)
  nextMonth(current)
  assert.equal(G.trackOpen(current, 6), true)
  assert.ok(assist(current, 0, 1))
  assert.ok(G.act(current, 'rd-repo'))
  nextMonth(current)
  delete current.tech.pilot
  assert.equal(G.trackOpen(G.hydrate(structuredClone(current)), 6), true)
})

test('同月两条新闻均入报，需求和研发费按各自节点变化', () => {
  const s = existing('报纸', 0, 3, 9)
  s.turn = turnOf('2023-02')
  const cost = () => G.research(s).find((a) => a.id === 'rd-sdk')!.cost!
  const before = cost(),
    demand = s.demand
  G.settle(s)
  assert.equal(headlines(s.turn).length, 2)
  for (const h of headlines(s.turn)) assert.equal(s.log.filter((x) => x.text.startsWith(h.title)).length, 1)
  assert.equal(s.demand, Math.round(demand * 1.2))
  assert.equal(cost(), Math.round(before * 0.8))
  assert.ok(timeline.every((h) => h.url.startsWith('https://')))
  const t = G.init('显卡', 0, 3, 17)
  t.turn = turnOf('2024-02')
  const insight = t.insight + G.monthlyInsight(t)
  G.settle(t)
  assert.equal(t.insight, insight + 3)
  assert.ok(t.log.some((x) => x.text.includes('Blackwell')))
})

test('隔月保留赴约进度，在 2、5、8 格推进故事，结算一次只留一份记录', () => {
  const s = G.init('夜宵', 0, 3, 16)
  for (const [amount, total, ready] of [
    [1, 1, false],
    [0, 1, false],
    [1, 2, true],
    [3, 5, true],
    [3, 8, true],
  ] as const) {
    for (let i = 0; i < amount; i++) assert.ok(W.schedule(s, 1, 1))
    G.settle(s)
    assert.equal(s.life.outings, total)
    assert.equal(s.life.ready, ready)
    s.review = false
    if (ready) {
      const title = W.night(s).name
      assert.ok(W.afterHours(s, 0))
      assert.equal(W.afterHours(s, 0), undefined)
      assert.equal(s.life.journal?.[0].title, title)
      assert.equal(s.life.journal?.[0].turn, s.turn - 1)
    }
    if (s.event >= 0) {
      const choice = G.currentEvent(s).choices[1].title
      G.decide(s, 1)
      assert.equal(s.life.journal?.[0].choice, choice)
      const size = s.life.journal!.length
      assert.equal(G.decide(s, 1), undefined)
      assert.equal(s.life.journal!.length, size)
    }
  }
  const saved = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(saved.life.journal, s.life.journal)
  assert.equal(new Set(saved.life.journal?.filter((p) => p.kind === '下班以后').map((p) => p.title)).size, 3)
  assert.equal(W.nextNight(saved), 11)
  assert.equal(G.init().life.journal?.length ?? 0, 0)
})

test('日程可以约人叙旧，旧的主攻与竞标指令不再生效', () => {
  const s = G.init('新知', 0, 3, 57),
    before = structuredClone(s)
  for (const id of ['focus-0', 'bid-0', 'publish-0', 'publish-1', 'publish-2'])
    assert.equal(G.act(s, id), undefined)
  assert.deepEqual(s, before)
  assert.ok(W.schedule(s, 0, 1, 7))
  assert.equal(W.schedule(s, 0, 1, 7), false)
  assert.equal(W.schedule(s, 0, 1, 73), false)
  assert.equal(s.ap, before.ap - 1)
  G.settle(s)
  assert.equal(s.life.roster[7].bond, before.life.roster[7].bond + 15)
  assert.equal(s.life.meetups.length, 0)
})

test('购置备机后遇到集群故障，余额不足也能处理，后果存入相册', () => {
  const s = existing()
  s.event = offset + 14
  G.decide(s, 0)
  assert.equal(s.life.flags.backup, true)
  s.cash = 0
  s.event = offset
  assert.match(G.currentEvent(s).choices[1].title, /备机/)
  G.decide(s, 1)
  assert.equal(s.event, -1)
  assert.equal(s.cash, 0)
  assert.equal(s.life.damage, false)
  assert.match(s.life.journal![0].result, /没有中断/)
})

test('榜单按月份和同行进度扩展，同一模型与订单使用同一套领域分数', () => {
  const s = G.init()
  assert.deepEqual(
    models(s).map((x) => x.pool),
    [3, 3, 3],
  )
  assert.equal(models(s).length, 3)
  s.life.firms[1].points[1] = 14
  assert.equal(models(s).filter((x) => x.pool === 2).length, 1)
  s.turn = turnOf('2023-03')
  assert.equal(models(s).filter((x) => x.pool === 3).length, 5)
  const mid = season()
  assert.equal(mid.turn, turnOf('2024-03'))
  assert.deepEqual(
    [1, 2, 3].map((pool) => models(mid).filter((x) => x.pool === pool).length),
    [3, 4, 8],
  )
  const now = models(mid).find((x) => x.current)!
  assert.deepEqual(now.values, [mid.stats[0], ...T.scores(mid), ...mid.stats.slice(1)])
  assert.ok(
    models(mid).every((x) => x.values.length === labels.length && x.values.every((n) => n >= 0 && n <= 100)),
  )
  assert.match(ranking(mid, 'rank-code-1'), /HumanEval ↓/)
  assert.doesNotMatch(ranking(mid, 'rank-code-1').split('<tbody>')[1], /对话喵/)
})
