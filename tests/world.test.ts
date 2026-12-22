import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import { assist } from '../src/departments.ts'
import { existing, firstModel } from './company.ts'
import * as W from '../src/world.ts'
import * as T from '../src/training.ts'
import { incidents, offset, endings } from '../src/stories.ts'
import { lanes, tiles, names, lines } from '../src/cards.ts'
import { origins, regions, tech } from '../src/content.ts'
import { required } from '../src/panels.ts'
const act = (s: G.Game, ...ids: string[]) => ids.forEach((k) => assert.ok(G.act(s, k), k + ' at ' + s.turn))
function next(s: G.Game) {
  const month = s.turn
  G.settle(s)
  assert.equal(s.reports.at(-1)?.turn, month)
  s.review = false
  if (s.life.ready) W.afterHours(s, 0)
  if (s.event >= 0) {
    G.decide(s, 1)
    if (s.event >= 0) G.decide(s, 0)
  }
  assert.equal(s.event, -1)
}
test('同一局关系网稳定，不同局履历变化，熟人介绍路径连通', () => {
  for (let i = 0; i < regions.length * origins.length; i++) {
    const s = G.init('萌芽', i % regions.length, Math.floor(i / regions.length), 3423 + i),
      w = s.life
    assert.equal(w.roster.length, 192)
    assert.equal(new Set(w.roster.map((p) => p.name)).size, 192)
    assert.deepEqual(w, W.createLife(s, w.seed))
    assert.notDeepEqual(w.roster, W.createLife(s, w.seed + 1).roster)
    assert.equal(s.team.length, w.roster.filter((p) => !p.firm).length)
    assert.equal(W.dept(s, 2), origins[s.origin].department)
    assert.deepEqual(W.player(s).points, [])
    assert.equal(G.client(s, 0), i % 2 ? '亚麻逊' : '拼好好')
    const reachable = new Set([0])
    for (const id of reachable) {
      const p = w.roster[id]
      assert.equal(W.pid(W.sid(id)), id)
      for (const e of p.links) {
        const q = w.roster[e.id]
        assert.ok(q.links.some((link) => link.id === p.id && link.kind === e.kind))
        if (e.kind === 0) assert.equal(p.school, q.school)
        if (e.kind === 1) assert.equal(p.last, q.last)
        reachable.add(e.id)
      }
    }
    assert.equal(reachable.size, 192)
    assert.ok(w.roster.every((p) => W.pathTo(s, p.id).length <= 2))
    const far = w.roster.find((p) => !W.pathTo(s, p.id).length && !W.market(p))!
    for (const key of ['sign-' + far.id + '-0', 'ask-' + far.id + '-1', 'intro-' + far.id + '-4'])
      assert.equal(G.act(s, key), undefined)
    const path = W.pathTo(s, 5, 4)
    assert.deepEqual(path, [4, 5])
    assert.equal(G.act(s, 'sign-5-0'), undefined)
    act(s, 'intro-5-4')
    assert.equal(G.act(s, 'intro-6-4'), undefined)
    assert.ok(W.united(s, 5))
    assert.equal(W.canRefer(s, w.roster[5]), false)
  }
})
test('量化创始人自筹一千万，两地履历、首次赴约和路演随出身变化', () => {
  for (const [region, [school, employer]] of [
    ['浙里大学', '幻放量化'],
    ['麻薯理工', '西格喵量化'],
  ].entries()) {
    const s = G.init('橘子', region, 3, 202212)
    assert.equal(s.cash, 10_000_000)
    assert.equal(s.round, 0)
    assert.equal(G.shares(s), 100)
    assert.deepEqual(s.levels, [1, 1, 1])
    assert.equal(s.gpu, 4)
    assert.deepEqual(s.tech, {})
    assert.equal(s.life.roster[0].field, 0)
    assert.equal(W.dept(s, 2), 1)
    const founder = s.life.roster[0]
    assert.equal(founder.school, school)
    assert.equal(founder.last, employer)
    assert.equal(W.founderTitle(s), employer + '创始人')
    assert.equal(founder.links.find((e) => e.id === 4)?.kind, 1)
    assert.match(W.night(s).line, /几比特/)
    assert.match(W.night(s).text, /止损/)
    G.settle(s)
    assert.equal(s.reports[0].profit, s.cash - 10_000_000)
    const saved = G.hydrate(JSON.parse(JSON.stringify(s)))
    assert.match(G.currentEvent(saved).text, /胸牌/)
    assert.equal(saved.origin, 3)
    assert.equal(saved.cash, s.cash)
    assert.deepEqual(saved.life, s.life)
  }
})
test('旧校名在简历和校友关系中同步更新，人物与进度保持不变', () => {
  const current = G.init('萌芽', 0, 0, 202212)
  const old = structuredClone(current)
  for (const [school, legacy] of [
    ['北鲸大学', '北景大学'],
    ['上海焦糖大学', '上海胶大'],
    ['西安焦糖大学', '西安胶大'],
  ]) {
    const alumni = old.life.roster.filter((p) => p.school === school)
    assert.ok(alumni.some((p) => p.links.some((link) => link.kind === 0)))
    for (const person of alumni) {
      person.school = legacy
      for (const link of person.links) if (link.kind === 0) link.via = legacy
    }
  }
  assert.deepEqual(G.hydrate(old), current)
  assert.deepEqual(G.hydrate(old), current)
})
test('部门工作独立于日程，月报先于夜间剧情先于行业事件，存读档只兑现一次', () => {
  const s = existing('新月', 0, 0, 17)
  act(s, 'order0', 'order0')
  for (const j of [1, 1, 2, 0]) assert.ok(W.schedule(s, j, 1))
  assert.equal(s.ap, 4)
  assert.equal(W.energyAfter(s), 89)
  assert.equal(W.timeUsed(s), 0)
  assert.ok(W.schedule(s, 0, -1))
  assert.equal(W.energyAfter(s), 98)
  G.settle(s)
  assert.equal(required(s), 'review')
  const saved = G.hydrate(JSON.parse(JSON.stringify(s)))
  saved.review = false
  assert.equal(required(saved), 'night')
  assert.equal(G.decide(saved, 0), undefined)
  assert.equal(G.act(saved, 'rd-sft'), undefined)
  assert.equal(W.schedule(saved, 1, 1), false)
  assert.ok(W.afterHours(saved, 0))
  assert.equal(W.afterHours(saved, 0), undefined)
  assert.equal(required(saved), 'event')
  assert.ok(saved.life.friends.length > s.life.friends.length)
  G.decide(saved, 1)
  assert.equal(required(saved), '')
  assert.equal(saved.life.tales, 1)
  assert.equal(saved.life.flags.share, true)
})
test('九段剧情之后仍能赴约，过往的选择影响后面的代价', () => {
  const s = G.init('狸花', 0, 1, 11)
  const stories = new Set()
  for (let j = 0; j < 12; j++) {
    const t = W.night(s)
    if (j < 9) stories.add(t.name)
    if (j === 4) {
      s.life.flags.trust = false
      assert.equal(W.night(s).penalty, 2)
      s.life.flags.trust = true
      assert.equal(W.night(s).penalty, 0)
    }
    s.life.ready = true
    assert.ok(W.afterHours(s, 0))
  }
  assert.equal(stories.size, 9)
  assert.equal(s.life.tales, 12)
})
test('只邀约本人，带队需另行任命，留任会影响关联员工和工资', () => {
  const s = G.init('桃花', 0, 1, 19)
  const start = G.payroll(s)
  act(s, 'ask-4-1', 'ask-4-2', 'ask-4-0')
  assert.equal(s.ap, 8)
  assert.equal(G.act(s, 'sign-4-1'), undefined)
  act(s, 'sign-4-2')
  assert.equal(s.team.length, 5)
  assert.equal(s.life.leaders[0], -1)
  assert.equal(G.act(s, 'sign-7-0'), undefined)
  assert.equal(G.act(s, 'hire8'), undefined)
  act(s, 'coach-4-0')
  for (const id of [5, 6]) W.join(s, id)
  assert.equal(s.team.length, 7)
  assert.equal(
    G.payroll(s) - start,
    [4, 5, 6].reduce((n, p) => n + G.salary(s, W.sid(p)), 0),
  )
  assert.equal(s.life.leaders[0], 4)
  assert.ok(W.fit(s.life.roster[4], 0) > W.fit(s.life.roster[4], 1))
  assert.equal(W.teamActions(s), 1)
  next(s)
  assert.equal(s.capacity, W.time(s.life.hp) + 1)
  s.life.offer = { from: 2, id: 4, followers: [5, 6] }
  const keep = structuredClone(s)
  act(keep, 'retain-4')
  next(keep)
  assert.equal(keep.team.length, 7)
  act(s, 'retain-5')
  s.turn = 5
  next(s)
  assert.equal(s.team.length, 5)
  assert.equal(s.life.leaders[0], -1)
  assert.equal(s.life.roster[5].firm, 0)
  assert.equal(s.life.roster[4].firm, 2)
  assert.equal(G.payroll(s), start + G.salary(s, W.sid(5)))
})
test('HR 接手面试后不占创始人时间，动态员工能参与部门建设', () => {
  const s = G.init('新生', 1, 0, 24)
  assert.deepEqual(W.applicants(s), [])
  act(s, 'hr')
  assert.equal(W.applicants(s).length, 6)
  const p = W.applicants(s)[0],
    d = W.deptFor[p.field]
  const start = G.staffing(s, d).max
  act(s, 'ask-' + p.id + '-0', 'ask-' + p.id + '-2')
  assert.equal(s.ap, 8)
  act(s, 'sign-' + p.id + '-0')
  assert.equal(s.ap, 8)
  assert.ok(G.members(s, d).includes(W.sid(p.id)))
  assert.equal(G.staffing(s, d).max, start + 2)
  assert.equal(G.act(s, 'sign-' + p.id + '-0'), undefined)
})
test('科技卡覆盖全部项目，进阶技术占用对应部门成员', () => {
  assert.equal(new Set(tiles).size, 96)
  assert.equal(names.length, tiles.length)
  assert.equal(lines.length, tiles.length)
  assert.deepEqual(new Set(lanes.flatMap(([, list]) => list.split(' '))), new Set(tech.map((t) => t.key)))
  for (const t of tech) assert.ok(tiles.includes(t.key))
  const s = existing('起点', 0, 0, 2)
  act(s, 'rd-checkpoint', 'rd-sft')
  assert.equal(G.staffing(s, 2).max, 2)
  assert.equal(G.act(s, 'rd-mesh'), undefined)
  next(s)
  act(s, 'rd-mesh')
  assert.equal(G.studyFor(s, 'mesh')!.staff, 2)
  assert.equal(G.staffing(s, 2).left, 0)
  assert.equal(G.act(s, 'rd-guard'), undefined)
  act(s, 'rd-sft', 'rd-distill')
  assert.equal(G.staffing(s, 1).left, 0)
  next(s)
  assert.ok(G.studyFor(s, 'mesh')!.progress > 0)
  assert.ok(G.adjustStudy(s, 'mesh', null))
  assert.equal(G.staffing(s, 2).left, 2)
  act(s, 'rd-guard')
})
for (const [l, route] of W.lanes.entries())
  test('从真实开局抢到首发 · ' + route.name, () => {
    const s = firstModel(G.init('萌芽', 0, [1, 0, 2][l], 202212))
    if (l === 2) for (let j = 0; j < 2; j++) assert.ok(assist(s, 1, 1))
    assert.equal(G.act(s, 'publish-' + l), undefined)
    act(
      s,
      ...[
        ['rd-sft', 'rd-eval'],
        ['showcase', 'order0', 'order0', 'rd-rag', 'rd-sdk'],
        ['rd-sft', 'rd-eval'],
      ][l],
    )
    for (let i = 0; i < 6 && W.gate(s, l); i++) {
      if (i === 1 && l === 2) act(s, 'rd-eval', 'rd-quant')
      if (i === 2 && l === 2) act(s, 'api1-2')
      if (i === 1 && l === 1) act(s, 'rd-sft', 'referral', 'order1')
      if (i === 2 && l === 1) act(s, 'order1')
      next(s)
    }
    assert.equal(s.life.waves[l], -1)
    assert.equal(W.gate(s, l), '')
    const before = structuredClone(s)
    act(s, 'publish-' + l)
    assert.equal(s.life.waves[l], 0)
    assert.equal(s.cash, before.cash - 48000)
    assert.equal(G.act(s, 'publish-' + l), undefined)
    if (l === 0) {
      assert.ok(G.research(s)[0].cost! < G.research(before)[0].cost!)
      assert.ok(T.effective(s, T.planFor(s)) > T.effective(before, T.planFor(before)))
    } else if (l === 1) {
      for (const run of [s, before]) act(run, 'prospect')
      assert.ok(G.deployment(s, s.orders[0]) < G.deployment(before, before.orders[0]))
      for (const run of [s, before]) {
        run.orders = []
        next(run)
        act(run, 'prospect')
      }
      assert.ok(s.orders[0].price > before.orders[0].price)
      assert.equal(s.orders[0].need[0], before.orders[0].need[0] + 2)
    } else {
      assert.ok(G.rentRate(s) < G.rentRate(before))
      assert.ok(G.service(s).wanted > G.service(before).wanted)
      const service = G.service(s)
      assert.equal(service.income, Math.round(service.volume * 44.8 * 0.8))
    }
  })
