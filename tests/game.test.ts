import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../src/training.ts'
import * as W from '../src/world.ts'
import * as G from '../src/game.ts'
import { assist } from '../src/departments.ts'
import { existing, firstModel } from './company.ts'
import { regions, origins, tech, responses, regional, events } from '../src/content.ts'
import { turnOf, dateOf, timeline } from '../src/history.ts'
const doIt = (s: G.Game, key: string) => assert.ok(G.act(s, key), key + ' unavailable at ' + s.turn)
function tick(s: G.Game, decision = 1) {
  const turn = s.turn
  G.settle(s)
  const r = s.reports.at(-1)!
  assert.equal(r.turn, turn)
  assert.equal(r.start + r.entries.reduce((sum, e) => sum + e.amount, 0), r.balance)
  assert.equal(s.review, true)
  s.review = false
  if (!s.ending && s.event !== -1) {
    if (s.event === 101) decision = 0
    if (G.decide(s, decision) === undefined) G.decide(s, 1 - decision)
    assert.equal(s.event, -1)
  }
}
test('第一笔订单的现金流、部署费和奖励逐项对账', () => {
  const s = firstModel(G.init())
  doIt(s, 'showcase')
  const initialAp = s.ap
  const start = s.cash
  const expected = s.orders[0].price - G.deployment(s, s.orders[0])
  doIt(s, 'order0')
  assert.equal(s.cash - start, G.deposit(s.orders[0]))
  doIt(s, 'order0')
  assert.equal(s.cash - start, expected + 30000)
  assert.equal(s.done, 1)
  assert.equal(s.stage, 1)
  assert.equal(s.orders.length, 0)
  assert.equal(s.ap, initialAp)
  assert.equal(s.life.labUsed[0], 1)
  const delta = G.forecast(s).delta
  tick(s)
  assert.equal(s.reports.at(-1)!.profit, expected + delta)
  assert.equal(s.start - start, expected + delta + 30000)
  assert.equal(s.orders.length, 0)
  doIt(s, 'referral')
  doIt(s, 'prospect')
  assert.equal(s.orders.length, 2)
})
test('项目临期及逾期，验收前置和预赔付一致', () => {
  const s = existing()
  doIt(s, 'order1')
  assert.equal(G.act(s, 'order1'), undefined)
  tick(s)
  tick(s)
  const f = G.forecast(s)
  assert.equal(f.fees, G.penalty(s.orders[1]))
  tick(s)
  assert.equal(s.reports.at(-1)?.balance, f.end)
  assert.equal(s.reports.at(-1)?.failures, 1)
})
test('地区影响薪酬与租卡延迟，占用的卡不能退租', () => {
  const s = G.init(),
    us = G.init('H', 1)
  assert.ok(G.payroll(us) > G.payroll(s))
  assert.ok(G.hardware(us) < G.hardware(s))
  doIt(s, 'gpu8')
  doIt(us, 'gpu8')
  assert.equal(s.gpu, 4)
  assert.equal(us.gpu, 8)
  tick(s)
  assert.equal(s.gpu, 8)
  assert.ok(G.act(s, 'rd-math', { staff: 1, hours: 1600 }))
  assert.equal(G.act(s, 'gpu2'), undefined)
  doIt(s, 'gpu16')
  doIt(s, 'cancelGPU')
  assert.equal(s.pending, undefined)
})
test('技术树允许超前研发，公开后降低积累门槛和预算', () => {
  const a = existing('朝露', 0, 1)
  const exp = G.research(a).find((x) => x.id === 'rd-grpo')!
  assert.equal(exp.reason, '需积累 46')
  a.insight = 50
  doIt(a, 'gpu8')
  tick(a)
  doIt(a, 'rd-grpo')
  assert.ok(a.turn < turnOf('2024-02-05'))
  a.turn = turnOf('2024-02-05')
  assert.equal(G.threshold(a, 'grpo'), 38)
  assert.ok(G.research(a).find((x) => x.id === exp.id)!.cost! < exp.cost!)
  for (const t of tech) if (t.requires) assert.ok(tech.some((k) => k.key === t.requires))
  assert.equal(dateOf(1), '2022 年 12 月')
  assert.equal(dateOf(49), '2026 年 12 月')
  assert.equal(timeline.length, 27)
})
test('模型研发、API 卡数、运营和招聘受真实状态约束', () => {
  const s = existing('喵', 0, 0, 1)
  assert.equal(G.act(s, 'rd-distill'), undefined)
  doIt(s, 'rd-sft')
  doIt(s, 'rd-eval')
  assert.equal(G.free(s), 608 + 2 * T.HOURS)
  tick(s)
  doIt(s, 'api2-1')
  assert.ok(s.online === 2 && s.launched)
  assert.equal(G.free(s), 2 * T.HOURS)
  for (const i of [0, 0, 0, 2, 2]) assert.ok(W.schedule(s, i, 1))
  for (let k = 0; k < 3; k++) assert.ok(assist(s, 0, 1))
  if (s.ap) assert.ok(assist(s, 1, 1))
  assert.equal(s.ap, 0)
  assert.ok(G.act(s, 'rd-distill'))
  assert.equal(G.act(s, 'gpu2'), undefined)
  const f = G.forecast(s)
  tick(s)
  assert.equal(s.start, f.end)
  doIt(s, 'screen-10-3')
  doIt(s, 'hire5')
  assert.ok(s.team.includes(5))
  assert.equal(G.act(s, 'hire5'), undefined)
  doIt(s, 'campaign')
  assert.equal(G.act(s, 'campaign'), undefined)
  tick(s)
  assert.equal(s.capacity, W.time(s.life.hp) + 1)
})
test('全部区域冲击会长期存在，只有投资和部门建设可解决', () => {
  for (let region = 0; region < 2; region++)
    for (let index = 0; index < 3; index++) {
      const s = existing('A', region)
      s.event = events.length + index
      const id = regional[region][index].choices[1].issue!
      const basicTech = G.research(s)[0].hours!
      const wage = G.payroll(s),
        rent = G.hardware(s)
      G.decide(s, 1)
      assert.equal(G.severity(s, id), 2)
      for (let i = 0; i < 3; i++) tick(s)
      assert.equal(G.severity(s, id), 2)
      if (id === 'tools') assert.equal(s.capacity, W.time(s.life.hp) - 1)
      if (id === 'wage') assert.ok(G.payroll(s) > wage)
      if (id === 'cloud') assert.ok(G.hardware(s) > rent)
      if (id === 'ascend' || id === 'power') assert.ok(G.research(s)[0].hours! > basicTech)
      if (id === 'teacher') assert.equal(G.research(s).find((a) => a.id === 'rd-distill')?.reason, '蒸馏受限')
      assert.equal(G.act(s, 'fix-' + id + '1'), undefined)
      doIt(s, 'fix-' + id + '0')
      assert.equal(G.severity(s, id), 2)
      assert.equal(G.act(s, 'fix-' + id + '1'), undefined)
      tick(s)
      assert.equal(G.severity(s, id), 1)
      const department = responses[id].steps[1][3]
      if (s.levels[department] === 1) doIt(s, 'dept' + department)
      if (id === 'teacher') {
        doIt(s, 'gpu8')
        tick(s)
      }
      if (!s.ap || G.free(s) < responses[id].steps[1][2] * 4) tick(s)
      doIt(s, 'fix-' + id + '1')
      assert.equal(G.severity(s, id), 1)
      tick(s)
      assert.equal(G.severity(s, id), 1)
      tick(s)
      assert.equal(G.severity(s, id), 0)
      assert.equal(G.act(s, 'fix-' + id + '1'), undefined)
    }
})
test('融资额不计入经营盈余，破产阻止继续操作', () => {
  const s = G.init()
  assert.equal(G.act(s, 'fund'), undefined)
  s.rep = 20
  doIt(s, 'fund')
  const fact = G.forecast(s)
  tick(s)
  assert.equal(s.reports[0].profit, fact.delta)
  assert.equal(G.shares(s), 85)
  for (let i = 0; i < 45 && !s.ending; i++) tick(s)
  assert.equal(s.ending, 'broke')
  assert.equal(G.act(s, 'rd-sft'), undefined)
})
// Simulate an enterprise-heavy strategy. No state edits for resources, calendar or unlocks.
function runCampaign(region: number, origin: number) {
  const s = G.init('起点', region, origin, 202212)
  for (let i = 1; i <= 49; i++) {
    const tryAct = (key: string) => !!G.act(s, key)
    const active = () => s.orders.filter((o) => o.accepted)
    const possible = (o: G.Order) => G.qualified(s, o) && o.need.every((v, j) => G.orderSkills(s, o)[j] >= v)
    const deliver = () => {
      for (const o of active()) {
        if (o.work) tryAct('order' + o.id)
        if (!o.work) tryAct('order' + o.id)
      }
    }
    // Prove an application business can stay independent in each region.
    if (i === 1) {
      assert.ok(G.projectCommand(s, 'launch', T.planFor(s)))
      tryAct('hire5')
      tick(s, 0)
      continue
    }
    if (i === 2) {
      assert.ok(G.projectCommand(s, 'publish', undefined, '萤火'))
      doIt(s, 'showcase')
      tryAct('order0')
      deliver()
    }
    if (i >= 3) {
      if (s.done && !s.secondIntro) tryAct('referral')
      for (let j = 0; j < 2; j++) {
        assist(s, 0, 1)
        assist(s, 1, 1)
      }
      // Keep enough staff available for delivery before taking new leads.
      deliver()
      for (let j = 0; j < 3; j++) if (!tryAct('prospect')) break
    }
    if (region === 1 && origin === 1 && i === 3) tryAct('order1')
    if (i <= 3) tryAct('hire5')
    if (i > 1 && i <= 5 && s.rep >= 14) tryAct('hire9')
    if (s.gpu > 4 && s.model === 14 && !s.online && !s.pending) tryAct('gpu4')
    deliver()
    for (const id of G.activeIssues(s)) {
      if (s.online && G.free(s) < 2200) tryAct('api0-' + s.plan)
      const dept = responses[id].steps[1][3]
      tryAct('fix-' + id + '0')
      if (s.levels[dept] < 2) tryAct('dept' + dept)
      if (id === 'teacher' && s.gpu < 8 && !s.pending) tryAct('gpu8')
      tryAct('fix-' + id + '1')
    }
    if (s.life.damage) {
      if (s.online && G.free(s) < 1000) tryAct('api0-' + s.plan)
      assist(s, 2, 1)
      tryAct('rd-checkpoint')
      tryAct('rd-guard')
    }
    if (s.life.scandal) {
      for (const id of ['data', 'filter', 'eval', 'audit']) tryAct('rd-' + id)
    }
    if (i === 2) tryAct('rd-eval')
    if (s.stats[0] < 42) tryAct('rd-sft')
    if (i === 3) tryAct('rd-domain')
    if (i === 4) tryAct('hire8')
    if (region === 1 && origin !== 1 && i <= 6) {
      tryAct('hire7')
      tryAct('hire4')
      tryAct('coach-1-1')
    }
    if (i === 5 || i === 6) tryAct('dept0')
    if (s.model < 14 && s.stats[0] >= 55 && G.knowledge(s) >= 20) {
      if (s.gpu < 8 && !s.pending) tryAct('gpu8')
      tryAct('rd-14b')
    }
    const offers = s.orders.filter((o) => !o.accepted && possible(o)).sort((a, b) => b.price - a.price)
    if (active().length === 0 && offers[0]) tryAct('order' + offers[0].id)
    deliver()
    const research = () => {
      if (s.stats[0] < 63 && tryAct('rd-math')) return true
      if (s.stats[2] < 95 && tryAct('rd-eval')) return true
      if (s.stats[1] < 90 && tryAct('rd-quant')) return true
      if (s.stats[0] < 93) {
        for (const name of ['sft', 'distill', 'dpo', 'trace', 'data', 'base', 'math', 'domain', 'grpo']) {
          if (tryAct('rd-' + name)) return true
        }
      }
      return false
    }
    let j = 0
    while (j++ < (region === 1 ? 2 : 6) && research()) {}
    for (const o of offers) if (s.orders.includes(o) && !o.accepted && possible(o)) tryAct('order' + o.id)
    deliver()
    if (i > 10 && s.model === 14 && s.stats[0] > 80 && !s.online && s.gpu >= 4) tryAct('api2-2')
    if (s.online && G.service(s).overload && s.online < s.gpu) tryAct('api' + s.gpu + '-2')
    if (s.online && i % 4 === 0) tryAct('campaign')
    assert.ok(G.free(s) >= 0 && s.ap >= 0)
    assert.ok(s.stats.every((v, i) => v >= 0 && v <= G.limit(s, i)))
    tick(s, i === 1 ? 0 : 1)
    if (process.env.DEBUG_GAME && region === 1 && origin === 1)
      console.log(i, s.cash, s.ap, s.rep, s.done, s.reports.at(-1)?.entries)
    if (s.ending) break
  }
  return s
}
for (const [r, region] of regions.entries())
  for (const [i, o] of origins.entries()) {
    test(region.city + ' · ' + o.title + ' 可跨过原考核月份并主动收官', () => {
      const s = runCampaign(r, i)
      const report = {
        end: s.ending,
        months: s.reports.length,
        orders: s.done,
        rep: s.rep,
        cash: s.cash,
        issues: s.issues,
        quarter: G.lastQuarter(s),
        stats: s.stats,
      }
      assert.equal(s.ending, '', JSON.stringify(report))
      assert.equal(s.turn, 50)
      const sale = structuredClone(s)
      assert.ok(
        G.finish(sale, 'sale'),
        JSON.stringify({
          ...report,
          why: G.finishReason(sale, 'sale'),
          model: s.model,
          online: s.online,
          tech: s.tech,
        }),
      )
      assert.equal(sale.ending, 'sale')
      const succession = structuredClone(s)
      doIt(succession, 'coach-1-0')
      assert.ok(G.finish(succession, 'handover'))
      assert.equal(succession.ending, 'handover')
      assert.ok(G.finish(s, 'win'), JSON.stringify(report))
      assert.equal(s.ending, 'win', JSON.stringify(report))
      assert.equal(s.round, 0)
      assert.equal(G.shares(s), 100)
      assert.equal(G.issues(s).length, 3)
      assert.equal(s.reports.length, 49)
      if (process.env.STATS) console.log(report)
    })
  }

