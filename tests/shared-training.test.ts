import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import * as T from '../src/training.ts'
import { nextMonth } from './company.ts'

const plan = { size: 3, tokens: 90, cards: 2, route: 0, people: 0.5 }
const half = { staff: 1, hours: 120 }
for (const researchFirst of [true, false])
  test((researchFirst ? '先研发' : '先训练') + '，人员和显卡按月共用，读档后继续并行', () => {
    let s = G.init('共用资源', 0, 0, 123)
    if (researchFirst) {
      assert.ok(G.act(s, 'rd-data', half))
      assert.equal(G.projectCommand(s, 'launch', { ...plan, people: 1 }), undefined)
      assert.equal(G.projectCommand(s, 'launch', { ...plan, cards: s.gpu }), undefined)
    }
    assert.ok(G.projectCommand(s, 'launch', plan))
    if (!researchFirst) {
      assert.equal(G.studyLimits(s, 'data').staff, 1)
      assert.equal(G.act(s, 'rd-data', { staff: 2, hours: 120 }), undefined)
      assert.ok(G.act(s, 'rd-data', half))
    }
    assert.equal(G.projectCommand(s, 'allocate', { ...plan, people: 1 }), undefined)
    s = G.hydrate(structuredClone(s))
    assert.equal(G.free(s), 2 * T.HOURS - half.hours)
    assert.equal(G.staffing(s, 1).left, 0)
    nextMonth(s)
    assert.ok(s.project!.done > 0 && G.studyFor(s, 'data')!.progress > 0)
    assert.equal(G.free(s), 2 * T.HOURS - half.hours)
    assert.equal(G.staffing(s, 1).left, 0)
    assert.ok(G.projectCommand(s, 'allocate', { ...plan, cards: 0 }))
    assert.equal(G.staffing(s, 1).left, 1)
    assert.equal(G.free(s), 4 * T.HOURS - half.hours)
    const done = s.project!.done
    nextMonth(s)
    assert.equal(s.project!.done, done)
    assert.ok(G.projectCommand(s, 'allocate', plan))
    assert.ok(G.projectCommand(s, 'cancel'))
    assert.equal(G.staffing(s, 1).left, 2)
    assert.equal(G.free(s), 4 * T.HOURS)
  })
test('人手影响吞吐且不重复扣款，完工未命名即归还人力和显卡', () => {
  const s = G.init()
  const fast = { ...plan, people: 1, tokens: 20 }
  assert.ok(T.estimate(s, fast).rate > T.estimate(s, plan).rate)
  for (const people of [0, 0.1, -1, NaN, 1.5])
    assert.equal(G.projectCommand(s, 'launch', { ...plan, people }), undefined)
  assert.ok(G.projectCommand(s, 'launch', fast))
  assert.equal(G.staffing(s, 1).left, 0)
  assert.ok(G.projectCommand(s, 'allocate', { ...fast, people: 0.5 }))
  assert.equal(G.staffing(s, 1).left, 1)
  const rent = G.hardware(s, 2)
  nextMonth(s)
  assert.ok(s.project!.finished)
  assert.equal(s.project!.spend, rent)
  assert.equal(G.free(s), s.gpu * T.HOURS)
  assert.equal(G.staffing(s, 1).left, 2)
})

test('创业先签租约，首批现货按出身限量，月底才扣租金', () => {
  for (const city of [0, 1])
    for (const origin of [0, 1, 2, 3]) {
      const s = G.founding('橘子', city, origin, 19)
      const cash = s.cash
      const max = origin === 2 ? 8 : 4
      assert.equal(s.gpu, 0)
      assert.equal(G.hardware(s), 0)
      assert.equal(G.projectCommand(s, 'launch', T.examples[0]), undefined)
      assert.equal(G.act(s, 'gpu' + max * 2), undefined)
      assert.equal(G.clusterQuote(s, 'A100', max).wait, 0)
      assert.ok(G.act(s, 'gpu' + max))
      assert.equal(s.gpu, max)
      assert.equal(s.cash, cash)
      assert.equal(s.pending, undefined)
      assert.equal(G.hardware(s), G.hardware(s, max))
      assert.ok(G.hardware(s) > 0)
      assert.equal(G.clusterQuote(s, 'A100', max * 2).wait, city ? 0 : origin === 2 ? 2 : 1)
    }
})
test('Infra 只在有线上业务时能切换，支援增加当月 API 容量，不改新模型属性', () => {
  const s = G.init()
  s.model = 3
  s.stats = [45, 60, 65]
  assert.ok(G.projectCommand(s, 'launch', plan))
  assert.equal(G.projectCommand(s, 'infra-1'), undefined)
  s.online = 1
  const p = s.project!
  const stats = p.stats.slice()
  const rate = T.throughput(s, p).rate,
    capacity = G.service(s).capacity
  assert.ok(G.projectCommand(s, 'infra-1'))
  assert.ok(Math.abs(T.throughput(s, p).rate * 1.12 - rate) < 1e-6)
  assert.ok(Math.abs(G.service(s).capacity - capacity * 1.25) < 2)
  assert.deepEqual(p.stats, stats)
  assert.ok(G.projectCommand(s, 'cancel'))
  assert.equal(G.service(s).capacity, capacity)
})
