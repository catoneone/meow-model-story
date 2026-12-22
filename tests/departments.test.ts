import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import * as D from '../src/departments.ts'
import * as T from '../src/training.ts'
import * as W from '../src/world.ts'
import { firstModel, existing } from './company.ts'

function act(s: G.Game, ...keys: string[]) {
  for (const id of keys) assert.ok(G.act(s, id), id + ' month ' + s.turn)
}
function tick(s: G.Game) {
  const cash = G.forecast(s).end
  G.settle(s)
  assert.equal(s.cash, cash)
  s.review = false
  if (s.life.ready) W.afterHours(s, 0)
  if (s.event >= 0 && G.decide(s, 0) === undefined) G.decide(s, 1)
  assert.equal(s.ending, '')
}
function recruit(s: G.Game, d: number, n: number) {
  for (const p of s.life.roster) {
    if (G.members(s, d).length >= n) break
    if (p.firm > 0 && W.deptFor[p.field] === d) W.join(s, p.id)
  }
  assert.equal(G.members(s, d).length, n)
}
test('四种出身都不能在开局用现金连升三级', () => {
  for (const region of [0, 1])
    for (const origin of [0, 1, 2, 3]) {
      const s = G.init('办公室', region, origin, 202212)
      s.cash = 1e9
      for (const d of [0, 1, 2]) {
        if (s.levels[d] === 1) act(s, 'dept' + d)
        assert.equal(G.act(s, 'dept' + d), undefined)
      }
      assert.deepEqual(s.levels, [2, 2, 2])
      assert.deepEqual(s.org, D.fresh())
    }
})
test('两人产品部先交付，再用两个结算月建流程，立项只付一次且可存读', () => {
  const s = firstModel(G.init('交付', 0, 0, 202212))
  act(s, 'showcase', 'order0')
  assert.equal(G.act(s, 'dept0'), undefined)
  act(s, 'order0')
  assert.equal(s.done, 1)
  const cash = s.cash,
    ap = s.ap
  act(s, 'dept0')
  assert.equal(s.cash, cash - 145000)
  assert.equal(s.ap, ap)
  assert.equal(D.plan(s, 0)?.months, 2)
  assert.equal(G.act(s, 'dept0'), undefined)
  assert.equal(s.cash, cash - 145000)
  tick(s)
  assert.equal(s.org.work[0], 3)
  assert.equal(s.levels[0], 2)
  const loaded = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(loaded.org, s.org)
  tick(loaded)
  assert.equal(loaded.levels[0], 3)
  assert.equal(loaded.org.work[0], null)
  assert.match(loaded.reports.at(-1)!.world!.messages.join(''), /交付流程建成/)
})
test('模型按已完训数据计，卡时排除空租与暂停，训练完工当月不漏算也不重复', () => {
  const s = G.init('算力', 0, 1, 202212)
  tick(s)
  assert.equal(s.org.gpuHours, 0)
  const p = T.planFor(s)
  assert.ok(G.projectCommand(s, 'launch', p))
  assert.equal(D.completedTokens(s), 0)
  assert.ok(G.projectCommand(s, 'allocate', { ...p, cards: 0 }))
  tick(s)
  assert.equal(s.org.gpuHours, 0)
  assert.ok(G.projectCommand(s, 'allocate', p))
  tick(s)
  assert.equal(s.org.gpuHours, p.cards * T.HOURS)
  assert.equal(D.completedTokens(s), p.tokens)
  assert.ok(G.projectCommand(s, 'archive'))
  assert.equal(D.completedTokens(s), p.tokens)
  act(s, 'dept1')
  assert.equal(s.org.work[1], 0)
})
test('API 只统计有实际用量且稳定的月份，超载仍占用卡时', () => {
  const s = firstModel(G.init('开发者', 0, 0, 202212))
  act(s, 'api1-1')
  s.demand = 40000
  tick(s)
  assert.equal(s.org.stableMonths, 0)
  assert.equal(G.act(s, 'dept0'), undefined)
  assert.equal(s.org.gpuHours, 3 * T.HOURS)
  s.demand = 100
  tick(s)
  assert.equal(s.org.stableMonths, 1)
  assert.equal(s.done, 0)
  act(s, 'dept0')
})
test('各部门并行建设，先扣本部研发工时，其他部门进度不受影响', () => {
  const s = firstModel(G.init('并行', 0, 0, 4))
  s.done = 1
  act(s, 'hire4', 'hire6', 'dept1', 'dept2')
  act(s, 'dept0', 'dept1', 'dept2')
  s.life.labUsed = [4, 2, 0]
  assert.equal(D.plan(s, 0)?.rate, 0)
  tick(s)
  assert.deepEqual(s.org.work, [0, 2, 4])
  assert.deepEqual(s.life.labUsed, [0, 0, 0])
  tick(s)
  assert.deepEqual(s.levels, [2, 3, 3])
  assert.deepEqual(s.org.work, [4, null, null])
})
test('授权能免去创始人行动，骨干离开时停工，补员与重新任命后续建', () => {
  const s = G.init('带队', 0, 0, 202212)
  s.cash = 100_000_000
  s.levels[0] = 4
  s.done = 6
  recruit(s, 0, 5)
  assert.equal(G.act(s, 'dept0'), undefined)
  act(s, 'coach-2-0')
  assert.ok(D.leader(s, 0).delegated)
  const ap = s.ap
  act(s, 'dept0')
  assert.equal(s.ap, ap)
  tick(s)
  assert.equal(s.org.work[0], 10)
  const outgoing = G.members(s, 0).find((i) => i >= 4)!
  const id = W.pid(outgoing)
  s.life.roster[id].protected = 0
  s.life.offer = { id, followers: [], from: 1 }
  W.finishOffer(s)
  tick(s)
  assert.equal(s.org.work[0], 10)
  assert.equal(D.plan(s, 0)?.missing?.label, '成员')
  recruit(s, 0, 5)
  s.life.leaders[1] = -1
  tick(s)
  assert.equal(s.org.work[0], 10)
  assert.equal(D.plan(s, 0)?.missing?.label, '负责人')
  act(s, 'coach-2-0')
  tick(s)
  assert.equal(s.org.work[0], 20)
})
test('有充分业绩的成熟公司仍需持续建设，三个部门均可到七级，费率始终为正', () => {
  const s = existing('总部', 0, 0, 202212)
  s.cash = 1_000_000_000
  s.done = 20
  s.archive[0].tokens = 10_000
  s.org.gpuHours = 3_000_000
  act(s, 'move2')
  for (const d of [0, 1, 2]) {
    recruit(s, d, 12)
    const head = W.getPerson(
      s,
      G.members(s, d).find((i) => i !== 2)!,
    )
    act(s, 'coach-' + head.id + '-' + Math.min(head.pref, 1))
  }
  assert.equal(s.team.length, 36)
  const reference = s.orders[0]
  let months = 0
  while (s.levels.some((level) => level < 7)) {
    for (const d of [0, 1, 2]) if (s.levels[d] < 7 && s.org.work[d] === null) act(s, 'dept' + d)
    if (s.life.offer) act(s, 'retain-' + s.life.offer.id)
    const rent = G.hardware(s)
    const data = T.dataCost(s, T.planFor(s))
    const cost = G.deployment(s, reference)
    assert.ok(rent > 0 && data > 0 && cost > 0)
    tick(s)
    assert.ok(++months < 35)
  }
  assert.ok(months >= 13)
  assert.deepEqual(s.levels, [7, 7, 7])
  assert.deepEqual(s.org.work, [null, null, null])
  for (const d of [0, 1, 2]) assert.equal(G.act(s, 'dept' + d), undefined)
  assert.equal(D.tier(7).contracts, 5)
  assert.ok(G.deployment(s, reference) > 0)
})
test('老存档保留部门等级，迁移记录只补一次', () => {
  const s = firstModel(G.init('旧公司', 0, 0, 202212))
  s.levels = [3, 2, 3]
  const old = JSON.parse(JSON.stringify(s))
  delete old.org
  const loaded = G.hydrate(old)
  assert.deepEqual(loaded.levels, [3, 2, 3])
  assert.deepEqual(loaded.org.work, [null, null, null])
  assert.equal(loaded.org.gpuHours, T.HOURS)
  assert.equal(D.completedTokens(loaded), 36)
  assert.equal(G.hydrate(loaded).org.gpuHours, T.HOURS)
})

