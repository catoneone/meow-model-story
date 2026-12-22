import test from 'node:test'
import assert from 'node:assert/strict'
import { assist } from '../src/departments.ts'
import * as G from '../src/game.ts'
import * as B from '../src/assessment.ts'
import * as T from '../src/training.ts'
import * as F from '../src/finance.ts'
import * as D from '../src/departments.ts'
import * as W from '../src/world.ts'
import { ranking } from '../src/bench.ts'
import { contracts } from '../src/content.ts'
import { existing, firstModel, nextMonth } from './company.ts'
import { season, showcase } from '../design/keepsake/season.ts'
import { turnOf } from '../src/history.ts'

test('评测集按发布月份加入，编程智能体尚未就绪时不能跑工程任务', () => {
  const s = firstModel(G.init())
  assert.deepEqual(
    B.available(s).map((t) => t.key),
    ['mmlu', 'code', 'math'],
  )
  assert.equal(G.act(s, 'test-1-gpqa'), undefined)
  s.turn = turnOf('2024-08')
  assert.equal(B.available(s).length, 8)
  assert.equal(G.act(s, 'test-1-swe'), undefined)
  const before = G.free(s)
  assert.ok(G.act(s, 'test-1-all'))
  assert.equal(s.exams?.length, 7)
  assert.equal(
    before - G.free(s),
    s.exams?.reduce((a, x) => a + x.hours, 0),
  )
  assert.equal(G.act(s, 'test-1-all'), undefined)
  s.tech.agent = 1
  assert.ok(G.act(s, 'test-1-swe'))
  assert.equal(s.exams?.length, 8)
  assert.ok(B.exams.every((b) => b.url.startsWith('https://')))
})
test('评测与在训、在线服务共用卡时，单项和批量评测都不可超额扣除', () => {
  const s = existing()
  const job = { ...T.planFor(s), cards: s.gpu }
  assert.ok(G.projectCommand(s, 'launch', job))
  assert.equal(G.free(s), 0)
  assert.equal(G.act(s, 'test-1-code'), undefined)
  assert.ok(G.projectCommand(s, 'allocate', { ...job, cards: 0 }))
  const b = B.evaluate(s, 1, 'code', false)!
  s.online = s.gpu - 1
  s.used = T.HOURS - b.hours
  assert.equal(G.act(s, 'test-1-all'), undefined)
  assert.equal(G.free(s), b.hours)
  const old = [s.ap, s.cash, s.rep]
  assert.ok(G.act(s, 'test-1-code'))
  assert.equal(G.free(s), 0)
  assert.deepEqual([s.ap, s.cash, s.rep], old)
  assert.equal(G.act(s, 'test-1-code'), undefined)
  assert.equal(s.exams?.length, 1)
})
test('初次跑分仅内部可见，公开才上榜，登顶、融资和询价只奖励一次', () => {
  const s = showcase(true),
    initial = [s.rep, s.orders.length, s.ap],
    quote = F.terms(s, 1).amount
  assert.equal(G.act(s, 'share-4-mmlu'), undefined)
  assert.ok(G.act(s, 'test-4-mmlu'))
  assert.deepEqual([s.rep, s.orders.length, s.ap], initial)
  assert.equal(F.terms(s, 1).amount, quote)
  assert.doesNotMatch(ranking(s, 'rank'), /天穹 · 671B/)
  const row = B.models(s).find((r) => r.id === 'a4')!,
    e = B.exams[0]
  const secret = B.score(s, row, e, true)
  assert.ok(secret && secret > 0)
  assert.equal(B.score(s, row, e), undefined)
  const loaded = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.ok(G.act(loaded, 'share-4-mmlu'))
  assert.equal(B.score(loaded, row, e), secret)
  assert.match(ranking(loaded, 'rank'), /天穹 · 671B/)
  assert.equal(loaded.rep, Math.min(100, initial[0] + 6))
  assert.equal(loaded.orders.length, initial[1] + 1)
  assert.ok(loaded.orders.some((o) => o.source?.startsWith('MMLU')))
  assert.equal(loaded.trophies?.length, 1)
  assert.match(loaded.life.journal![0].title, /MMLU/)
  assert.equal(F.terms(loaded, 1).amount, quote + 1_500_000)
  const once = structuredClone(loaded)
  assert.equal(G.act(loaded, 'share-4-mmlu'), undefined)
  assert.deepEqual(loaded, once)
  loaded.turn += 2
  assert.equal(B.financingBoost(loaded), true)
  loaded.round++
  assert.equal(B.financingBoost(loaded), false)
  loaded.round--
  loaded.turn++
  assert.equal(B.financingBoost(loaded), false)
})
test('能力变化需重新送测，旧公开成绩保持原分，多个单项融资加成不叠加', () => {
  const s = showcase(true),
    e = B.exams[0]
  assert.ok(G.act(s, 'test-4-mmlu'))
  assert.ok(G.act(s, 'rd-quant'))
  nextMonth(s)
  assert.equal(G.act(s, 'share-4-mmlu'), undefined)
  assert.ok(G.act(s, 'test-4-mmlu'))
  assert.ok(G.act(s, 'share-4-mmlu'))
  const first = s.exams![0].value
  assert.ok(G.act(s, 'gpu512'))
  assert.ok(assist(s, 1, 1))
  for (const key of ['move2', 'hr', 'recruitTeam-1', 'coach-1-1']) assert.ok(G.act(s, key))
  const resources = G.studyLimits(s, 'grpo')
  assert.ok(G.act(s, 'rd-grpo', { staff: resources.staff, hours: resources.hours }))
  assert.ok(resources.staff < resources.ref.n)
  for (let i = 0; i < 20 && s.tech.grpo === 1; i++) nextMonth(s)
  assert.equal(s.tech.grpo, 2)
  assert.ok(G.act(s, 'test-4-mmlu'))
  const row = B.models(s).find((r) => r.id === 'a4')!
  assert.equal(B.score(s, row, e), first)
  assert.notEqual(B.score(s, row, e, true), first)
  assert.ok(G.act(s, 'share-4-mmlu'))
  assert.equal(s.trophies?.length, 1)
  const quote = F.terms(s, 0).amount
  assert.equal(G.act(s, 'share-4-math'), undefined)
  assert.ok(G.act(s, 'test-4-math'))
  assert.ok(G.act(s, 'share-4-math'))
  assert.equal(s.trophies?.length, 2)
  assert.equal(F.terms(s, 0).amount, quote)
})
test('并列不发榜首奖励，评测污染期间不能公布成绩', () => {
  const s = season(),
    e = B.exams[0],
    rows = B.models(s)
  const subject = rows.find((r) => r.id === 'a3')!
  const best = Math.max(...rows.filter((r) => r.pool !== 1).map((r) => B.score(s, r, e)!))
  assert.equal(B.standing(s, rows, e, best, subject).lead, false)
  assert.equal(B.evaluate(s, 3, 'gpqa', false)?.reason, '已评测')
  assert.equal(B.evaluate(s, 3, 'gpqa', true)?.reason, '')
  s.life.scandal = s.turn + 1
  assert.equal(B.evaluate(s, 3, 'gpqa', true)?.reason, '需独立盲测')
  assert.equal(G.act(s, 'share-3-gpqa'), undefined)
  assert.equal(s.trophies, undefined)
})
test('日程排满后公司照常运营，拜访、签约、联调与验收占用产品部人力', () => {
  const s = existing('新朋友', 0, 0, 17)
  for (const i of [0, 0, 0, 2, 2, 1, 1, 1]) assert.ok(W.schedule(s, i, 1))
  assert.equal(s.ap, 0)
  s.orders = []
  s.stats = [100, 100, 100]
  const money = s.cash,
    free = G.free(s)
  assert.ok(G.act(s, 'prospect'))
  assert.equal(s.cash, money)
  const o = s.orders[0]
  o.price = 200000
  o.work = 1
  for (let k = 0; k < 3; k++) assert.ok(G.act(s, 'order' + o.id))
  assert.equal(s.done, 1)
  assert.equal(s.life.labUsed[0], 2)
  assert.equal(s.clients?.find((c) => c.kind === o.kind)?.completed, 1)
  assert.equal(G.free(s), free)
  assert.ok(G.act(s, 'prospect'))
  assert.equal(s.ap, 0)
  assert.ok(G.act(s, 'rd-sft'))
  assert.ok(G.projectCommand(s, 'launch', T.planFor(s)))
  assert.equal(s.ap, 0)
})
test('产品部先认识陌生客户，之后再回访，客户簿保留首次引荐信息', () => {
  const s = existing()
  s.orders = []
  s.clients = contracts.slice(0, -1).map((_, kind) => ({ kind, first: 1, via: '校友引荐', completed: 1 }))
  assert.ok(G.act(s, 'prospect'))
  assert.equal(s.orders[0].kind, contracts.length - 1)
  assert.equal(s.orders[0].source, '产品部走访')
  assert.equal(s.clients.length, contracts.length)
  const book = structuredClone(s.clients)
  assert.ok(G.act(s, 'prospect'))
  assert.equal(s.orders[1].source, '老客户回访')
  assert.notEqual(s.orders[1].kind, s.orders[0].kind)
  assert.deepEqual(s.clients, book)
  assert.deepEqual(G.hydrate(JSON.parse(JSON.stringify(s))).clients, book)
})
test('支援只影响研发速度，产品部全员投入后仍能撤回日程', () => {
  const s = firstModel(G.init('首单', 0, 3, 18))
  const start = s.ap
  assert.equal(G.act(s, 'prospect'), undefined)
  assert.ok(G.act(s, 'showcase'))
  assert.equal(G.act(s, 'showcase'), undefined)
  assert.equal(s.orders.length, 1)
  assert.equal(s.clients?.length, 1)
  assert.ok(D.assist(s, 0, 1))
  assert.ok(D.assist(s, 0, -1))
  assert.ok(D.assist(s, 0, 1))
  assert.equal(s.ap, start - 1)
  assert.ok(G.act(s, 'order0'))
  assert.ok(G.act(s, 'order0'))
  while (D.staffing(s, 0).left) assert.ok(G.act(s, 'prospect'))
  assert.ok(D.assist(s, 0, -1))
  assert.equal(s.ap, start)
  assert.ok(D.assist(s, 0, 1))
  assert.equal(G.act(s, 'prospect'), undefined)
  assert.ok(s.life.journal?.some((p) => p.title.includes('愿意付钱')))
  const count = s.orders.length
  G.settle(s)
  assert.equal(s.orders.length, count)
  assert.deepEqual(s.life.assist, [0, 0, 0])
  assert.equal(G.staffing(s, 0).left, G.staffing(s, 0).max)
})
