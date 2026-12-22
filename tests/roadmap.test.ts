import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import * as T from '../src/training.ts'
import { goalLesson, hasRoadmap, pathOptions, roadmap, scaleDraft } from '../src/roadmap.ts'
import { firstModel, nextMonth } from './company.ts'

function afterOrder() {
  const s = firstModel(G.init('出发', 0, 0, 19))
  for (const key of ['showcase', 'order0', 'order0']) assert.ok(G.act(s, key))
  s.cash = 1e8
  return s
}
test('首单后切换目标只改变关注方向，奖金与结局仍由原经营条件决定', () => {
  const s = afterOrder()
  assert.ok(hasRoadmap(s))
  assert.deepEqual(pathOptions(s), ['business', 'lab', 'team'])
  const start = structuredClone(s)
  const before = roadmap(s)
  assert.equal(before.stage, '上线模型 API')
  assert.deepEqual(start, s)
  s.goalPath = 'lab'
  assert.equal(roadmap(s).path, 'lab')
  assert.equal(roadmap(G.hydrate(structuredClone(s))).stage, roadmap(s).stage)
  s.goalPath = 'business'
  assert.deepEqual(roadmap(s), before)
  assert.equal(G.award(s), 0)
  assert.equal(s.cash, start.cash)
  assert.ok(G.act(s, 'api1-0'))
  assert.match(roadmap(s).stage, /5 笔/)
  assert.equal(roadmap(s).next.page, 'orders')
  s.done = 5
  s.rep = 31
  assert.match(roadmap(s).stage, /60/)
  s.rep = 60
  nextMonth(s)
  nextMonth(s)
  for (const report of s.reports) report.profit = 1000
  s.rep = 60
  assert.equal(G.finishReason(s, 'win'), '')
  assert.equal(roadmap(s).next.page, 'letters')
  assert.ok(!s.ending)
  s.endless = true
  assert.match(roadmap(s).stage, /谈判/)
})
test('科研草案按单次预训练业绩推进，技术未发现时只链接已开放的前置', () => {
  const s = afterOrder()
  s.goalPath = 'lab'
  for (const [i, size] of [7, 14, 70, 1000].entries()) {
    s.proof = i + 1
    const draft = scaleDraft(s)
    assert.equal(draft.size, size)
    const r = roadmap(s)
    assert.equal(r.index, i)
    assert.ok(!pathOptions(s).includes('autonomy'))
    for (const st of r.steps) if (st.page.startsWith('node-')) assert.ok(G.discovered(s, st.page.slice(5)))
    assert.doesNotMatch(JSON.stringify(r), /RSI|深空|合并请求/)
  }
  s.frontier = s.turn
  s.tech.audit = 1
  assert.equal(roadmap(s).next.page, 'letters')
  assert.ok(pathOptions(s).includes('autonomy'))
  s.goalPath = 'autonomy'
  assert.equal(roadmap(s).next.page, 'library')
  s.model = 1000
  s.stats[0] = 100
  s.tech.autolab = s.tech.swarm = s.tech.rsi = 1
  assert.ok(T.scores(s)[1] >= 80)
  assert.equal(roadmap(s).next.page, 'rsi')
  assert.equal(s.ending, '')
})
test('团队目标随责任人和信用、近三月利润变化，未收到邀请时不能提前走向结局', () => {
  const s = afterOrder()
  s.goalPath = 'team'
  assert.match(roadmap(s).next.title, /负责人/)
  nextMonth(s)
  nextMonth(s)
  const p = s.life.roster[1]
  s.life.leaders[p.field] = p.id
  p.trust = 70
  assert.match(roadmap(s).next.title, /信任/)
  p.trust = 75
  for (const r of s.reports) r.profit = -500
  assert.equal(roadmap(s).next.page, 'finance')
  s.reports.at(-1)!.profit = 1001
  assert.equal(roadmap(s).next.page, 'letters')
  assert.equal(G.finishReason(s, 'handover'), '')
  s.life.leaders[p.field] = -1
  assert.match(roadmap(s).next.title, /负责人/)
})
test('现金预警和到期合同会临时优先，处理完恢复原方向', () => {
  const s = afterOrder()
  s.goalPath = 'lab'
  const next = roadmap(s).next
  s.cash = 0
  assert.equal(roadmap(s).urgent?.page, 'finance')
  G.act(s, 'referral')
  const o = s.orders[0]
  o.accepted = true
  o.due = s.turn
  assert.equal(roadmap(s).urgent?.page, 'orders')
  s.cash = 1e8
  s.orders = []
  assert.deepEqual(roadmap(s).next, next)
})

