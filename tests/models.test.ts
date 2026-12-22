import assert from 'node:assert/strict'
import test from 'node:test'
import * as G from '../src/game.ts'
import * as T from '../src/training.ts'
import { origins, regions } from '../src/content.ts'
import { firstModel, existing } from './company.ts'

function tick(s: G.Game) {
  G.settle(s)
  assert.equal(s.review, true)
  s.review = false
  if (s.event !== -1) assert.notEqual(G.decide(s, 1), undefined)
}
test('全部八种开局都没有权重、客户订单或推理收入，等几个月也不会白送模型', () => {
  for (const r of regions.keys())
    for (const i of origins.keys()) {
      const s = G.init('独角兽', r, i, 202212)
      assert.deepEqual(s.archive, [])
      assert.ok(G.act(s, 'rd-eval'))
      assert.equal(G.act(s, 'rd-sft'), undefined)
      assert.equal(G.act(s, 'api1-1'), undefined)
      for (let m = 0; m < 2; m++) tick(s)
      assert.deepEqual(s.stats, [0, 0, 0])
      assert.equal(s.orders.length, 0)
      assert.equal(s.model, 0)
      assert.equal(s.serial, 0)
      assert.equal(G.act(s, 'showcase'), undefined)
      assert.equal(G.service(s, 1).income, 0)
      assert.equal(G.service(s).throughput, 0)
    }
})
test('完成、命名、启用、演示各自生效，存入库的基础模型可重新启用', () => {
  const s = G.init()
  assert.ok(G.projectCommand(s, 'launch', T.planFor(s)))
  assert.equal(G.projectCommand(s, 'publish', undefined, '抢跑'), undefined)
  tick(s)
  assert.equal(s.model, 0)
  assert.equal(G.projectCommand(s, 'archive', undefined, ' '), undefined)
  assert.equal(G.projectCommand(s, 'archive', undefined, '<img src=x>'), undefined)
  assert.ok(G.projectCommand(s, 'archive', undefined, '西湖'))
  assert.ok(G.nameError(s, '西湖'))
  assert.equal(s.currentId, undefined)
  assert.equal(G.act(s, 'showcase'), undefined)
  assert.ok(G.projectCommand(s, 'equip-1'))
  assert.equal(s.model, 3)
  assert.equal(G.modelName(s), '西湖')
  tick(s)
  assert.equal(s.orders.length, 0)
  assert.ok(G.act(s, 'showcase'))
  assert.equal(s.orders.length, 1)
  assert.equal(G.act(s, 'showcase'), undefined)
  assert.ok(G.act(s, 'order0'))
  assert.ok(G.act(s, 'order0'))
  assert.equal(s.done, 1)
})
test('两个项目可从同一原始底座分叉，归档、切换和读档保留谱系和评分', () => {
  const s = firstModel(G.init('湖边', 0, 0, 2))
  const original = JSON.parse(JSON.stringify(s.archive[0]))
  const code = { ...T.planFor(s, 4), focus: 2 }
  assert.equal(code.source, 1)
  assert.ok(G.projectCommand(s, 'launch', code))
  tick(s)
  assert.ok(G.projectCommand(s, 'publish', undefined, '小橘-Code'))
  const codeScore = T.scores(s)[1]
  const chat = { ...T.planFor(s, 4, 1), focus: 1 }
  assert.equal(G.projectCommand(s, 'launch', { ...chat, source: 999 }), undefined)
  assert.ok(G.projectCommand(s, 'launch', chat))
  const saved = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.equal(saved.project!.source, 1)
  tick(saved)
  assert.ok(G.projectCommand(saved, 'publish', undefined, '小橘-Chat'))
  assert.deepEqual(
    saved.archive.map((m) => m.source),
    [1, 1, undefined],
  )
  assert.ok(T.scores(saved)[1] < codeScore)
  assert.deepEqual(saved.archive[2], original)
  assert.ok(G.projectCommand(saved, 'equip-2'))
  assert.equal(T.scores(saved)[1], codeScore)
  assert.equal(G.modelName(saved), '小橘-Code')
})
test('续训沿用所选权重的规模，蒸馏校验教师，强化学习与中训练尊重前置条件', () => {
  const s = firstModel(G.init())
  const a = T.planFor(s, 0)
  assert.ok(G.projectCommand(s, 'launch', { ...a, size: 1, tokens: 20 }))
  tick(s)
  assert.ok(G.projectCommand(s, 'publish', undefined, '轻量'))
  for (const route of [1, 2, 3, 4]) {
    const plan = T.planFor(s, route, 1)
    assert.equal(plan.size, 3)
    if (route !== 4) assert.ok(T.reason(s, plan))
    else assert.equal(T.reason(s, plan), '')
    if (route !== 4) s.tech[['', 'mid', 'distill', 'rl'][route]] = 1
    assert.equal(T.reason(s, plan), '')
    assert.ok(T.reason(s, { ...plan, size: 4 }))
    assert.ok(T.reason(s, { ...plan, source: 2 }))
  }
})
test('预训练从通用语料开始，研究完成后才能设置专项，旧项目保留原定方向', () => {
  const s = G.init('白纸', 0, 0, 17)
  const plan = { ...T.planFor(s), focus: 2, people: 0.5, cards: 1 }
  assert.equal(T.focusOpen(s, 0), false)
  assert.equal(T.reason(s, { ...plan, focus: 0 }), '')
  assert.match(T.reason(s, plan), /语料去重与配比/)
  assert.equal(G.projectCommand(s, 'launch', plan), undefined)
  assert.ok(G.act(s, 'rd-data'))
  assert.equal(T.focusOpen(s, 0), false)
  for (let i = 0; i < 6 && !s.tech.data; i++) tick(s)
  assert.ok(s.tech.data)
  assert.ok(T.focusOpen(s, 0))
  assert.ok(G.projectCommand(s, 'launch', plan))
  const old = structuredClone(s)
  delete old.tech.data
  const restored = G.hydrate(old)
  assert.equal(restored.project?.focus, 2)
  for (let i = 0; i < 6 && !restored.project?.finished; i++) tick(restored)
  assert.ok(G.projectCommand(restored, 'archive', undefined, '代码本'))
  assert.equal(restored.archive[0].focus, 2)
})
test('编程加成、行业验收、科学研究和 API 需求可因专项数据真实分化', () => {
  const runs = [0, 1, 2, 3, 4, 5, 6].map((focus) => {
    const s = G.init('西湖', 0, 0, 17)
    s.tech.data = 1
    // With deduplication researched, 32B keeps only the coding model above the agent threshold.
    assert.ok(G.projectCommand(s, 'launch', { ...T.planFor(s), tokens: 32, focus }))
    tick(s)
    assert.ok(G.projectCommand(s, 'publish'))
    assert.ok(G.act(s, 'showcase'))
    return s
  })
  const [all, chat, code, math, science, write, long] = runs
  assert.deepEqual(
    runs.map((s) => G.orderCriteria(s.orders[0])[0]),
    ['对话', ...T.fields],
  )
  assert.ok(G.service(chat).wanted > G.service(all).wanted)
  assert.ok(G.service(write).wanted > G.service(all).wanted)
  assert.ok(G.orderSkills(long, long.orders[0])[0] > G.orderSkills(all, long.orders[0])[0])
  assert.ok(T.scores(math)[2] > T.scores(code)[2])
  code.tech.agent = all.tech.agent = 1
  assert.equal(T.extraActions(code), 1)
  assert.equal(T.extraActions(all), 0)
  assert.equal(G.act(code, 'order0')?.gift, 0)
  code.bias = Array(6).fill(-20)
  assert.equal(G.act(code, 'order0'), undefined)
  assert.ok(T.scores(science)[3] > T.scores(all)[3])
})
test('现有 V2 存档迁移只执行一次，保留原模型、旧报价和历史实验', () => {
  const s = existing()
  const restored = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.equal(restored.archive.length, 1)
  assert.equal(restored.orders.length, 3)
  assert.equal(G.modelName(restored), 'Seed-7B')
  assert.deepEqual(restored.stats, s.stats)
  assert.equal(T.planFor(restored, 4).source, restored.currentId)
  assert.ok(G.act(restored, 'order0'))
})

test('科学研究、推理吞吐和可靠性分别影响训练积累、容量和口碑', () => {
  const a = G.init('研究', 0, 0, 17),
    b = structuredClone(a)
  a.tech.data = b.tech.data = 1
  const plan = { ...T.planFor(a), tokens: 48, cards: 4 }
  assert.ok(G.projectCommand(a, 'launch', plan))
  assert.ok(G.projectCommand(b, 'launch', { ...plan, focus: 4 }))
  tick(a)
  tick(b)
  assert.equal(b.insight, a.insight + 2)
  assert.ok(G.projectCommand(a, 'publish'))
  const old = G.service(a, 4)
  a.stats[1] += 5
  a.stats[2] = 95
  assert.ok(G.service(a, 4).capacity > old.capacity)
  assert.equal(G.service(a, 4).rep, 2)
  a.stats[2] = 55
  assert.equal(G.service(a, 4).rep, 1)
})
