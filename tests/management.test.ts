import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import * as W from '../src/world.ts'
import * as L from '../src/life-view.ts'
import * as D from '../src/departments.ts'
import { season } from '../design/keepsake/season.ts'
import { nextMonth } from './company.ts'

test('启动资金只支付一次，跨月进度、在研加速、暂停与恢复可存档', () => {
  let s = season()
  const budget = G.studyLimits(s, 'warmup')
  const before = structuredClone(s)
  const f = { staff: 1, hours: Math.floor(budget.ref.hours / 2) }
  for (const plan of [
    { ...f, staff: 0 },
    { ...f, hours: -1 },
    { ...f, staff: 3.5 },
    { ...f, hours: budget.hours + 1 },
  ]) {
    assert.equal(G.act(s, 'rd-warmup', plan), undefined)
    assert.deepEqual(s, before)
  }
  assert.ok(G.act(s, 'rd-warmup', f))
  const project = () => G.studyFor(s, 'warmup')!
  const rate = () => G.projection(s, project()).rate
  const speed = rate()
  assert.equal(s.cash, before.cash - project().cost)
  assert.equal(G.free(s), G.free(before) - f.hours)
  assert.equal(G.staffing(s, budget.ref.d).left, G.staffing(before, budget.ref.d).left - 1)
  assert.equal(G.act(s, 'rd-warmup'), undefined)
  assert.equal(G.adjustStudy(s, 'warmup', { ...f, hours: 99999999 }), false)
  assert.equal(rate(), speed)
  s.trials = ['warmup']
  assert.ok(rate() > speed)
  s.labScores = { warmup: 57 }
  assert.ok(rate() > speed * 1.5)
  const first = rate()
  nextMonth(s)
  s = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.equal(s.tech.warmup, undefined)
  assert.equal(project().progress, first)
  assert.equal(s.reports.at(-1)!.ongoing![0].delta, first)
  assert.equal(s.used, f.hours)
  assert.equal(G.withdrawStudy(s, 'warmup'), undefined)
  assert.ok(G.adjustStudy(s, 'warmup', null))
  assert.equal(s.used, 0)
  assert.equal(s.life.labUsed[budget.ref.d], 0)
  nextMonth(s)
  assert.equal(project().progress, first)
  assert.ok(G.adjustStudy(s, 'warmup', { staff: 2, hours: budget.ref.hours * 2 }))
  assert.equal(G.projection(s, project()).months, 1)
  nextMonth(s)
  assert.equal(project(), undefined)
  assert.equal(s.tech.warmup, 1)
  assert.equal(s.used, 0)
  assert.equal(
    s.reports
      .slice(-2)
      .flatMap((r) => r.entries)
      .filter((e) => e.label.includes('学习率')).length,
    0,
  )
})

test('研究人员和算力都能缩短工期，临时支援不增加人数，零卡时项目只占人力', () => {
  const s = G.init('小岛', 0, 0, 3)
  const f = G.studyLimits(s, 'data').defaultPlan
  const speed = (staff: number, hours: number) => G.studyEstimate(s, 'data', { staff, hours }).rate
  assert.ok(speed(1, 120) < speed(1, 240))
  assert.ok(speed(1, 120) < speed(2, 120))
  assert.equal(G.studyLimits(s, 'rights').ref.hours, 0)
  assert.equal(G.studyEstimate(s, 'rights', { staff: 1, hours: 0 }).months, 1)
  assert.equal(G.studyLimits(s, 'rsi').ref.months, 8)
  assert.equal(G.studyLimits(s, 'agent').ref.months, 3)
  s.life.buff[0] = 2
  assert.equal(G.studyLimits(s, 'data').staff, 2)
  assert.ok(D.assist(s, 1, 1))
  assert.equal(G.act(s, 'rd-data', { ...f, staff: 3, hours: 100 }), undefined)
  assert.ok(G.act(s, 'rd-data', { ...f, staff: 2, hours: 10 }))
  assert.ok(D.assist(s, 1, -1))
  assert.equal(G.act(s, 'rd-rights'), undefined)
  nextMonth(s)
  assert.equal(G.studyFor(s, 'data')!.staff, 2)
  assert.equal(G.studyFor(s, 'data')!.plan.staff, 2)
  assert.equal(s.used, 10)
  assert.equal(s.life.labUsed[1], 2)
  assert.ok(G.adjustStudy(s, 'data', null))
  assert.ok(G.act(s, 'rd-rights'))
  assert.equal(s.used, 0)
})

