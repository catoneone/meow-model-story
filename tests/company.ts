import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import * as T from '../src/training.ts'
import { origins, contracts, regions } from '../src/content.ts'

// Existing companies from before named training runs. Use these for tests that
// isolate midgame rules and depend on the exact pre-existing balance or calendar.
export function existing(...args: Parameters<typeof G.init>) {
  const s = G.init(...args)
  s.model = 7
  s.rev = 1
  s.stats = [...origins[s.origin].stats]
  delete s.demo
  s.orders = contracts.slice(0, 3).map((c, id) => ({
    id,
    kind: id,
    need: [...c.need],
    price: Math.round((c.price * 3.2 * regions[s.region].quote) / 100) * 100,
    rep: c.rep,
    due: 3,
    work: 0,
    accepted: false,
  }))
  s.serial = 3
  return G.hydrate(s)
}
export function firstModel(s: G.Game) {
  assert.ok(G.projectCommand(s, 'launch', T.planFor(s)))
  G.settle(s)
  s.review = false
  if (s.event >= 0) assert.notEqual(G.decide(s, 1), undefined)
  assert.ok(G.projectCommand(s, 'publish', undefined, '小橘'))
  return s
}

import * as W from '../src/world.ts'
export function nextMonth(s: G.Game) {
  const date = s.turn
  G.settle(s)
  assert.equal(s.reports.at(-1)?.turn, date)
  assert.equal(s.review, true)
  s.review = false
  if (s.life.ready) W.afterHours(s, 0)
  if (s.event >= 0 && G.decide(s, 1) === undefined) G.decide(s, 0)
  assert.equal(s.event, -1)
}
