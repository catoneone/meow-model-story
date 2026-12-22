import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import { assist } from '../src/departments.ts'
import { existing } from './company.ts'
import * as W from '../src/world.ts'
import * as F from '../src/finance.ts'
import * as T from '../src/training.ts'

function act(s: G.Game, ...actions: string[]) {
  for (const key of actions) {
    const a = key.startsWith('rd-') ? G.research(s).find((x) => x.id === key) : undefined
    const reason = a ? G.blocked(s, a) : ''
    assert.ok(G.act(s, key), key + ' @ ' + s.turn + ' ' + reason)
  }
}
function tick(s: G.Game) {
  const predicted = G.forecast(s)
  const month = s.turn
  G.settle(s)
  const report = s.reports.at(-1)!
  assert.equal(report.turn, month)
  assert.equal(report.balance, predicted.end)
  assert.equal(report.start + report.entries.reduce((n, e) => n + e.amount, 0), s.cash)
  assert.equal(
    report.profit,
    report.entries.reduce((sum, e) => sum + (['sales', 'outlay'].includes(e.kind) ? e.amount : 0), 0),
  )
  s.review = false
  if (s.life.ready) W.afterHours(s, 0)
  if (s.event >= 0 && !s.ending && G.decide(s, 0) === undefined) G.decide(s, 1)
  assert.notEqual(s.ending, 'broke')
}
test('量化专款只在立项和在训时转入，暂停、闲置、工资和营销不能占用，余款不会重复充值', () => {
  const s = G.init('训练', 0, 3, 202212),
    p = { ...T.examples[0], tokens: 90 }
  assert.equal(s.backing, 90_000_000)
  const old = s.cash
  assert.equal(G.forecast(s).draw, 0)
  const fee = T.dataCost(s, p)
  assert.ok(G.projectCommand(s, 'launch', p))
  assert.equal(s.cash, old)
  assert.equal(s.backing, 90_000_000 - fee)
  assert.ok(G.projectCommand(s, 'allocate', { ...p, cards: 0 }))
  assert.equal(G.forecast(s).draw, 0)
  tick(s)
  assert.equal(s.backing, 90_000_000 - fee)
  assert.ok(G.projectCommand(s, 'allocate', p))
  assert.equal(G.forecast(s).draw, G.hardware(s, p.cards))
  const remaining = s.backing!
  const rent = G.hardware(s, p.cards)
  tick(s)
  assert.equal(s.backing, remaining - rent)
  assert.equal(G.forecast(s).draw, 0)
  assert.equal(s.project!.spend, rent)
  assert.equal(G.shares(s), 100)
  s.backing = 0
  assert.equal(G.hydrate(JSON.parse(JSON.stringify(s))).backing, 0)
})
test('老存档沿用已签轮次与原持股，剩余专款不会凭空成为现金', () => {
  const s = G.init('老股东', 0, 0, 123)
  s.round = 3
  delete s.deals
  delete s.contacts
  delete s.backing
  delete s.proof
  const oldCash = s.cash
  const restored = G.hydrate(s)
  assert.equal(G.shares(s), 54.4)
  assert.equal(s.cash, oldCash)
  assert.equal(s.backing, 0)
  assert.equal(restored.contacts?.length, 4)
  assert.ok(G.fund(s, true).reason)
})
test('预训练卡时量级、扩容试算和单次整批扣租一致', () => {
  const s = G.init('预估', 0, 0, 202212)
  const limit = T.examples[3]
  const initial = G.trainingBudget(s, limit)!
  assert.equal(initial.fleet, 512)
  assert.ok(initial.balance < 0)
  assert.equal(s.gpu, 4)
  assert.equal(s.pending, undefined)
  assert.equal(G.projectCommand(s, 'launch', limit), undefined)
  const p = T.examples[0],
    b = G.trainingBudget(s, p)!
  assert.ok(G.projectCommand(s, 'launch', p))
  tick(s)
  assert.equal(b.balance, s.reports[0].balance)
  assert.equal(b.cost, s.project!.paid + s.project!.spend)
  const ref = G.init()
  ref.levels[2] = 3
  ref.tech = { mesh: 1, flash: 1 }
  for (const bench of F.benchmarks) {
    const dense = { route: 0, tokens: 2000, size: bench.size, cards: bench.size === 7 ? 256 : 512 }
    const hours = (dense.tokens / T.throughput(ref, dense).rate) * dense.cards * T.HOURS
    assert.ok(Math.abs(hours / bench.hours - 1) < 0.1)
  }
})
test('两种会面回应改变信任和报价，签约业绩影响下一位投资人，失约产生后果', () => {
  const s = existing('客户', 0, 0, 202212)
  assert.equal(G.act(s, 'meet-0-0'), undefined)
  act(s, 'order0', 'order0')
  const safe = structuredClone(s)
  act(safe, 'meet-0-0')
  act(s, 'meet-0-1')
  assert.ok(F.terms(s, 0).amount > F.terms(safe, 0).amount)
  assert.ok(F.terms(safe, 0).dilution < F.terms(s, 0).dilution)
  assert.equal(G.act(s, 'visit-2'), undefined)
  assert.equal(G.act(s, 'meet-1-0'), undefined)
  const amount = G.funding(s),
    cash = s.cash,
    trust = F.contact(s, 0).trust
  act(s, 'fund')
  assert.equal(s.cash, cash + amount)
  assert.equal(G.act(s, 'fund'), undefined)
  assert.equal(G.act(s, 'fund-lab'), undefined)
  assert.equal(s.round, 1)
  const missed = G.hydrate(JSON.parse(JSON.stringify(s)))
  while (missed.turn <= 4) tick(missed)
  assert.equal(missed.deals?.[0].promise?.result, 'missed')
  assert.equal(F.contact(missed, 0).trust, trust - 30)
  assert.equal(F.contact(missed, 3).via, undefined)
  s.stats = [85, 85, 85]
  act(s, 'order1', 'order2')
  tick(s)
  act(s, 'order1', 'order2')
  tick(s)
  assert.equal(s.deals?.[0].promise?.result, 'kept')
  assert.equal(F.contact(s, 3).via, '徐梨')
  assert.equal(F.contact(s, 0).trust, trust + 18)
  act(s, 'meet-3-0')
  assert.ok(F.terms(s, 3).reason)
  assert.equal(F.contact(s, 0).trust, trust + 18)
})
test('老股东只在信任达标且承诺已兑现时免约谈，跟投仍核验训练记录与融资冻结', () => {
  const s = G.init('跟投', 0, 1, 202212)
  s.proof = 1
  act(s, 'rd-eval')
  tick(s)
  act(s, 'meet-1-1', 'fund-lab')
  tick(s)
  F.contact(s, 1).trust = 80
  s.proof = 2
  assert.equal(F.terms(s, 1).followOn, false)
  tick(s)
  const saved = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.equal(saved.deals?.[0].promise?.result, 'kept')
  const c = F.contact(saved, 1)
  c.trust = 79
  assert.match(G.fund(saved, true).reason!, /会面/)
  c.trust = 80
  saved.proof = 1
  assert.match(G.fund(saved, true).reason!, /预训练/)
  saved.proof = 2
  saved.life.scandal = 1
  assert.equal(G.act(saved, 'fund-lab'), undefined)
  saved.life.scandal = 0
  assert.equal(F.terms(saved, 1).followOn, true)
  act(saved, 'fund-lab')
  assert.equal(saved.round, 2)
  assert.equal(saved.deals![1].promise, undefined)
})
test('同一轮不同公司实力和关系影响报价，造假同时冻结四位投资人', () => {
  const s = G.init('云', 1, 2, 2345)
  act(s, 'rd-checkpoint')
  tick(s)
  act(s, 'meet-2-0')
  const first = F.terms(s, 2)
  assert.equal(first.reason, '')
  s.tech.zero = 1
  s.tech.mesh = 1
  assert.ok(F.terms(s, 2).amount > first.amount)
  F.contact(s, 2).trust = 85
  assert.ok(F.terms(s, 2).dilution < first.dilution)
  s.life.scandal = 3
  for (const id of [0, 1, 2, 3]) assert.equal(F.terms(s, id).reason, '需完成独立盲测')
})
test('MoE 按激活量估算计算，按总量估算显存。现用模型续训不能换架构', () => {
  const s = G.init('专家', 1, 1, 202212)
  const p = T.examples[7],
    more = { ...p, activated: 208 },
    dense = { ...p, activated: undefined }
  assert.match(T.reason(s, p), /MoE/)
  assert.ok(T.estimate(s, p).rate > T.estimate(s, more).rate)
  assert.ok(T.estimate(s, more).rate > T.estimate(s, dense).rate)
  assert.equal(T.estimate(s, p).minimum, T.estimate(s, dense).minimum)
  assert.ok(T.estimate(s, p).minimum > T.estimate(s, T.examples[5]).minimum)
  assert.equal(T.validExpert({ ...p, activated: 1 }), false)
  assert.equal(T.validExpert({ ...p, activated: 2800 }), false)
  assert.ok(T.quality(s, { ...p, tokens: 1 })[0] < 40)
  s.tech.moe = 1
  s.model = p.size
  s.activeSize = p.activated
  delete s.demo
  G.hydrate(s)
  assert.equal(G.modelName(s), 'Seed-2.8T')
  assert.equal(T.planFor(s, 1).activated, 104)
  assert.match(T.reason(s, { ...T.planFor(s, 1), activated: undefined }), /沿用/)
  assert.ok(T.minOnline(s) > 1)
  assert.equal(G.act(s, 'api1-1'), undefined)
})
for (const r of [0, 1])
  test((r ? '旧金山' : '杭州') + '从 1B 样机走到 2.8T 自研与六种 RSI 结局', () => {
    const s = G.init('研究院', r, 1, 4)
    const doIt = (...ids: string[]) => act(s, ...ids)
    function finishResearch() {
      let count = 0
      do {
        if (s.life.offer) doIt('retain-' + s.life.offer.id)
        tick(s)
        assert.ok(++count <= 30, 'study pending ' + s.studies?.map((x) => x.key))
      } while (s.studies?.length)
    }
    function train(p: T.Plan) {
      assert.equal(T.reason(s, p), '')
      assert.ok(G.projectCommand(s, 'launch', p))
      while (!s.project!.finished) {
        assert.ok(s.turn < 100)
        tick(s)
      }
      assert.ok(G.projectCommand(s, p.size >= 7 ? 'publish' : 'archive'))
    }
    function fix() {
      for (const id of G.activeIssues(s)) {
        const d = id === 'wage' ? 0 : 2
        if (s.levels[d] < 2) doIt('dept' + d)
        if (s.issues[id] === 0) {
          doIt('fix-' + id + '0')
          tick(s)
        }
        doIt('fix-' + id + '1')
        finishResearch()
      }
    }
    doIt('rd-eval', 'rd-data', 'rd-rights')
    train(T.examples[0])
    doIt('meet-1-0', 'fund-lab', 'dept2', 'rd-checkpoint', 'hire6', 'rd-corpus', 'gpu16')
    finishResearch()
    doIt('dept2', 'rd-mesh')
    finishResearch()
    train(T.examples[1])
    fix()
    while (s.turn < 6) tick(s)
    doIt('meet-1-0', 'fund-lab')
    if (s.region === 1) tick(s)
    doIt('gpu512')
    while (s.pending) tick(s)
    train(T.examples[3])
    doIt('gpu16', 'meet-1-0', 'fund-lab')
    fix()
    tick(s)
    doIt('dept1', 'rd-filter', 'rd-base', 'rd-zero')
    finishResearch()
    assert.ok(assist(s, 1, 1))
    doIt('rd-audit', 'dataset', 'rd-synth')
    finishResearch()
    doIt('dataset', 'rd-tokenizer', 'rd-flash')
    finishResearch()
    doIt('move2', 'hr', 'recruitTeam-1')
    doIt('rd-moe')
    finishResearch()
    doIt('dataset', 'meet-1-0', 'fund-lab')
    assert.equal(s.round, 4)
    assert.equal(G.act(s, 'fund-lab'), undefined)
    assert.ok(G.shares(s) < 50)
    if (s.region === 1) {
      doIt('switch-H200')
      tick(s)
    }
    doIt('gpu2048')
    while (s.pending) tick(s)
    assert.match(T.reason(s, T.examples[7]), /1T/)
    train(T.examples[5])
    doIt('gpu8192')
    while (s.pending) tick(s)
    train(T.examples[7])
    assert.equal(s.premium, 75)
    assert.equal(s.activeSize, 104)
    assert.equal(s.model, 2800)
    assert.equal(s.done, 0)
    assert.equal(s.archive[0].activated, 104)
    doIt('gpu16')
    while (s.turn <= 49) {
      fix()
      tick(s)
    }
    assert.equal(s.ending, '')
    fix()
    const campus = structuredClone(s)
    assert.ok(
      G.finish(campus, 'win'),
      [
        G.finishReason(campus, 'win'),
        campus.cash,
        G.reserveGoal(campus),
        campus.frontier,
        campus.tech.audit,
        campus.event,
        campus.turn,
      ].join(' '),
    )
    assert.equal(campus.ending, 'win')
    assert.equal(W.storyEnd(campus), 'frontier')
    assert.ok(G.lastQuarter(s) < 0)
    // Continue beyond 2026 using actual months, hires and research budgets.
    if (s.levels[0] < 2) doIt('dept0')
    assert.ok(assist(s, 0, 1))
    doIt('rd-sft', 'rd-sdk')
    finishResearch()
    doIt('rd-pilot', 'rd-feedback')
    finishResearch()
    doIt('rd-repo')
    finishResearch()
    doIt('rd-runner')
    finishResearch()
    doIt('gpu2048', 'rd-agent')
    finishResearch()
    doIt('expandHQ', 'expandHQ', 'expandHQ', 'recruitTeam-0')
    doIt('rd-loop')
    finishResearch()
    doIt('recruitTeam-2', 'rd-autolab', 'rd-swarm')
    finishResearch()
    for (let i = 0; i < 3; i++) {
      doIt('recruitTeam-1')
      tick(s)
    }
    doIt('recruitTeam-1', 'rd-rsi')
    finishResearch()
    function expectRoute(choice: Parameters<typeof G.finish>[1], end: G.Game['ending']) {
      const branch = G.hydrate(structuredClone(s))
      assert.ok(G.finish(branch, choice), G.finishReason(branch, choice))
      assert.equal(branch.ending, end)
      assert.equal(W.storyEnd(branch), end)
      assert.equal(G.finish(branch, choice), false)
      const last = branch.turn
      G.settle(branch)
      assert.equal(branch.turn, last)
    }
    expectRoute('control', 'dominion')
    expectRoute('share', 'trophies')
    assert.equal(G.finish(s, 'space'), false)
    tick(s)
    doIt('rd-guard', 'rd-rlhf')
    finishResearch()
    doIt('rd-reward')
    finishResearch()
    doIt('rd-veto', 'rd-redteam')
    finishResearch()
    expectRoute('control', 'rollback')
    tick(s)
    doIt('rd-council')
    finishResearch()
    expectRoute('share', 'commons')
    doIt('rd-interpret')
    finishResearch()
    expectRoute('control', 'weekend')
    expectRoute('space', 'voyager')
    assert.ok(s.turn > 50)
  })
