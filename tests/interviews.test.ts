import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import * as W from '../src/world.ts'
import * as L from '../src/life-view.ts'
import { season } from '../design/keepsake/season.ts'
import { assist } from '../src/departments.ts'

test('简历、熟人和 HR 推荐不露角标，直接入职和离职后能看到', () => {
  const s = G.init('简历', 0, 0, 42)
  assert.ok(G.act(s, 'hr'))
  assert.equal(W.applicants(s).length, 6)
  assert.doesNotMatch(L.candidateGrid(s), /data-jewel|interview-gem/)
  for (const p of s.life.roster.filter((p) => p.firm)) {
    assert.equal(W.visibleRank(s, p), undefined)
    assert.doesNotMatch(L.biography(s, p) + L.profileLink(s, W.sid(p.id)), /data-jewel|蓝钻|紫晶|金星/)
  }
  const p = s.life.roster[4]
  W.join(s, p.id)
  assert.match(L.biography(s, p), /data-jewel="sunstone"/)
  p.firm = 2
  assert.equal(W.visibleRank(s, p), p.rank)
})

test('同一份履历由不同面试官判断，经验、交接和读档保留面试进度', () => {
  const s = G.init('面试', 0, 1, 42)
  const p = s.life.roster[4]
  const ap = s.ap
  assert.ok(W.interviewer(s, p).skill > W.interviewer(s, { ...p, field: 1 }).skill)
  assert.ok(G.act(s, 'ask-4-2'))
  assert.deepEqual(W.assessment(s, p).possible, ['SR', 'SSR'])
  const hr = G.hydrate(structuredClone(s))
  const q = hr.life.roster[4]
  assert.ok(G.act(hr, 'hr'))
  assert.equal(W.interviewer(hr, q).name, 'HR')
  assert.equal(W.assessment(hr, q).skill, W.assessment(s, p).skill)
  assert.ok(G.act(hr, 'ask-4-0'))
  assert.ok(G.act(s, 'ask-4-0'))
  assert.equal(W.visibleRank(hr, q), 'SSR')
  assert.equal(W.visibleRank(s, p), undefined)
  assert.equal(G.act(hr, 'ask-4-0'), undefined)
  assert.equal(hr.life.hrInterviews, undefined)
  assert.ok(G.act(hr, 'ask-4-1'))
  assert.ok(G.act(s, 'ask-4-1'))
  assert.equal(hr.life.hrInterviews, 1)
  assert.equal(W.interviewer(hr, q).skill, 81)
  assert.equal(s.life.founderInterviews, 1)
  assert.equal(s.ap, ap)
  assert.equal(hr.ap, ap)
  const loaded = G.hydrate(JSON.parse(JSON.stringify(hr)))
  assert.deepEqual(W.assessment(loaded, loaded.life.roster[4]), W.assessment(hr, q))
})

test('市场面试后进通讯录，不擅长识人时问满三题也可能仍有两种可能', () => {
  const s = G.init('面试', 0, 1, 202212)
  s.life.roster[0].skills.fill(30)
  const p = s.life.roster[5]
  assert.ok(G.act(s, 'screen-5-0'))
  assert.ok(W.united(s, 5))
  assert.ok(G.act(s, 'ask-5-1'))
  assert.ok(G.act(s, 'ask-5-2'))
  assert.deepEqual(W.assessment(s, p).possible, ['R', 'SR'])
  assert.equal(W.visibleRank(s, p), undefined)
  assert.ok(G.act(s, 'hr'))
  assert.equal(W.visibleRank(s, p), undefined)
  W.join(s, 5)
  assert.equal(W.visibleRank(s, p), 'R')
})

test('同一候选人的图案范围只会收窄，第一问不会直接确认，真实图案始终在范围内', () => {
  const s = G.init('候选人', 0, 0, 16)
  for (const p of s.life.roster.filter((p) => p.firm)) {
    for (const insight of [42, 65, 80, 95]) {
      let prior: W.Rank[] = []
      for (const questions of [0, 4, 6, 7]) {
        const { possible, confirmed } = W.assessment(s, { ...p, questions, insight })
        if (questions === 0) assert.deepEqual(possible, [])
        if (questions === 4) assert.equal(confirmed, undefined)
        if (possible.length) assert.ok(possible.includes(p.rank!))
        if (prior.length) assert.ok(possible.length && possible.every((it) => prior.includes(it)))
        prior = possible
      }
    }
  }
})