test('技术不足时无法发布。同行会独立发布，跟进不会夺走首发', () => {
  const s = G.init('萌芽', 0, 1, 1)
  for (; s.turn < 22; s.turn++) {
    W.advanceWorld(s)
    if (s.turn < 4) assert.ok(!s.life.offer && s.life.waves.every((x) => x < 0))
  }
  assert.equal(G.act(s, 'publish-0'), undefined)
  const leader = s.life.waves[0]
  assert.ok(leader > 0)
  assert.ok(s.life.firms[leader].released[0] > 3)
  assert.ok(new Set(s.life.waves.map((v, i) => s.life.firms[v].released[i])).size > 1)
  s.trained = 1
  s.model = 3
  s.tech.eval = 1
  s.stats[0] = 45
  const money = s.cash
  act(s, 'publish-0')
  assert.equal(s.cash, money - 24000)
  assert.equal(s.life.waves[0], leader)
})
test('集群和榜单事件持续到技术补救，满足条件可直接避开损失', () => {
  const s = G.init('月球', 0, 2, 1)
  const p = T.planFor(s)
  const rate = T.throughput(s, p).rate
  s.event = offset
  assert.equal(G.decide(s, 2), undefined)
  G.decide(s, 1)
  assert.ok(Math.abs(T.throughput(s, p).rate / rate - 0.7) < 0.001)
  act(s, 'rd-checkpoint')
  next(s)
  act(s, 'rd-guard')
  assert.equal(s.life.damage, true)
  next(s)
  assert.equal(s.life.damage, true)
  next(s)
  assert.equal(s.life.damage, false)
  s.event = offset + 1
  G.decide(s, 1)
  assert.equal(G.fund(s).reason, '需完成独立盲测')
  assert.ok(assist(s, 1, 1))
  act(s, 'rd-data', 'rd-eval')
  next(s)
  act(s, 'rd-filter')
  next(s)
  act(s, 'rd-audit')
  assert.notEqual(s.life.scandal, 0)
  next(s)
  assert.equal(s.life.scandal, 0)
  assert.equal(s.life.exposed, false)
  assert.equal(W.techRisks(s), 0)
  assert.equal(W.issueCount(s), G.activeIssues(s).length)
  assert.equal(incidents.length, 20)
})
test('旧存档保留经营进度，新增日程不重复加点。收购后不可再经营', () => {
  const old = JSON.parse(JSON.stringify(G.init('旧版', 0, 2, 103)))
  delete old.life
  old.capacity = 3
  old.ap = 1
  const s = G.hydrate(old)
  assert.equal(s.ap, 6)
  assert.equal(G.hydrate(s).ap, 6)
  assert.equal(s.life.roster.length, 192)
  s.event = offset + 13
  G.decide(s, 0)
  assert.equal(required(s), 'ending')
  assert.equal(W.storyEnd(s), 'acquired')
  assert.equal(G.act(s, 'order0'), undefined)
  assert.equal(Object.keys(endings).length, 17)
})

test('路演要有业务进展，每月只能去一次活动，引荐只适用于下一轮', () => {
  const s = existing('会客厅', 0, 0, 671)
  assert.equal(G.act(s, 'visit-0'), undefined)
  act(s, 'order0', 'order0')
  assert.equal(s.rep, 14)
  assert.ok(G.fund(s).reason)
  act(s, 'visit-0', 'fund')
  assert.equal(s.ap, 8)
  assert.equal(s.life.pitch, false)
  act(s, 'rd-eval')
  assert.equal(G.act(s, 'visit-2'), undefined)
  next(s)
  const n = s.life.friends.length
  const insight = s.insight
  act(s, 'visit-2')
  assert.equal(s.life.friends.length, n + 2)
  assert.equal(s.insight, insight + 1)
})
