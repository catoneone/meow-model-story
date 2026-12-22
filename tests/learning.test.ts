import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import * as L from '../src/learning.ts'
import * as T from '../src/training.ts'
import * as B from '../src/assessment.ts'
import { season, showcase } from '../design/keepsake/season.ts'
import { firstModel } from './company.ts'
const pre = (s: G.Game, size: number, tokens: number, activated?: number, focus = 0) => {
  const p = { size, tokens, activated, focus, cards: 2, route: 0 }
  return { ...s.archive[0], ...p, trace: L.capture(s, p) }
}
test('早期 3B 预训练 36B，微调两次也无法赢得知识榜', () => {
  const s = season(),
    r = T.current(s)!
  assert.deepEqual([r.size, r.trace!.raw, r.trace!.post], [3, 36, 4])
  assert.equal(L.measure(s, r, 'mmlu'), 27.2)
  const original = s.orders.length
  assert.ok(G.act(s, 'test-3-mmlu'))
  assert.ok(G.act(s, 'share-3-mmlu'))
  assert.equal(s.trophies?.length ?? 0, 0)
  assert.equal(s.orders.length, original)
  assert.ok(s.exams![0].place! > 1)
  // Product-side reliability, money and the passage of time cannot improve existing weights.
  s.turn += 60
  s.stats = [100, 100, 100]
  s.tech.textbook = s.tech.diversity = s.tech.synth = 1
  assert.equal(G.act(s, 'test-3-mmlu'), undefined)
  assert.equal(L.measure(s, r, 'mmlu'), 27.2)
})
test('同参数量、同训练量，配方跨代有收益。新一代小模型能赶上早期大底座', () => {
  const s = showcase()
  const [read, curated, ordinary, specialist] = s.archive
  const early = s.archive.at(-1)!
  assert.ok(L.measure(s, specialist, 'gpqa') > L.measure(s, ordinary, 'gpqa'))
  assert.equal(ordinary.size, curated.size)
  assert.equal(ordinary.tokens, curated.tokens)
  for (const key of ['mmlu', 'code', 'math', 'chat', 'ifeval', 'long', 'gpqa']) {
    const grades = [early, ordinary, curated, read].map((x) => L.measure(s, x, key))
    assert.ok(
      grades.every((n, i) => !i || n >= grades[i - 1]),
      key + ' ' + grades,
    )
    assert.ok(grades[3] > grades[1], key)
  }
  assert.ok(T.abilityLimit(3, true, read.trace?.refinement) > T.abilityLimit(3, true))
  assert.deepEqual(
    [ordinary, curated, read].map((m) => L.measure(s, m, 'mmlu')),
    [39, 44.9, 68.7],
  )
  const bare = firstModel(G.init())
  bare.packs = 3
  const base = (n: number) => L.measure(bare, pre(bare, n, 2000), 'mmlu')
  assert.ok(Math.abs(base(7) - 45.3) < 1)
  assert.ok(Math.abs(base(70) - 68.9) < 1)
  assert.ok(Math.abs(L.measure(s, read, 'mmlu') - base(70)) < 2)
  assert.ok(L.measure(s, pre(s, 4, 36000), 'mmlu') > 72)
})
test('稀疏模型考虑激活量与数据覆盖，单纯堆参数或卡数没有捷径', () => {
  const s = showcase()
  const mark = (size: number, tokens: number, a?: number) => L.measure(s, pre(s, size, tokens, a), 'mmlu')
  assert.ok(mark(671, 14800, 37) > mark(671, 14800, 12))
  assert.ok(mark(671, 14800, 37) > mark(37, 14800))
  assert.ok(mark(671, 100, 37) < mark(7, 2000))
  assert.ok(mark(3, 2000) > mark(3, 1000))
  const p = { size: 3, cards: 2, route: 0, tokens: 2000 }
  assert.deepEqual(L.capture(s, p), L.capture(s, { ...p, cards: 4096 }))
  assert.ok(
    T.effective(s, { ...p, tokens: T.corpus(s) * 2 }) < 1.3 * T.effective(s, { ...p, tokens: T.corpus(s) }),
  )
})
test('知识随底座继承，专项、微调、蒸馏和强化学习提升不同维度', () => {
  const s = showcase(true),
    src = T.current(s)!
  const train = (route: number, focus: number, tokens: number) => {
    const plan = { ...T.planFor(s, route), focus, tokens }
    return { ...src, ...plan, trace: L.capture(s, plan) }
  }
  const student = train(2, 2, 32)
  const weak = T.current(season())!
  assert.equal(student.size, 3)
  assert.ok(L.measure(s, student, 'mmlu') > L.measure(s, weak, 'mmlu'))
  assert.ok(L.measure(s, student, 'mmlu') < L.measure(s, src, 'mmlu'))
  assert.ok(L.measure(s, train(2, 2, 32), 'code') > L.measure(s, train(2, 4, 32), 'code'))
  assert.ok(L.measure(s, train(4, 1, 10), 'chat') > L.measure(s, src, 'chat'))
  assert.ok(L.measure(s, train(3, 3, 48), 'math') > L.measure(s, src, 'math'))
  const before = structuredClone(student.trace)
  src.trace!.effective = 1
  assert.deepEqual(student.trace, before)
  assert.ok(L.measure(s, train(2, 2, 32), 'mmlu') < L.measure(s, student, 'mmlu'))
})
test('项目开工锁定数据和技术。新技术通过后续训练进入下一代', () => {
  const s = firstModel(G.init())
  const p = { ...T.planFor(s), size: 3, tokens: 36, cards: 2 }
  assert.ok(G.projectCommand(s, 'launch', p))
  const before = structuredClone(s.project!.trace!)
  s.tech.mix = s.tech.filter = s.tech.textbook = s.tech.synth = s.tech.verify = 1
  assert.ok(L.capture(s, p).effective > before.effective)
  assert.deepEqual(s.project!.trace, before)
  const reload = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(reload.project!.trace, before)
})
test('旧档重建底座和后训练量，旧公式成绩不再参与排名，荣誉仍保留', () => {
  const s = season()
  for (const r of s.archive) delete r.trace
  s.exams![0].stamp = '59/60/70'
  s.trophies = [{ model: 3, key: 'gpqa', turn: 3, value: 66, order: '来函', round: 0, rep: 6 }]
  const old = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.equal(old.trophies?.length, 1)
  assert.equal(B.evaluate(old, 3, 'gpqa', false)?.previous, undefined)
  const tr = L.history(old, T.current(old)!)
  assert.deepEqual([tr.raw, tr.post], [36, 4])
  assert.ok(L.measure(old, T.current(old)!, 'mmlu') < 32)
})
