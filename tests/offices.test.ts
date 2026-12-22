import assert from 'node:assert/strict'
import test from 'node:test'
import { work, tickStaff, resetStaff } from '../src/workroom.ts'
import * as O from '../src/offices.ts'
import * as G from '../src/game.ts'
import * as T from '../src/training.ts'
import * as W from '../src/world.ts'

const setup = (region = 0) => G.init('猫猫智能', region, 1, 19)
test('搬迁立即收一次搬迁费，新址租金计入训练预算、财务预测和当月账单', () => {
  for (const region of [0, 1]) {
    const s = setup(region)
    const base = O.rent(s),
      budget = G.trainingBudget(s, T.planFor(s))!,
      reserve = G.reserveGoal(s),
      end = G.forecast(s).end
    const { cash, ap } = s,
      hardware = G.hardware(s)
    assert.equal(O.capacity(s), 8)
    assert.equal(O.rent(s, 1), 3 * base)
    assert.equal(G.act(s, 'move0'), undefined)
    assert.ok(G.act(s, 'move1'))
    assert.equal(s.ap, ap)
    const fee = base * 1.5
    assert.equal(s.cash, cash - fee)
    assert.equal(O.capacity(s), 20)
    assert.equal(T.scene(s), region ? 'sf-lab' : 'hz-lab')
    assert.equal(G.forecast(s).end, end - fee - 2 * base)
    assert.equal(G.trainingBudget(s, T.planFor(s))!.balance, budget.balance - fee - 2 * base * budget.months)
    assert.equal(G.reserveGoal(s), reserve + 12 * base)
    G.settle(s)
    assert.equal(s.cash, end - fee - 2 * base)
    assert.equal(s.lease.morale, 76)
    assert.deepEqual(
      s.reports[0].entries.map((e) => e.amount),
      [-fee, -G.payroll(s), -hardware, -base * 3],
    )
  }
})
test('搬迁受资金约束，日程排满仍可扩租和退回小屋', () => {
  const s = setup()
  const fee = O.rent(s, 2) / 2
  s.cash = fee - 1
  assert.equal(G.act(s, 'move2'), undefined)
  s.ap = 0
  s.cash = fee * 2
  assert.equal(s.lease.site, 0)
  assert.ok(G.act(s, 'move2'))
  assert.equal(O.capacity(s), 48)
  assert.ok(G.act(s, 'move0'))
  assert.equal(s.lease.site, 0)
  assert.equal(s.lease.morale, 70)
})
test('容量同时约束直接招聘、个人签约和退租', () => {
  const s = setup()
  for (const i of [5, 6]) W.join(s, W.pid(i))
  assert.equal(s.team.length, 6)
  const { cash, ap } = s
  assert.equal(G.act(s, 'sign-4-1'), undefined)
  assert.equal(s.cash, cash)
  assert.equal(s.ap, ap)
  assert.equal(s.team.length, 6)
  W.join(s, W.pid(8))
  assert.equal(O.moodTarget(s), 62)
  W.join(s, W.pid(9))
  assert.equal(O.moodTarget(s), 52)
  assert.equal(G.act(s, 'hire7'), undefined)
  assert.equal(G.act(s, 'sign-4-0'), undefined)
  W.join(s, 4)
  assert.equal(s.team.length, 8)
  assert.ok(G.act(s, 'move1'))
  assert.ok(G.act(s, 'sign-4-0'))
  assert.equal(s.team.length, 9)
  assert.equal(G.act(s, 'move0'), undefined)
  assert.equal(s.lease.site, 1)
})
test('士气影响邀约和员工心理健康，不改变同行研发', () => {
  const s = setup()
  const run = (morale: number) => {
    const t = structuredClone(s)
    t.lease.morale = morale
    t.life.roster[1].skills[3] = 65
    const chance = W.offerChance(t, t.life.roster[4])
    G.settle(t)
    return [chance, t.life.firms[1].points[0], t.life.roster[1].skills[3], t.lease.morale]
  }
  const [v, rival, health] = run(70)
  for (const [m, delta, after] of [
    [58, -1, 64],
    [80, 1, 74],
    [94, 2, 88],
  ]) {
    const [chance, ...rest] = run(m)
    assert.ok(m < 70 ? chance < v : chance > v)
    assert.deepEqual(rest, [rival, health + delta, after])
  }
})
test('旧存档按团队人数免费匹配办公室，之后只由玩家决定是否搬迁', () => {
  for (const [n, site] of [
    [4, 0],
    [8, 0],
    [9, 1],
    [20, 1],
    [21, 2],
  ]) {
    const s = setup()
    s.lease.site = 2
    for (let id = 4; id < n; id++) W.join(s, id)
    assert.equal(s.team.length, n)
    Reflect.deleteProperty(s, 'lease')
    const { cash, ap } = s
    G.hydrate(s)
    assert.equal(s.cash, cash)
    assert.equal(s.ap, ap)
    assert.deepEqual(s.lease, { site, morale: 70 })
    s.trained = 40
    s.done = 12
    G.hydrate(s)
    assert.equal(s.lease.site, site)
    assert.equal(T.scene(s), 'hz-' + ['loft', 'lab', 'hq'][site])
  }
})