test('通讯录只收认识的人，不能沿图穿透，新朋友跨月积累交情才能再引荐', () => {
  const s = G.init('小岛', 0, 1, 3),
    w = s.life
  L.resetCircle()
  const remote = w.roster[5].links.find((e) => !W.pathTo(s, e.id).length)!.id
  const person = w.roster[remote]
  assert.ok(!L.circle(s).includes(person.name))
  L.explore('person-' + remote)
  assert.ok(!L.circle(s).includes(person.name))
  assert.ok(G.act(s, 'intro-5-4'))
  L.explore('person-5')
  assert.ok(!L.circle(s).includes(person.name))
  assert.ok(!W.pathTo(s, remote, 5).length)
  const old = w.roster[5].bond
  w.roster[5].bond = 100
  assert.ok(!W.pathTo(s, remote, 5).length)
  w.roster[5].bond = old
  for (let i = 0; i < 3; i++) {
    assert.equal(W.canRefer(s, w.roster[5]), false)
    assert.ok(W.schedule(s, 0, 1, 5))
    nextMonth(s)
  }
  assert.ok(L.circle(s).includes(person.name))
  assert.doesNotMatch(L.industry(s), /叙了旧/)
  assert.equal(G.act(s, 'sign-' + remote + '-0'), undefined)
  assert.ok(G.act(s, 'intro-' + remote + '-5'))
  assert.ok(W.united(s, remote))
  assert.equal(person.via, 5)
  assert.ok(!W.canRefer(s, person))
  L.resetCircle()
})

test('婉拒不扣费，同月换入口不能重掷。HR 可以独立发简历', () => {
  const s = G.init('小岛', 0, 1, 3),
    p = s.life.roster[7]
  const odds = W.offerChance(s, p)
  const better = structuredClone(s)
  better.rep += 30
  assert.ok(W.offerChance(better, better.life.roster[7]) > odds)
  assert.ok(W.offerChance(s, p, true) > odds)
  const before = structuredClone(s)
  const response = G.act(s, 'sign-7-0')!
  assert.match(response.message, /婉拒/)
  assert.equal(s.cash, before.cash)
  assert.deepEqual(s.ledger, before.ledger)
  assert.equal(s.team.length, 4)
  assert.deepEqual(G.act(G.hydrate(before), 'sign-7-0'), response)
  assert.equal(G.act(s, 'hire8'), undefined)
  assert.equal(G.act(s, 'sign-4-2'), undefined)
  assert.equal(G.act(s, 'sign-7-2'), undefined)
  assert.ok(G.act(s, 'hr'))
  const applicant = W.applicants(s)[0]
  assert.ok(!W.united(s, applicant.id))
  assert.ok(G.act(s, 'ask-' + applicant.id + '-0'))
  assert.ok(W.united(s, applicant.id))
  assert.ok(G.act(s, 'sign-' + applicant.id + '-0'))
  assert.equal(W.canRefer(s, applicant), false)
  nextMonth(s)
  assert.equal(G.act(s, 'sign-7-0'), undefined)
  nextMonth(s)
  assert.ok(G.act(s, 'sign-7-0'))
})

