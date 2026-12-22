import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import * as D from '../src/departments.ts'
import * as O from '../src/offices.ts'
import * as T from '../src/training.ts'
import { tech } from '../src/content.ts'
import { largeLab, season } from '../design/keepsake/season.ts'
import { nextMonth } from './company.ts'

test('推荐人数随科技变化，投入可超过三倍，额外人力的回报递减', () => {
  const s = season()
  assert.equal(new Set(tech.map((t) => G.labWork(t).n)).size > 15, true)
  const l = G.studyLimits(s, 'warmup')
  assert.ok(l.staff > l.ref.n * 3)
  assert.ok(G.act(s, 'rd-warmup', { staff: l.staff, hours: 100 }))
  assert.equal(G.studyLimits(s, 'math').staff, 0)
  assert.equal(G.studyLimits(s, 'warmup').staff, l.staff)
  assert.ok(G.adjustStudy(s, 'warmup', null))
  assert.equal(G.studyLimits(s, 'math').staff, l.staff)
  const rate = (n: number) => G.studyEstimate(s, 'distill', { staff: n, hours: 100 }).peopleRate
  assert.equal(rate(4), 1)
  assert.ok(rate(6) - rate(4) > rate(8) - rate(6))
  assert.ok(rate(8) - rate(6) > rate(10) - rate(8))
  const old = rate(12)
  s.levels[1]++
  assert.ok(rate(12) > old)
  const before = rate(12)
  s.life.roster[0].skills[1] = 99
  assert.ok(rate(12) > before)
  assert.equal(G.studyLimits(s, 'math').staff, l.staff)
})
test('总部扩租和集中招聘产生可落座、有薪资的真实员工，每月限一批', () => {
  const s = G.init('扩租', 0, 3, 89)
  assert.equal(G.act(s, 'expandHQ'), undefined)
  for (const key of ['move2', 'hr', 'expandHQ', 'expandHQ', 'expandHQ']) assert.ok(G.act(s, key))
  assert.equal(G.act(s, 'expandHQ'), undefined)
  assert.equal(O.capacity(s), 192)
  assert.equal(new Set(s.life.roster.map((p) => p.name)).size, s.life.roster.length)
  const before = G.payroll(s),
    payroll = G.recruiting(s, 1).monthly
  assert.ok(G.act(s, 'recruitTeam-1'))
  assert.equal(G.payroll(s), before + payroll)
  assert.equal(G.act(s, 'recruitTeam-2'), undefined)
  nextMonth(s)
  assert.ok(G.act(s, 'recruitTeam-2'))
  assert.equal(s.team.length, 24)
  assert.ok(s.team.every((id) => s.desks.includes(id)))
})
test('140 人模型部可把 120 人 RSI 课题调到 140 人，续排、存读和实际进度一致', () => {
  const s = largeLab(),
    key = 'rsi'
  assert.equal(G.members(s, 1).length, 140)
  const limits = G.studyLimits(s, key)
  assert.equal(limits.ref.n / 2, 120)
  assert.equal(limits.staff / 2, 140)
  assert.equal(O.floors(s).flatMap((f) => f.members.filter((i) => i >= 0)).length, s.team.length)
  assert.equal(G.adjustStudy(s, key, { ...limits.defaultPlan, staff: 281 }), false)
  assert.ok(G.adjustStudy(s, key, { ...limits.defaultPlan, staff: 280 }))
  assert.equal(D.staffing(s, 1).left, 0)
  const saved = G.hydrate(structuredClone(s))
  const forecast = G.projection(saved, G.studyFor(saved, key)!)
  nextMonth(saved)
  assert.equal(G.studyFor(saved, key)!.progress, forecast.next)
  assert.equal(G.studyFor(saved, key)!.staff, 280)
})
test('旧档过量预订仅收回超出人数的部分，计划保留，闲置显卡释放', () => {
  const s = season()
  const used = s.used
  assert.ok(G.act(s, 'rd-warmup', { staff: 1, hours: 100 }))
  s.life.labUsed[1] = 5
  const saved = G.hydrate(structuredClone(s))
  assert.equal(saved.used, used)
  assert.equal(G.studyFor(saved, 'warmup')!.staff, 0)
  assert.equal(G.studyFor(saved, 'warmup')!.plan.staff, 1)
  nextMonth(saved)
  assert.equal(G.studyFor(saved, 'warmup')!.staff, 1)
})
test('型号和总数一次预约，交付前按原配置计费，支持取消、到货和限制校验', () => {
  const s = season()
  const before = structuredClone(s)
  const { action, rent, wait, delta } = G.clusterQuote(s, 'H100', 16)
  assert.deepEqual(s, before)
  assert.equal(wait, 2)
  assert.equal(rent, G.hardware(s) + delta)
  assert.equal(G.act(s, 'fleet-17-H100'), undefined)
  assert.equal(G.act(s, 'fleet-512-H100'), undefined)
  assert.equal(G.act(s, 'fleet-16-B300'), undefined)
  assert.ok(G.act(s, action.id))
  assert.equal(G.act(s, 'gpu8'), undefined)
  assert.equal(G.act(s, 'switch-H100'), undefined)
  assert.ok(G.act(s, 'cancelGPU'))
  assert.equal(s.pending, undefined)
  assert.ok(G.act(s, action.id))
  nextMonth(s)
  assert.equal(G.hardware(s), G.hardware(before))
  assert.equal(s.gpu, before.gpu)
  nextMonth(s)
  assert.equal(G.chipName(s), 'H100')
  assert.equal(s.gpu, 16)
  assert.equal(s.pending, undefined)
  assert.equal(G.hardware(s), rent)
  s.used = T.HOURS * 9
  assert.equal(G.act(s, 'fleet-8-A100'), undefined)
  s.used = 0
  s.issues.ascend = 0
  assert.equal(G.act(s, 'fleet-8-A100'), undefined)
})

test('待交付的缩容租约限制训练和 API，原集群短期卡时保留到交付', () => {
  const s = season()
  s.gpu = 16
  const before = T.free(s)
  assert.ok(G.act(s, 'fleet-4-H100'))
  assert.equal(T.slots(s), 4)
  assert.equal(T.free(s), before)
  assert.equal(G.act(s, 'api8-1'), undefined)
  assert.ok(!G.projectCommand(s, 'launch', { ...T.planFor(s), cards: 8 }))
  assert.ok(G.act(s, 'cancelGPU'))
  assert.ok(T.slots(s) > 4)
})