test('同月不同研发取向能决定是否提前解锁 DPO', () => {
  const first = existing('先行者', 1, 1),
    late = existing('对照组', 1, 1)
  doIt(first, 'rd-sft')
  doIt(first, 'rd-eval')
  doIt(late, 'rd-sft')
  tick(first)
  tick(late)
  doIt(first, 'rd-quant')
  doIt(first, 'rd-sft')
  doIt(first, 'rd-distill')
  tick(first)
  tick(late)
  assert.equal(first.turn, late.turn)
  assert.equal(G.known(first, 'dpo'), false)
  doIt(first, 'rd-dpo')
  assert.equal(G.act(late, 'rd-dpo'), undefined)
})
test('低声望租卡不累积断供风险，达到门槛后租用规模改变触发时点', () => {
  const hi = G.init('集群', 0, 2),
    lo = G.init('轻量', 0, 2)
  doIt(lo, 'gpu2')
  for (let i = 0; i < 3; i++) {
    tick(lo)
    tick(hi)
  }
  assert.equal(hi.risk[2], 0)
  assert.equal(lo.risk[2], 0)
  hi.rep = lo.rep = 60
  hi.risk[2] = lo.risk[2] = 92
  assert.ok(G.riskIncrease(hi)[2] > G.riskIncrease(lo)[2])
  tick(hi)
  tick(lo)
  assert.ok(G.activeIssues(hi).includes('ascend'))
  assert.equal(G.activeIssues(lo).length, 0)
})
test('项目运维从交付当月起只结算六个月', () => {
  const s = firstModel(G.init())
  doIt(s, 'showcase')
  doIt(s, 'order0')
  doIt(s, 'order0')
  const cost = G.upkeep(s)
  assert.ok(cost > 0)
  for (let i = 0; i < 6; i++) {
    assert.equal(cost, G.upkeep(s))
    tick(s)
  }
  assert.equal(0, G.upkeep(s))
})
test('一个月内不能重复结算或重选事件', () => {
  const s = G.init()
  G.settle(s)
  const snapshot = JSON.stringify(s)
  G.settle(s)
  assert.equal(JSON.stringify(s), snapshot)
  assert.equal(G.act(s, 'rd-sft'), undefined)
  s.review = false
  G.decide(s, 0)
  assert.equal(G.decide(s, 0), undefined)
})

