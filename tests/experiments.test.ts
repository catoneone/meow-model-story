import test from 'node:test'
import assert from 'node:assert/strict'
import { tech } from '../src/content.ts'
import { tiles } from '../src/cards.ts'
import { tree } from '../src/tree.ts'
import { puzzles } from '../src/practicals.ts'
import { judge, startTrial, playTrial, recordTrial, type Trial } from '../src/experiments.ts'
import { hasLab } from '../src/lab-sim.ts'
import { nextMonth } from './company.ts'
import { experiment } from '../src/experiment-view.ts'
import { season } from '../design/keepsake/season.ts'
import * as G from '../src/game.ts'
import { outcome } from '../src/fates.ts'

function solve(t: Trial) {
  const p = puzzles[t.key]
  const mark = (i: number) => playTrial(t, 'mark-' + i)
  if (p.mode === 'order') {
    for (let j = 1; j <= t.items.length; j++) mark(t.items.findIndex((x) => x.answer === j))
  } else if (p.mode === 'pair' || p.mode === 'bin') {
    t.items.forEach((x, i) => playTrial(t, 'mark-' + i + '-' + (x.answer ? 1 : 2)))
  } else if (p.mode === 'pick') {
    t.items.forEach((x, i) => {
      if (x.answer) mark(i)
    })
  } else if (p.mode === 'threshold') {
    for (let j = 0; j <= 100; j += 10) {
      playTrial(t, 'level-' + j)
      if (judge(t).pass) break
    }
  } else {
    for (let bits = 1; bits < 2 ** t.items.length; bits++) {
      t.marks.forEach((v, i) => {
        if (v !== ((bits >> i) & 1)) mark(i)
      })
      if (judge(t).pass) break
    }
  }
  playTrial(t, 'check')
}
test('96 张卡片逐一可玩，七类实验可操作、能通关、可重排', () => {
  const s = season()
  assert.deepEqual(new Set(tiles), new Set(Object.keys(puzzles)))
  assert.equal(tech.filter((t) => t.stage === 8).length, 18)
  assert.equal(new Set(Object.values(puzzles).map((p) => p.mode)).size, 7)
  for (const key of tiles) {
    const t = startTrial(key)
    assert.ok(!judge(t).pass, key)
    playTrial(t, 'check')
    assert.equal(t.won, false, key)
    if (hasLab(key)) {
      assert.ok(experiment(s, t).includes('data-lab="' + key + '"'))
      t.paper = true
    }
    const html = experiment(s, t)
    assert.ok(html.includes('try-check') && !html.includes('undefined'), key)
    solve(t)
    assert.equal(t.won, true, key)
    assert.ok(experiment(s, t).includes(puzzles[key].insight), key)
    playTrial(t, 'reset')
    assert.equal(t.won, false, key)
    solve(t)
    assert.equal(t.won, true, key)
  }
})
test('实验模式和正常科技树共用发现条件，隐藏科技无法提前试玩', () => {
  for (const s of [G.init(), season()]) {
    const visible = tiles.filter((k) => G.discovered(s, k)).sort()
    const map = tree(s, true)
    assert.deepEqual([...map.matchAll(/data-go="experiment-([^"]+)"/g)].map((m) => m[1]).sort(), visible)
  }
})
test('实验首次通过省首研经费，重玩、读档、跨月均不叠加，按实际推荐人数分配', () => {
  const s = season(),
    t = startTrial('calibrate')
  const price = (s: G.Game) => G.research(s).find((a) => a.id === 'rd-calibrate')!.cost!
  const normal = price(s)
  const prior = [s.ap, s.cash, s.used, ...s.life.labUsed]
  assert.equal(recordTrial(s, t), false)
  playTrial(t, 'level-70')
  playTrial(t, 'check')
  assert.ok(recordTrial(s, t))
  assert.equal(recordTrial(s, t), false)
  assert.deepEqual(prior, [s.ap, s.cash, s.used, ...s.life.labUsed])
  const loaded = G.hydrate(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(loaded.trials, ['calibrate'])
  assert.ok(Math.abs(price(loaded) - normal * 0.8) <= 1)
  const cost = price(loaded),
    money = loaded.cash
  assert.ok(G.act(loaded, 'rd-calibrate'))
  assert.equal(loaded.cash, money - cost)
  assert.equal(loaded.ap, s.ap)
  assert.equal(loaded.life.labUsed[1], s.life.labUsed[1] + G.studyLimits(s, 'calibrate').ref.n)
  assert.equal(price(loaded), cost)
  nextMonth(loaded)
  assert.equal(price(loaded), normal)
})
test('分配类实验接受对称最优解，超出预算的方案失败', () => {
  const t = startTrial('moe')
  solve(t)
  const swapped = { ...t, marks: t.marks.map((m) => 1 - m) }
  assert.equal(judge(swapped).pass, true)
  const pack = startTrial('pack')
  pack.items.forEach((_, i) => playTrial(pack, 'mark-' + i))
  assert.equal(judge(pack).pass, false)
})
test('早期对齐提供多个选择。后期的递归监督加多元偏好能补足多方监督', () => {
  const s = season()
  assert.ok(tech.filter((t) => t.stage === 8 && G.discovered(s, t.key)).length >= 5)
  assert.ok(!G.discovered(s, 'oversight'))
  s.tech.reward = s.tech.redteam = s.tech.oversight = 1
  assert.equal(outcome(s, 'share'), 'trophies')
  s.tech.consensus = 1
  assert.equal(outcome(s, 'share'), 'commons')
  assert.equal(outcome(s, 'control'), 'dominion')
})
