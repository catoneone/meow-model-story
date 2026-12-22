import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import { existing, nextMonth } from './company.ts'
import * as T from '../src/training.ts'
import { clue, tree } from '../src/tree.ts'
import { origins, tech } from '../src/content.ts'
import { lanes, names, tiles } from '../src/cards.ts'
import { turnOf } from '../src/history.ts'
import { huddlePage } from '../src/story.ts'
import { apiDraft, objective } from '../src/objectives.ts'
import { panel, type Options } from '../src/panels.ts'

test('两地四种出身都从 6 张卡起步，未来技术不会从其他面板提前露出', () => {
  for (const region of [0, 1])
    for (const origin of origins.keys()) {
      const s = G.init('开局', region, origin, 5)
      const o: Options = {
        track: 0,
        draft: T.planFor(s),
        setup: false,
        motion: false,
        sound: false,
        team: 0,
        plan: 0,
        cards: 1,
        checkpoint: false,
        saved: true,
      }
      const ui = [
        'goal',
        'rsi',
        'decision-sale',
        'decision-control',
        'preview',
        'help',
        'history',
        'tree',
        'train',
        'orders',
        'finance',
        'rent',
      ].map((page) => panel(s, page, o))
      for (let track = 0; track < 10; track++) ui.push(panel(s, 'rd', { ...o, track }))
      assert.doesNotMatch(
        ui.join(''),
        /决策将结束|出售公司|回天台拍合影|交棒|RSI|自主研究路线|第一封合并请求|世界的结局|data-go="decision-|前沿研究|公司的未来|rd-rsi|rd-interpret|中训练|领域续训|GRPO|RLVR|DPO|Olmo 3|Llama 2|需状态分片|node-mid|rd-mid|route-1|track-6|track-3|rd-repo|rd-quant|推理工程|Harness/,
      )
      assert.equal(tiles.filter((key) => G.discovered(s, key)).length, 6)
      assert.equal(G.researchStep(s, 'audit'), 'data')
      assert.equal(G.researchStep(s, 'guard'), 'checkpoint')
      for (const id of [1, 2, 3]) assert.equal(G.projectCommand(s, 'launch', T.planFor(s, id)), undefined)
    }
})
test('科技树随研究展开，缺行动、卡时或资金不抹去发现，读档保留原有技术', () => {
  const s = existing()
  assert.equal(G.discovered(s, 'dpo'), false)
  assert.equal(G.act(s, 'rd-sft')!.discovery, '')
  assert.equal(G.discovered(s, 'distill'), false)
  nextMonth(s)
  assert.match(s.reports.at(-1)!.world!.messages.join(''), /知识蒸馏/)
  assert.equal(G.discovered(s, 'distill'), true)
  assert.equal(G.discovered(s, 'dpo'), false)
  s.ap = s.cash = 0
  s.used = s.gpu * T.HOURS
  assert.equal(G.discovered(s, 'distill'), true)
  s.insight = 18
  assert.equal(G.discovered(s, 'dpo'), true)
  s.tech.grpo = 1
  const loaded = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.match(tree(loaded), /data-key="grpo"/)
  assert.ok(T.routeOpen(loaded, 3))
  assert.equal(T.routeOpen(loaded, 2), false)
})
test('中训练需两项前置和技术积累，能提前攻克，也可在公开后降低门槛', () => {
  const s = existing()
  s.insight = 52
  assert.ok(!G.discovered(s, 'mid'))
  s.tech.data = s.tech.base = 1
  assert.ok(!G.discovered(s, 'mid'))
  s.tech.filter = 1
  s.insight = 51
  assert.ok(!G.discovered(s, 'mid'))
  assert.equal(G.act(s, 'rd-mid'), undefined)
  s.insight = 52
  assert.ok(G.discovered(s, 'mid'))
  const later = structuredClone(s)
  later.turn = turnOf('2025-11-20')
  later.insight = 44
  assert.equal(G.threshold(later, 'mid'), 44)
  assert.ok(G.discovered(later, 'mid'))
  const plan = T.planFor(s, 1)
  assert.equal(G.projectCommand(s, 'launch', plan), undefined)
  assert.ok(G.act(s, 'rd-mid'))
  assert.equal(T.routeOpen(s, 1), false)
  const months = G.projection(s, G.studyFor(s, 'mid')!).months
  assert.ok(months >= 2)
  for (let i = 0; i < months; i++) {
    assert.equal(T.routeOpen(s, 1), false)
    nextMonth(s)
  }
  assert.equal(T.routeOpen(s, 1), true)
  assert.ok(G.projectCommand(s, 'launch', plan))
  delete s.tech.mid
  const legacy = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.ok(G.projectCommand(legacy, 'allocate', { ...plan, cards: 1 }))
  G.settle(legacy)
  assert.ok(legacy.project!.done > 0)
})
test('每条线索只提已展示的前置或更高的积累目标，全部发现后不再留锁', () => {
  const s = existing()
  s.stats = [95, 95, 95]
  s.levels = [5, 5, 5]
  for (const level of [4, 18, 26, 40, 52, 62, 75, 105]) {
    s.insight = level
    for (const t of tech) {
      for (const i of lanes.keys()) {
        const hint = clue(s, i)
        for (const m of hint.matchAll(/「(.*?)」/g))
          assert.ok(G.discovered(s, tiles[names.indexOf(m[1])]), hint)
        if (hint.startsWith('技术积累')) assert.ok(+hint.split('/')[1] > G.knowledge(s), hint)
      }
      if (G.discovered(s, t.key)) s.tech[t.key] = 1
    }
  }
  assert.equal(tiles.filter((key) => G.discovered(s, key)).length, 96)
  assert.doesNotMatch(tree(s), /branch-clue/)
})