test('三次交流共用额度，跨入口、读档不能补问或更换已谈的入职条件', () => {
  const s = season()
  const p = s.life.roster[11]
  const initial = s.ap
  assert.ok(G.act(s, 'screen-11-3'))
  const before = W.offerChance(s, p)
  const wrong = structuredClone(s)
  assert.ok(G.act(wrong, 'ask-11-5'))
  assert.ok(W.offerChance(wrong, wrong.life.roster[11]) < before)
  assert.ok(G.act(s, 'ask-11-6'))
  assert.ok(W.offerChance(s, p) > before)
  assert.equal(G.act(s, 'ask-11-4'), undefined)
  assert.equal(G.act(s, 'screen-11-1'), undefined)
  assert.ok(G.act(s, 'ask-11-2'))
  const loaded = G.hydrate(structuredClone(s))
  assert.deepEqual(W.dialogue(loaded.life.roster[11]), [3, 6, 2])
  assert.equal(G.act(loaded, 'ask-11-0'), undefined)
  assert.equal(G.act(loaded, 'ask-11-1'), undefined)
  assert.equal(loaded.ap, initial)
  assert.equal(loaded.life.founderInterviews, 1)
})
test('选择深入了解能力，或用一次交流去争取录用', () => {
  const a = season(),
    b = structuredClone(a)
  for (const i of [0, 1, 2]) assert.ok(G.act(a, 'ask-4-' + i))
  for (const i of [3, 5, 0]) assert.ok(G.act(b, 'ask-4-' + i))
  assert.equal(W.visibleRank(a, a.life.roster[4]), 'SSR')
  assert.equal(W.visibleRank(b, b.life.roster[4]), undefined)
  assert.ok(W.offerChance(b, b.life.roster[4]) > W.offerChance(a, a.life.roster[4]))
})
test('专项经费首次入职收取一份月薪，人才市场与通讯录报价一致，拒绝不扣费', () => {
  const s = season(),
    p = s.life.roster[5]
  const base = G.initiative(s, 'sign-5-0')!.cost!
  const salary = G.salary(s, 4),
    start = s.cash,
    skill = p.skills[0]
  assert.ok(G.act(s, 'ask-5-4'))
  assert.equal(s.cash, start)
  assert.equal(G.initiative(s, 'sign-5-0')!.cost, base + salary)
  assert.equal(G.hire(s)[0].cost, base + salary)
  assert.ok(G.act(s, 'hire4'))
  assert.equal(start - s.cash, base + salary)
  assert.equal(p.skills[0], skill + 2)
  assert.equal(W.agreedTerm(p), undefined)
  const other = season()
  assert.ok(G.act(other, 'screen-10-4'))
  const cash = other.cash
  assert.match(G.act(other, 'sign-10-0')!.message, /婉拒/)
  assert.equal(other.cash, cash)
})
test('带队及带教承诺按实际安排结算一次，入职不会自动任命或占日程', () => {
  for (const [id, promise] of [
    [4, 5],
    [11, 6],
  ]) {
    const s = season(),
      ap = s.ap
    assert.ok(G.act(s, (id === 4 ? 'ask-' : 'screen-') + id + '-' + promise))
    assert.ok(G.act(s, 'sign-' + id + '-0'))
    const p = s.life.roster[id]
    assert.equal(s.ap, ap)
    assert.equal(W.onboardingStatus(s, p)?.kept, false)
    const missed = G.hydrate(structuredClone(s))
    const original = p.trust
    G.settle(missed)
    assert.equal(missed.life.roster[id].trust, original - 20)
    assert.match(missed.reports.at(-1)!.world!.messages.join(''), /未兑现入职承诺/)
    assert.equal(missed.life.roster[id].onboarding, undefined)
    if (promise === 5) assert.ok(G.act(s, 'coach-4-0'))
    else assert.ok(assist(s, W.deptFor[p.field], 1))
    assert.equal(W.onboardingStatus(s, p)?.kept, true)
    G.settle(s)
    assert.equal(p.trust, original + 10 + (promise === 5 ? 3 : 0))
    assert.equal(p.onboarding, undefined)
    assert.match(s.reports.at(-1)!.world!.messages.join(''), /兑现入职承诺/)
  }
})
