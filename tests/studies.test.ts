import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import * as T from '../src/training.ts'
import { nextMonth } from './company.ts'
import { season } from '../design/keepsake/season.ts'
import { tech, tracks } from '../src/content.ts'
import { lanes } from '../src/cards.ts'
import { panel, type Options } from '../src/panels.ts'
import { tree } from '../src/tree.ts'
import { Trainer, collectLab, liveKeys, openLab, hasLab } from '../src/lab-sim.ts'
import { TokenBench, MemoryBench } from '../src/benches.ts'

test('科技树与研发部在开局、发展中、资源不足和全解锁时，项目、分组、阻塞原因完全一致', () => {
  const full = season()
  full.tech = Object.fromEntries(tech.map((t) => [t.key, 1]))
  const busy = season()
  assert.ok(G.act(busy, 'rd-textbook'))
  busy.cash = 0
  for (const s of [G.init(), season(), busy, full]) {
    const entries = G.catalog(s)
    const visible = entries.flatMap((e) => e.keys)
    assert.equal(visible.length, new Set(visible).size)
    assert.deepEqual(new Set(visible), new Set(tech.filter((t) => G.discovered(s, t.key)).map((t) => t.key)))
    const atlas = tree(s)
    assert.deepEqual(
      [...atlas.matchAll(/data-key="([^"]+)"/g)].map((m) => m[1]),
      visible,
    )
    for (const track of tracks.keys()) {
      if (track === 4) continue
      const rows = entries.filter((e) => e.stage === track)
      assert.equal(G.trackOpen(s, track), rows.length > 0)
      if (!rows.length) continue
      const view = (branch?: number) =>
        panel(s, 'rd', { track, branch, draft: T.planFor(s), setup: false } as Options)
      const keys = (html: string) => [...html.matchAll(/data-study="([^"]+)"/g)].map((m) => m[1])
      assert.deepEqual(
        keys(view()),
        rows.flatMap((r) => r.keys),
      )
      for (const row of rows) {
        const html = view(row.id)
        assert.deepEqual(keys(html), row.keys)
        assert.equal(row.title, lanes[row.id][0])
        for (const key of row.keys) {
          assert.equal(tech.find((t) => t.key === key)!.stage, track)
          const action = G.research(s).find((a) => a.id === 'rd-' + key)!
          if (G.studyFor(s, key)) {
            assert.ok(html.includes('data-go="hold-' + key + '"'))
            assert.ok(atlas.includes('class="invention queued"'))
            continue
          }
          const reason = G.blocked(s, action)
          const badge = atlas.split('data-key="' + key + '"')[1].split('</button>')[0]
          const card = html.split('data-study="' + key + '"')[1].split('</article>')[0]
          if (reason === '已完成') {
            assert.match(card, /已掌握/)
            assert.ok(!card.includes('data-act="rd-' + key + '"'), key)
            assert.ok(card.includes('data-go="experiment-' + key + '"'), key)
          } else {
            assert.ok(
              card.includes(
                'data-act="rd-' + key + '" ' + (reason ? 'disabled' : '') + '>' + (reason || '立项'),
              ),
              key,
            )
          }
          if (reason) assert.ok(badge.includes(reason === '已完成' ? '掌握' : reason), key)
        }
      }
    }
  }
})
test('同月多部门立项、跨读档撤回、重新排期只记一次账，月底才解锁', () => {
  const s = G.init('立项', 0, 1, 2022)
  const snapshot = (g: G.Game) => [g.cash, g.used, g.ap, g.insight, ...g.life.labUsed]
  const start = snapshot(s)
  for (const key of ['data', 'checkpoint', 'tokenizer']) {
    assert.ok(G.act(s, 'rd-' + key))
    assert.equal(s.tech[key], undefined)
    assert.equal(G.act(s, 'rd-' + key), undefined)
  }
  assert.equal(G.act(s, 'rd-filter'), undefined)
  assert.equal(G.discovered(s, 'pack'), false)
  const loaded = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(snapshot(loaded), snapshot(s))
  for (const job of loaded.studies!) {
    assert.ok(G.withdrawStudy(loaded, job.key))
    assert.equal(G.withdrawStudy(loaded, job.key), undefined)
  }
  assert.deepEqual(snapshot(loaded), start)
  assert.equal(
    loaded.ledger.reduce((a, e) => a + e.amount, 0),
    0,
  )
  assert.ok(G.act(loaded, 'rd-data'))
  assert.ok(G.act(loaded, 'rd-checkpoint'))
  const forecast = G.forecast(loaded)
  G.settle(loaded)
  assert.equal(loaded.cash, forecast.end)
  assert.deepEqual(loaded.reports.at(-1)?.studies, ['data', 'checkpoint'])
  assert.deepEqual(loaded.studies, [])
  assert.ok(G.discovered(loaded, 'filter'))
  assert.equal(loaded.tech.tokenizer, undefined)
  assert.equal(G.withdrawStudy(loaded, 'data'), undefined)
  G.settle(loaded)
  assert.equal(loaded.tech.data, 1)
  assert.equal(loaded.reports.length, 1)
})
test('立项绑定模型，换用另一个底座不会挪走升级或改写已训练模型', () => {
  const s = season()
  const original = T.current(s)!
  const old = original.stats.slice()
  const rev = original.rev!
  assert.ok(G.act(s, 'rd-distill'))
  const delta = G.studyFor(s, 'distill')!.stats
  assert.ok(G.projectCommand(s, 'equip-2'))
  const active = structuredClone(T.current(s)!)
  assert.deepEqual(original.stats, old)
  nextMonth(s)
  assert.equal(original.rev, rev)
  nextMonth(s)
  assert.equal(original.rev, rev + 1)
  assert.deepEqual(
    original.stats,
    old.map((n, i) => n + delta[i]),
  )
  assert.deepEqual(T.current(s), active)
  assert.deepEqual(s.stats, active.stats)
  assert.ok(original.trace!.methods.includes('distill'))
})
test('质量四项由真实技术贡献，合成样本须配合验证器，新项目读取结算后的分数', () => {
  const s = season()
  assert.equal(T.curation(s), 0.3)
  assert.ok(G.act(s, 'rd-textbook'))
  assert.equal(T.curation(s), 0.3)
  nextMonth(s)
  assert.equal(T.curation(s), 0.3)
  nextMonth(s)
  assert.equal(T.curation(s), 0.53)
  s.tech.synth = 1
  assert.equal(T.curation(s), 0.53)
  s.tech.verify = 1
  assert.equal(T.curation(s), 0.73)
  s.tech.diversity = s.tech.decontam = 1
  assert.equal(T.curation(s), 1)
})
test('全部实时模拟可通过，不操作不会自动领取奖励，六张开局卡均可实操', () => {
  assert.ok(
    G.catalog(G.init())
      .flatMap((row) => row.keys)
      .every(hasLab),
  )
  assert.equal(tech.filter((t) => hasLab(t.key)).length, 48)
  for (const k of liveKeys) {
    const idle = openLab(k)
    for (let i = 0; i < 260; i++) idle.step()
    assert.equal(idle.won, false, k)
    const sim = openLab(k)
    if (sim.kind === 'loss') {
      sim.peak = 3
      sim.aux = sim.recipe[2]
      sim.setAuto(true)
    }
    if (sim.kind === 'sort') {
      sim.x = sim.spec[3]
      sim.y = sim.spec[4]
      sim.touched = true
    }
    if (sim.kind === 'line') {
      const need = sim.spec[2]
      for (let n = 0; n < 10; n++) {
        const give = sim.slots.findIndex((v, i) => v > need[i])
        if (give < 0) break
        sim.transfer(
          give,
          sim.slots.findIndex((v, i) => v < need[i]),
        )
      }
      assert.equal(
        sim.slots.reduce((v, u) => v + u, 0),
        12,
      )
    }
    for (let i = 0; i < 260 && !sim.won; i++) sim.step()
    assert.equal(sim.won, true, k)
  }
})
test('学习率过大使验证损失反弹，回滚可救回。首研折扣不叠加，实操只影响技术完成后开工的训练', () => {
  const sim = new Trainer('warmup')
  sim.peak = 6
  sim.touched = true
  for (let i = 0; i < 22; i++) sim.step()
  assert.ok(sim.last.valid > 5)
  const best = sim.best
  sim.rewind()
  assert.equal(sim.tick, best)
  sim.peak = 3
  sim.setAuto(true)
  const projected = sim.projection()
  assert.equal(sim.tick, best)
  assert.equal(sim.won, false)
  while (!sim.over && !sim.won) sim.step()
  assert.ok(sim.won)
  assert.deepEqual(sim.points, projected.slice(0, sim.points.length))
  assert.ok(sim.points[best + 1].lr < sim.points[best + 25].lr)
  assert.ok(sim.last.lr < sim.peak)
  const s = season()
  const cost = () => G.research(s).find((a) => a.id === 'rd-warmup')!.cost!
  const before = cost()
  const draft = { route: 0, size: 1, tokens: 2, cards: 1 }
  const effective = T.effective(s, draft)
  assert.equal(collectLab(s, sim), true)
  assert.equal(collectLab(s, sim), false)
  assert.ok(Math.abs(cost() - before * 0.8) <= 1)
  assert.equal(T.practiceBonus(s, 0), 0)
  assert.ok(G.act(s, 'rd-warmup'))
  assert.ok(G.projectCommand(s, 'launch', draft))
  assert.equal(s.project?.trace?.effective, effective)
  nextMonth(s)
  assert.ok(G.studyFor(s, 'warmup')!.progress > 50)
  nextMonth(s)
  assert.equal(T.practiceBonus(s, 0), 3)
  assert.equal(s.project?.trace?.effective, effective)
  assert.ok(Math.abs(T.effective(s, draft) / effective - 1.03) < 1e-6)
  assert.equal(T.practiceBonus(s, 1), 0)
})
test('高频词按文档边界成对合并，允许撤销。重计算从最近的检查点开始', () => {
  const a = new TokenBench()
  a.join(0, 3)
  a.join(0, 4)
  assert.equal(a.saved, 4)
  a.undo()
  assert.equal(a.saved, 0)
  for (const i of [3, 0]) {
    a.join(0, i)
    a.join(0, i + 1)
  }
  a.join(3, 0)
  a.join(3, 1)
  a.join(5, 2)
  a.join(5, 3)
  assert.ok(a.won)
  const m = new MemoryBench()
  assert.equal(m.cost, 0)
  for (let i = 0; i < 10; i++) if (![1, 4, 6, 8].includes(i)) m.toggle(i)
  assert.equal(m.memory, 10)
  assert.equal(m.cost, 23)
  assert.deepEqual(m.replay[6], [2, 3])
  for (let i = 0; i < 10; i++) m.step()
  assert.ok(m.won)
})