test('点哪个空位就优先坐哪个，招聘和个人邀约都按员工编号入座', () => {
  const s = G.init('猫猫智能', 0, 1, 1)
  assert.deepEqual(
    O.floors(s).map((f) => [f.size, f.count]),
    [
      [4, 4],
      [4, 0],
    ],
  )
  assert.ok(G.act(s, 'hire4'))
  O.seatArrivals(s, s.team.slice(4), 7)
  assert.equal(O.currentFloor(s).name, '里间')
  assert.equal(W.getPerson(s, s.desks[7]).name, '姜宁')
  assert.ok(G.act(s, 'sign-4-2'))
  O.seatArrivals(s, s.team.slice(5), 6)
  assert.equal(W.getPerson(s, s.desks[6]).name, '方夏')
  assert.deepEqual(new Set(s.desks.filter((id) => id >= 0)), new Set(s.team))
  const saved = structuredClone(s.desks)
  G.hydrate(s)
  assert.deepEqual(s.desks, saved)
  assert.ok(G.act(s, 'move1'))
  assert.equal(s.floor, 0)
  assert.deepEqual(
    O.floors(s).map((f) => f.count),
    [6, 0, 0],
  )
  assert.deepEqual(s.desks.slice(0, 6), s.team)
})
test('员工被挖走只空出本人工位，其他员工原地保留，新员工补空', () => {
  const s = setup()
  for (const id of [4, 5, 6, 7]) W.join(s, id)
  const [, , , , , second, , fourth] = s.desks
  s.turn = 5
  s.life.offer = { from: 2, id: 4, followers: [6] }
  W.finishOffer(s)
  assert.deepEqual(s.desks, [0, 1, 2, 3, -1, second, -1, fourth])
  W.join(s, 22)
  assert.deepEqual(s.desks, [0, 1, 2, 3, W.sid(22), second, -1, fourth])
})
test('读档恢复工位，修复重复和失效编号，48 人分区仍能逐个找到', () => {
  const s = setup(1)
  assert.ok(G.act(s, 'move2'))
  for (let i = 4; i < 48; i++) W.join(s, i)
  Reflect.deleteProperty(s, 'desks')
  G.hydrate(s)
  assert.deepEqual(s.desks, s.team)
  s.desks[4] = s.desks[5]
  s.desks[9] = 9999
  s.floor = 999
  G.hydrate(s)
  assert.equal(O.currentFloor(s).index, 0)
  assert.deepEqual(
    O.floors(s).map((f) => f.count),
    [8, 8, 8, 8, 8, 8],
  )
  assert.deepEqual(new Set(s.desks), new Set(s.team))
  s.desks.forEach((member, desk) => {
    O.followDesk(s, desk)
    const floor = O.currentFloor(s)
    assert.equal(floor.members[desk - floor.start], member)
  })
})

test('同一工位的工作内容随项目、集群和带队状态更新', () => {
  const s = setup()
  W.join(s, 5)
  W.join(s, 6)
  const model = W.sid(5),
    infra = W.sid(6)
  const old = work(s, model)
  assert.ok(G.projectCommand(s, 'launch', T.planFor(s)))
  assert.notEqual(work(s, model), old)
  assert.match(work(s, infra), /训练集群/)
  s.life.damage = true
  assert.match(work(s, infra), /抢修/)
  s.life.leaders[0] = 5
  assert.match(work(s, model), /组里/)
  assert.deepEqual(s.desks.slice(4, 6), [model, infra])
})

test('连续招到前排空位时，拿手机、休息、收起手机依次播放，同事错峰休息', () => {
  resetStaff()
  const cel = (id: number) => ({ dataset: { pid: String(id), frame: '0', action: 'work' } })
  const first = cel(5),
    later = cel(4)
  const visible = [first]
  const room = { querySelectorAll: () => visible } as unknown as Element
  const actions: string[][] = [[], []]
  for (let step = 0; step < 620; step++) {
    if (step === 10) visible.unshift(later)
    tickStaff(room, 55)
    assert.ok(visible.filter((el) => el.dataset.action === 'break').length <= 1)
    for (const [i, el] of [first, later].entries()) {
      const frame = el.dataset.frame
      if (el.dataset.action === 'break' && actions[i].at(-1) !== frame) actions[i].push(frame)
    }
  }
  assert.deepEqual(actions, [
    ['2', '3', '2'],
    ['2', '3', '2'],
  ])
  resetStaff()
})