test('在训时安排日程、确认结算，月底按预告推进；暂停和完成才要求操作模型', () => {
  const s = G.init('并行训练', 0, 0, 19)
  s.gpu = 2
  assert.ok(G.projectCommand(s, 'launch', { ...T.planFor(s), size: 1, tokens: 20, cards: 1, people: 1 }))
  nextMonth(s)
  assert.ok(G.projectCommand(s, 'publish', undefined, '小橘'))
  for (const key of ['test-1-mmlu', 'showcase', 'order0', 'order0']) assert.ok(G.act(s, key))
  assert.ok(G.projectCommand(s, 'launch', { ...T.planFor(s), size: 3, tokens: 40, cards: 1, people: 0.5 }))
  for (const path of ['business', 'lab'] as const) {
    s.goalPath = path
    assert.equal(roadmap(s).next.page, 'calendar')
    assert.ok(roadmap(s).steps.some((x) => x.page === 'settle'))
    s.ap--
    assert.equal(roadmap(s).next.page, 'settle')
    s.ap++
  }
  s.goalPath = 'business'
  const p = s.project!
  p.cards = 0
  assert.equal(roadmap(s).next.title, '恢复训练')
  assert.equal(T.monthProgress(s), undefined)
  p.cards = 1
  const before = T.monthProgress(s)!
  assert.equal(before.months, 2)
  nextMonth(s)
  assert.equal(T.percent(p), before.next)
  assert.equal(T.monthProgress(s)?.next, 100)
  nextMonth(s)
  assert.equal(T.percent(p), 100)
  assert.equal(roadmap(s).next.title, '命名并启用新模型')
})
test('仅给需要选方向的早期旧档补课，中间读档能继续，确认一次之后不再拦截', () => {
  const s = afterOrder()
  s.tutorial = { open: [], seen: ['launch-done'] }
  assert.ok(goalLesson(s))
  s.goalPath = 'lab'
  assert.equal(goalLesson(s), false)
  s.tutorial.seen.push('goals-0', 'goals-1')
  assert.ok(goalLesson(G.hydrate(structuredClone(s))))
  s.tutorial.seen.push('goals-2')
  assert.equal(goalLesson(G.hydrate(structuredClone(s))), false)
})

test('首单后的研发建议按方向调整，立项后跨方向跟踪，月结后沿科技树继续', () => {
  const s = afterOrder()
  s.tech.data = 1
  s.gpu = 4
  s.stats[2] = 65
  const before = structuredClone(s)
  assert.equal(roadmap(s).focus, 'sdk')
  assert.deepEqual(s, before)
  s.goalPath = 'lab'
  const lab = roadmap(s)
  assert.equal(lab.focus, 'rights')
  assert.equal(lab.next.page, 'node-rights')
  assert.match(lab.next.info, /160B/)
  assert.ok(G.act(s, 'rd-rights'))
  for (const path of ['lab', 'team', 'business'] as const) {
    s.goalPath = path
    const goals = roadmap(s)
    assert.equal(goals.focus, 'rights')
    const entries = goals.steps.filter((g) => g.page === 'node-rights')
    assert.equal(entries.length, 1)
    assert.equal(entries[0].info, '月底完成')
    assert.notEqual(goals.next.page, 'node-rights')
    assert.ok(goals.steps.some((g) => g.page === 'settle'))
  }
  assert.ok(G.adjustStudy(s, 'rights', null))
  assert.equal(roadmap(s).steps.find((g) => g.page === 'node-rights')?.info, '暂停中')
  assert.ok(G.adjustStudy(s, 'rights', { staff: 1, hours: 0 }))
  nextMonth(s)
  s.goalPath = 'lab'
  assert.ok(s.tech.rights)
  const follow = roadmap(s)
  assert.notEqual(follow.focus, 'rights')
  assert.ok(G.discovered(s, follow.focus!))
  assert.ok(G.prerequisites(follow.focus!).every((k) => s.tech[k]))
})
test('可选科技不展示未发现或无力立项的项目，研发不覆盖紧急提醒', () => {
  const s = afterOrder()
  s.goalPath = 'lab'
  s.tech.data = 1
  s.cash = 0
  assert.equal(roadmap(s).focus, undefined)
  assert.equal(roadmap(s).next.page, 'finance')
  s.cash = 1e8
  assert.ok(G.act(s, 'rd-rights'))
  s.cash = 0
  assert.equal(roadmap(s).focus, 'rights')
  assert.equal(roadmap(s).next.page, 'finance')
})