test('旧档停用行业竞赛，返还原带队日程，保留已经支付的项目和人脉', () => {
  const s = G.init('小岛', 0, 1, 3)
  assert.ok(G.act(s, 'rd-data'))
  const raw = JSON.parse(JSON.stringify(s))
  delete raw.life.meetups
  raw.life.first = [[]]
  raw.life.equityBid = 6
  raw.life.monthPoints = [1, 2, 3]
  raw.life.plan[0] = 2
  raw.ap -= 2
  for (const p of raw.life.roster) {
    delete p.bond
    delete p.met
  }
  for (const field of ['department', 'staff', 'elapsed', 'progress', 'plan']) delete raw.studies[0][field]
  const loaded = G.hydrate(raw)
  assert.equal(loaded.ap, s.ap)
  assert.equal(loaded.life.plan[0], 0)
  assert.ok(!('first' in loaded.life))
  assert.equal(loaded.life.roster[4].bond, 70)
  assert.equal(loaded.life.roster[100].bond, 0)
  assert.deepEqual(loaded.studies, JSON.parse(JSON.stringify(s.studies)))
  assert.doesNotMatch(L.calendar(loaded) + L.industry(loaded), /主攻|竞标|里程碑|行业成果/)
  nextMonth(loaded)
  assert.equal(loaded.tech.data, 1)
})