function goals(s: G.Game) {
  return panel(s, 'goal', {
    track: 0,
    draft: T.planFor(s),
    setup: false,
    motion: false,
    sound: false,
    team: 0,
    plan: 0,
    cards: 1,
    checkpoint: false,
    saved: true,
  })
}
test('目标按实际进展逐步出现，未启用的模型不能提前计入已完成', () => {
  const s = G.init('创业', 0, 0, 12)
  assert.match(goals(s), /训练基础模型/)
  assert.doesNotMatch(goals(s), /首位客户|第一笔订单|上线模型 API|目标奖励|已完成|来信/)
  s.turn = 60
  assert.doesNotMatch(goals(s), /RSI|决定|交付|前沿|收购/)
  s.turn = 1
  assert.ok(G.projectCommand(s, 'launch', T.planFor(s)))
  assert.match(goals(s), /查看训练进度/)
  nextMonth(s)
  assert.match(goals(s), /命名基础模型/)
  assert.ok(G.projectCommand(s, 'archive', undefined, '栗子'))
  assert.match(goals(s), /打开模型库/)
  assert.doesNotMatch(goals(s), /启用首个模型|演示|第一笔订单/)
  assert.ok(G.projectCommand(s, 'equip-' + s.archive[0].id))
  assert.match(goals(s), /认识第一位客户/)
  assert.doesNotMatch(goals(s), /第一笔订单|上线模型 API/)
  assert.ok(G.act(s, 'showcase'))
  assert.match(goals(s), /交付第一笔订单/)
  assert.doesNotMatch(goals(s), /上线模型 API|累计交付/)
  assert.ok(G.act(s, 'order0'))
  assert.match(goals(s), /联调/)
  assert.ok(G.act(s, 'order0'))
  assert.match(goals(s), /上线模型 API/)
  assert.doesNotMatch(goals(s), /累计交付|14B|前沿研究|data-go="decision-/)
  assert.equal(goals(G.hydrate(structuredClone(s))), goals(s))
})
test('散会建议和当前目标共用可开训的草案，预览不扣资源', () => {
  const s = G.init('首次回款', 0, 0, 19)
  assert.ok(G.projectCommand(s, 'launch', { ...T.planFor(s), size: 1, tokens: 20, cards: 2 }))
  nextMonth(s)
  assert.ok(G.projectCommand(s, 'publish', undefined, '大橘'))
  for (const key of ['showcase', 'order0', 'order0']) assert.ok(G.act(s, key))
  const before = structuredClone(s)
  assert.match(huddlePage(s), /huddle-prepare-api/)
  assert.match(huddlePage(s), /huddle-orders/)
  assert.equal(objective(s).page, 'prepare-api')
  const p = apiDraft(s)!
  assert.equal(T.reason(s, p), '')
  assert.equal(p.size, 3)
  assert.ok(T.quality(s, p)[0] >= 40 && T.quality(s, p)[2] >= 60)
  assert.deepEqual(s, before)
  s.used = s.gpu * G.HOURS
  assert.equal(objective(s).page, 'rent')
  assert.doesNotMatch(huddlePage(s), /huddle-prepare-api/)
  s.cash = 1
  assert.match(huddlePage(s), /huddle-finance/)
})
test('API 已上线的团队根据负载安排日程或调整容量', () => {
  const s = existing()
  s.demo = true
  s.online = 1
  s.done = 1
  s.stage = 2
  s.demand = 1
  assert.match(huddlePage(s), /huddle-calendar/)
  assert.doesNotMatch(huddlePage(s), /huddle-prepare-api/)
  s.demand = 100000
  assert.match(huddlePage(s), /huddle-api/)
})
test('来信在决策可用时出现，未掌握的技术不预告未来分支', () => {
  const s = existing()
  assert.doesNotMatch(goals(s), /来信|decision-|rsi-link/)
  s.life.roster[0].skills[3] = 20
  assert.match(goals(s), /decision-rest/)
  assert.doesNotMatch(goals(s), /decision-(sale|handover|win)|卸任/)
  s.life.roster[0].skills[3] = 74
  s.frontier = s.turn
  s.tech.audit = 1
  s.cash = 1e9
  assert.match(goals(s), /decision-win/)
  assert.doesNotMatch(goals(s), /decision-rest|decision-sale|第一封合并请求|RSI/)
  s.tech.rsi = 1
  assert.match(goals(s), /第一封合并请求/)
  assert.doesNotMatch(goals(s), /decision-(space|control|share)/)
})
