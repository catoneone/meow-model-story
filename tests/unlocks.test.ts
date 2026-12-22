import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.ts'
import * as T from '../src/training.ts'
import * as W from '../src/world.ts'
import { assist } from '../src/departments.ts'
import {
  freshTutorial,
  progress,
  need,
  allFeatures,
  calendarStep,
  firstCards,
  firstCrew,
  firstDraft,
  cardDay,
  firstStudy,
} from '../src/tutorial.ts'

test('every founder starts with training and can reach the first customer', () => {
  for (const region of [0, 1])
    for (let origin = 0; origin < 4; origin++) {
      const s = G.init('猫', region, origin, 19)
      s.tutorial = freshTutorial()
      const check = (open: string[], locked: string[]) => {
        progress(s)
        for (const go of open) assert.equal(need(s, go), '', go)
        for (const go of locked) assert.ok(need(s, go), go)
      }
      check(
        ['train', 'screen', 'help', 'sky', 'cat'],
        [
          'calendar',
          'settle',
          'hire',
          'rank-lab',
          'rent',
          'whiteboard',
          'tree',
          'orders',
          'finance',
          'api',
          'stafftime',
          'recruit-4',
        ],
      )
      assert.ok(G.projectCommand(s, 'launch', { ...T.planFor(s), size: 1, tokens: 20, cards: 2, people: 1 }))
      check(['rent', 'settle', 'calendar'], ['hire', 'finance', 'rank', 'orders', 'rd'])
      assert.ok(W.schedule(s, 2, 1))
      check(['rd', 'tree'], ['hire', 'orders'])
      assert.ok(W.schedule(s, 2, -1))
      check(['rd'], ['hire'])
      G.settle(s)
      s.review = false
      if (s.event !== -1) G.decide(s, 0)
      check(['finance', 'vc-1', 'hire', 'race', 'circle'], ['orders', 'api', 'rank'])
      assert.ok(G.projectCommand(s, 'archive', undefined, '喵喵'))
      check(['rank', 'rank-lab-1'], ['orders', 'api'])
      assert.ok(G.projectCommand(s, 'equip-1'))
      check(['orders'], ['api'])
      assert.ok(G.act(s, 'showcase'))
      check(['api'], [])
      assert.deepEqual(new Set(s.tutorial.open), new Set(allFeatures))
    }
})
test('legacy companies keep every shortcut, emergency cash unlocks early and stays open', () => {
  const s = G.init()
  progress(s)
  assert.deepEqual(s.tutorial?.open, allFeatures)
  s.tutorial = freshTutorial()
  s.cash = 10
  progress(s)
  assert.equal(need(s, 'finance'), '')
  s.cash = 5000000
  progress(s)
  assert.equal(need(s, 'investors'), '')
  assert.ok(need(s, 'rd'))
})

test('a guided first month uses the recurring calendar, including a real evening and lasting research support', () => {
  for (const region of [0, 1])
    for (const origin of [0, 1, 2, 3]) {
      const s = G.init('猫', region, origin, 19)
      s.coaching = true
      s.tutorial = freshTutorial()
      s.gpu = 2
      assert.ok(
        G.projectCommand(s, 'launch', {
          ...T.planFor(s),
          size: 1,
          tokens: 20,
          cards: firstCards(1, s.gpu),
          people: firstCrew(s),
        }),
      )
      const check = (step?: string) => {
        progress(s)
        assert.equal(calendarStep(s), step)
        for (const cmd of ['settle', 'commit']) assert.equal(!!need(s, cmd), !!step)
      }
      check('research')
      assert.equal(need(s, 'rd'), '')
      const start = G.studyEstimate(s, 'data', firstDraft)
      assert.equal(start.next, 0)
      assert.equal(start.months, Infinity)
      const preview = G.studyEstimate(s, 'data', { ...firstDraft, staff: 1 })
      assert.equal(preview.months, 3)
      const chosen = firstStudy
      assert.deepEqual(chosen, { staff: 1, hours: 15 * cardDay })
      const adjusted = G.studyEstimate(s, 'data', chosen)
      assert.ok(adjusted.next > preview.next)
      assert.equal(adjusted.months, 2)
      assert.ok(G.act(s, 'rd-data', chosen))
      check('support')
      const job = s.studies![0]
      const { base, boost } = G.supportPreview(s, job)
      assert.equal(base, adjusted.next)
      assert.ok(base < 100)
      assert.equal(boost, 100)
      assert.equal(G.projection(s, job).next, base)
      assert.ok(assist(s, 1, 1))
      assert.equal(G.projection(s, job).next, boost)
      assert.equal(G.projection(s, job).months, 1)
      assert.equal(job.progress, 0)
      check('coffee')
      assert.ok(W.schedule(s, 0, 1))
      check('date')
      assert.ok(W.schedule(s, 1, 1))
      check('finish-date')
      assert.ok(W.schedule(s, 1, 1))
      check('exercise')
      assert.ok(W.schedule(s, 2, 1))
      check()
      assert.equal(s.ap, 3)
      assert.equal(W.timeUsed(s), 1)
      assert.ok(W.schedule(s, 1, -1))
      check('finish-date')
      assert.ok(W.schedule(s, 1, 1))
      check()
      const hp = W.energyAfter(s)
      G.settle(s)
      assert.ok(s.tech.data)
      assert.equal(G.studyFor(s, 'data'), undefined)
      assert.ok(!s.life.assist?.[1])
      assert.equal(s.life.hp, hp)
      assert.equal(s.life.ready, true)
      assert.equal(s.contacts![2].trust, 0)
      s.review = false
      assert.ok(W.afterHours(s, 0))
      assert.equal(s.life.tales, 1)
      assert.deepEqual(s.life.plan, [0, 0, 0])
      check()
    }
})
test('old unspent first-month reservations return exactly once without erasing regular plans', () => {
  const s = G.init()
  W.schedule(s, 0, 1)
  const saved = G.hydrate({ ...s, ap: 1, kickoff: [0, 1, 2] } as G.Game)
  assert.equal(saved.ap, 7)
  assert.ok(!('kickoff' in saved))
  assert.deepEqual(saved.life.plan, [1, 0, 0])
  assert.equal(G.hydrate(saved).ap, 7)
})