test('人才稀有度稳定，旧存档只补一次属性，头像仅显示图案', () => {
  const s = G.init('招聘', 0, 0, 42)
  const grades = (game: G.Game) => game.life.roster.map((p) => p.rank)
  assert.deepEqual(grades(s), grades(G.init('招聘', 0, 0, 42)))
  assert.notDeepEqual(grades(s), grades(G.init('招聘', 0, 0, 43)))
  assert.equal(s.life.roster[0].rank, undefined)
  assert.ok(s.life.roster.slice(1).every((p) => p.rank && Object.hasOwn(W.rankBonus, p.rank)))
  for (const id of [1, 2, 4]) {
    const p = s.life.roster[id]
    delete p.rank
    p.skills = [50, 50, 50, 50, 50]
  }
  const migrated = G.hydrate(JSON.parse(JSON.stringify(s)))
  for (const [id, rank, expected, jewel] of [
    [1, 'SR', 55, 'amethyst'],
    [2, 'R', 50, 'sapphire'],
    [4, 'SSR', 61, 'sunstone'],
  ] as const) {
    const p = migrated.life.roster[id]
    assert.equal(p.rank, rank)
    assert.deepEqual(p.skills, [expected, expected, expected, 50, 50])
    const card = L.biography(migrated, p)
    assert.equal(card.includes('data-jewel="' + jewel + '"'), !p.firm)
    assert.doesNotMatch(card, />S{0,2}R</)
  }
  assert.deepEqual(G.hydrate(JSON.parse(JSON.stringify(migrated))).life.roster, migrated.life.roster)
})
test('相同人力和卡时，负责人专业、管理和契合度分别影响预估与月结', () => {
  function run(pro: number, manager: number, trust: number) {
    const s = season(),
      p = s.life.roster[1]
    p.skills[0] = pro
    p.skills[1] = manager
    p.trust = trust
    assert.ok(G.act(s, 'coach-1-1'))
    const f = { staff: 1, hours: 140 }
    assert.ok(G.act(s, 'rd-warmup', f))
    const forecast = G.studyEstimate(s, 'warmup', f)
    assert.equal(forecast.efficiency, D.leader(s, 1).efficiency)
    assert.equal(D.leader(s, 0).efficiency, 100)
    nextMonth(s)
    assert.equal(G.studyFor(s, 'warmup')!.progress, forecast.next)
    return forecast.next
  }
  const high = run(90, 80, 85)
  assert.ok(high > run(60, 80, 85))
  assert.ok(high > run(90, 50, 85))
  assert.ok(high > run(90, 80, 40))
})
test('部门管理与本月亲自带队共享支援日程，预估与实际月结一致', () => {
  const outcomes = (
    [
      [0, false],
      [1, false],
      [1, true],
    ] as const
  ).map(([mode, handsOn]: readonly [number, boolean]) => {
    const s = season()
    W.join(s, 4)
    W.join(s, 5)
    const f = { staff: 1, hours: 525 }
    assert.ok(G.act(s, 'rd-warmup', f))
    const person = s.life.roster[1]
    const before = structuredClone(s)
    const estimate = G.studyEstimate(s, 'warmup', f, W.leadership(s, person, mode, handsOn).efficiency)
    assert.deepEqual(s, before)
    assert.ok(G.act(s, 'coach-1-' + mode))
    assert.equal(s.ap, before.ap)
    if (handsOn) assert.ok(D.assist(s, 1, 1))
    assert.equal(s.ap, before.ap - Number(handsOn))
    assert.deepEqual(G.projection(s, G.studyFor(s, 'warmup')!), estimate)
    nextMonth(s)
    assert.equal(G.studyFor(s, 'warmup')?.progress ?? 100, estimate.next)
    assert.equal(Boolean(s.tech.warmup), handsOn)
    assert.equal(W.supported(s, 1), false)
    assert.equal(s.life.mode[0], mode)
    assert.equal(D.leader(s, 1).efficiency, W.leadership(s, person, mode).efficiency)
    return [s.capacity, person.skills[1], person.trust]
  })
  assert.deepEqual(outcomes, [
    [11, 80, 75],
    [10, 82, 81],
    [10, 82, 81],
  ])
})
test('负责人调整不增减人数，分配满后改任不能再多开项目', () => {
  const s = season()
  assert.ok(G.act(s, 'coach-1-1'))
  const max = D.staffing(s, 1).max
  assert.equal(max, G.members(s, 1).length * 2)
  assert.ok(G.act(s, 'rd-warmup', { staff: max, hours: 100 }))
  assert.ok(G.act(s, 'reclaim-1'))
  assert.ok(G.act(s, 'coach-1-0'))
  assert.equal(D.staffing(s, 1).left, 0)
  assert.equal(G.studyLimits(s, 'distill').staff, 0)
})
test('首格支援当月带队，继续支援边际收益降低，支持撤销、读档和无负责人开局', () => {
  let s = season()
  const ap = s.ap,
    max = D.staffing(s, 1).max
  assert.equal(G.act(s, 'coach-1-2'), undefined)
  for (let i = 1; i <= 3; i++) {
    assert.ok(D.assist(s, 1, 1))
    assert.equal(s.ap, ap - i)
    assert.equal(D.staffing(s, 1).max, max)
    assert.equal(D.leader(s, 1).efficiency, [100, 119, 124, 129][i])
    assert.equal(D.leader(s, 0).efficiency, 100)
  }
  assert.equal(D.assist(s, 1, 1), false)
  s = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.equal(W.timeUsed(s), 3)
  assert.equal(D.leader(s, 1).efficiency, 129)
  assert.ok(G.act(s, 'coach-1-0'))
  assert.equal(s.ap, ap - 3)
  assert.equal(W.teamActions(s), 1)
  for (let i = 2; i >= 0; i--) {
    assert.ok(D.assist(s, 1, -1))
    assert.equal(s.ap, ap - i)
    assert.equal(D.leader(s, 1).efficiency, [127, 146, 151][i])
  }
  s.ap = 0
  assert.equal(D.assist(s, 1, 1), false)
  assert.equal(W.supported(s, 1), false)
})
test('旧版亲自带队保留负责人，回到共同决策，不私自安排日程', () => {
  const s = season()
  s.life.leaders[0] = 1
  s.life.mode[0] = 2
  const restored = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.equal(restored.life.mode[0], 1)
  assert.equal(restored.ap, s.ap)
  assert.equal(W.teamActions(restored), 0)
  assert.equal(D.leader(restored, 1).person?.id, 1)
  assert.equal(W.supported(restored, 1), false)
})
test('实战型负责人契合度随支援变化，部门人数保持不变', () => {
  const s = season()
  s.life.roster[1].pref = 2
  assert.ok(G.act(s, 'coach-1-0'))
  assert.ok(D.leader(s, 1).fit < 70)
  const base = D.staffing(s, 1).max
  assert.ok(D.assist(s, 1, 1))
  assert.ok(D.leader(s, 1).fit >= 70)
  assert.equal(D.staffing(s, 1).max, base)
  assert.ok(D.assist(s, 1, -1))
  assert.ok(D.leader(s, 1).fit < 70)
})
test('开局支援加成按创始人出身和部门区分，能力提升后重新计算', () => {
  const bonuses = [0, 1, 2, 3].map((origin) => {
    const s = G.init('同一间办公室', 0, origin, 202212)
    return [0, 1, 2].map((d) => {
      const boost = W.supportBoost(s, d)
      assert.equal(D.leader(s, d, true).efficiency, 100 + boost)
      assert.equal(D.leader(s, d).efficiency, 100)
      return boost
    })
  })
  assert.deepEqual(bonuses, [
    [29, 10, 12],
    [9, 30, 15],
    [11, 16, 27],
    [16, 19, 21],
  ])
  const s = G.init('能力成长', 0, 3, 42)
  for (const [d, ability] of [
    [0, 2],
    [1, 0],
    [2, 1],
  ]) {
    const before = W.supportBoost(s, d)
    s.life.roster[0].skills[ability] = 100
    assert.ok(W.supportBoost(s, d) > before)
  }
})
test('同一模型、负责人和同等投入，高校研究员与量化创始人的支援产生不同实际进度', () => {
  const rate = [1, 3].map((origin) => {
    const s = G.init('实际月结', 0, origin, 202212)
    s.insight = 13
    s.tech.pack = 1
    assert.ok(G.act(s, 'coach-1-1'))
    assert.ok(G.act(s, 'rd-warmup', { staff: 1, hours: 140 }))
    const job = G.studyFor(s, 'warmup')!
    const prior = G.projection(s, job)
    const professional = s.life.roster[0].skills[0]
    assert.ok(D.assist(s, 1, 1))
    assert.ok(D.assist(s, 2, 1))
    const prediction = G.projection(s, job)
    assert.equal(prediction.efficiency - prior.efficiency, W.supportBoost(s, 1))
    nextMonth(s)
    assert.equal(s.life.roster[0].skills[0], professional + 1)
    assert.equal(G.studyFor(s, 'warmup')!.progress, prediction.next)
    return prediction.next
  })
  assert.ok(rate[0] > rate[1])
  const empty = season()
  const prior = empty.life.roster[0].skills[0]
  assert.ok(D.assist(empty, 1, 1))
  nextMonth(empty)
  assert.equal(empty.life.roster[0].skills[0], prior)
})
test('同等资历的负责人按面试性格响应授权、协作和亲自支援，预览与月结相符', () => {
  function evaluate(pref: number, mode: number, help = false) {
    const s = season(),
      p = s.life.roster[1]
    p.pref = pref
    const trust = p.trust,
      management = p.skills[1]
    const preview = W.leadership(s, p, mode, help)
    assert.ok(G.act(s, 'coach-1-' + mode))
    if (help) assert.ok(D.assist(s, 1, 1))
    const loaded = G.hydrate(JSON.parse(JSON.stringify(s)))
    assert.equal(D.leader(loaded, 1).efficiency, preview.efficiency)
    assert.equal(D.leader(loaded, 1).fit, preview.fit)
    nextMonth(loaded)
    const after = loaded.life.roster[1]
    assert.equal(after.trust - trust, preview.trust)
    assert.equal(after.skills[1] - management, preview.management)
    return preview
  }
  const independent = evaluate(0, 0),
    supervised = evaluate(0, 1)
  assert.ok(independent.efficiency > supervised.efficiency)
  assert.ok(independent.trust > 0 && supervised.trust < 0)
  const alone = evaluate(1, 0),
    paired = evaluate(1, 1)
  assert.ok(alone.efficiency < paired.efficiency && alone.trust < 0 && paired.trust > 0)
  for (const m of [0, 1]) {
    const solo = evaluate(2, m),
      guided = evaluate(2, m, true)
    assert.ok(guided.fit > solo.fit && guided.management > solo.management && guided.trust > solo.trust)
  }
})