test('跨年保留 A100，开放新卡只更新对比基准，整卡和卡时独立显示', () => {
  const s = G.init('跨年', 0)
  s.gpu = 4
  s.turn = turnOf('2023-01')
  assert.equal(T.flagship(s), 'A100')
  assert.equal(T.available(s).includes('H100'), false)
  s.online = 1
  s.used = 192
  assert.equal(T.idle(s), 2)
  assert.equal(T.apiSlots(s), 3)
  assert.equal(T.free(s), 1968)
  s.turn = turnOf('2023-06')
  assert.ok(T.available(s).includes('H100'))
  assert.equal(T.flagship(s), 'H100')
  assert.equal(T.chipName(s), 'A100')
  assert.equal(T.idle(s), 2)
  assert.equal(T.free(s), 1968)
})
test('国内可签英伟达新卡。低声望、已切到昇腾的公司都不会意外断供', () => {
  const s = G.init('新租约', 0, 3, 33)
  assert.equal(T.chipName(s), 'A100')
  assert.equal(G.act(s, 'switch-H200'), undefined)
  s.turn = turnOf('2024-02')
  assert.ok(T.available(s).includes('H200'))
  doIt(s, 'switch-H200')
  tick(s)
  assert.equal(T.chipName(s), 'A100')
  tick(s)
  assert.equal(T.chipName(s), 'H200')
  s.rep = G.supplyReputation - 1
  s.risk[2] = 100
  assert.notEqual(G.eventAt(s), events.length + 2)
  assert.equal(G.riskIncrease(s)[2], 0)
  s.risk[2] = 0
  doIt(s, 'switch-昇腾 910B')
  tick(s)
  tick(s)
  assert.equal(T.chipName(s), '昇腾 910B')
  s.rep = 99
  s.risk[2] = 100
  assert.equal(G.riskIncrease(s)[2], 0)
  assert.notEqual(G.eventAt(s), events.length + 2)
  assert.ok(T.available(s).includes('H100'))
  const us = G.init('对照组', 1)
  us.turn = s.turn
  assert.ok(!T.available(us).includes('昇腾 910B'))
})
test('声望、租卡量和负载影响断供。断供取消在途英伟达合同，适配只恢复性能', () => {
  const s = G.init('曝光', 0, 3, 3)
  s.turn = turnOf('2024-03')
  s.rep = G.supplyReputation
  const base = G.riskIncrease(s)[2]
  assert.ok(base > 0)
  s.rep = 75
  assert.ok(G.riskIncrease(s)[2] > base)
  const idle = G.riskIncrease(s)[2]
  s.used = s.gpu * T.HOURS
  assert.ok(G.riskIncrease(s)[2] > idle)
  s.risk[2] = 99
  doIt(s, 'switch-H200')
  tick(s)
  assert.ok(G.activeIssues(s).includes('ascend'))
  assert.equal(s.pending, undefined)
  assert.equal(T.chipName(s), '昇腾 910B')
  assert.equal(G.act(s, 'switch-H100'), undefined)
  s.issues.ascend = 2
  assert.equal(G.riskIncrease(s)[2], 0)
  assert.equal(G.act(s, 'switch-H200'), undefined)
  assert.equal(G.severity(s, 'ascend'), 0)
})