test('高阶建设必须有契合的负责人，实际签约上限随产品部提升', () => {
  const s = existing('交付', 0, 0, 202212)
  s.cash = 100_000_000
  s.done = 12
  act(s, 'move1')
  recruit(s, 0, 8)
  s.levels[0] = 5
  const p = s.life.roster[2]
  act(s, 'coach-2-0')
  p.trust = 10
  p.skills[1] = 10
  assert.equal(G.act(s, 'dept0'), undefined)
  assert.equal(D.plan(s, 0)?.missing?.label, '负责人契合度')
  p.trust = 90
  p.skills[1] = 90
  act(s, 'dept0', 'order0', 'order1', 'order2')
  const extra = { ...s.orders[0], id: 99, accepted: false }
  s.orders.push(extra)
  assert.equal(G.act(s, 'order99'), undefined)
  s.org.work[0] = D.tier(6).hours - 1
  tick(s)
  assert.equal(s.levels[0], 6)
  act(s, 'order99')
  assert.equal(extra.accepted, true)
})

test('部门名单不自动任命负责人，指派、调换、收回和读档后岗位一致', () => {
  const s = G.init('分工', 0, 0, 3)
  W.join(s, 4)
  assert.equal(D.leader(s, 1).person, undefined)
  assert.equal(G.act(s, 'coach-0-0'), undefined)
  assert.equal(G.act(s, 'coach-6-0'), undefined)
  act(s, 'coach-1-1')
  assert.equal(D.leader(s, 1).person?.name, '林澈')
  act(s, 'coach-4-0', 'coach-2-1')
  const saved = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.equal(D.leader(saved, 1).person?.name, '方夏')
  assert.equal(D.leader(saved, 0).person?.name, '许晴')
  assert.equal(W.teamActions(saved), 1)
  act(saved, 'reclaim-1')
  assert.equal(D.leader(saved, 1).person, undefined)
  assert.equal(W.teamActions(saved), 0)
  assert.equal(D.leader(saved, 0).person?.name, '许晴')
  assert.equal(G.members(saved, 1).length, 2)
})
