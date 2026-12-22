import * as G from '../../src/game.ts'
import * as W from '../../src/world.ts'
import * as T from '../../src/training.ts'

export const samplePage = (query: URLSearchParams) => {
  const page = query.get('sample') ?? ''
  if (page === 'small') return 'rank-vs-a5-a4-0'
  if (page === 'frontier') return 'rank-lab-4'
  return [
    'goal',
    'experiment-checkpoint',
    'experiment-tokenizer',
    'experiment-refuse',
    'experiment-warmup',
    'experiment-audit',
    'experiment-filter',
    'experiment-mix',
    'experiment-textbook',
    'experiment-agent',
    'experiment-batch',
    'experiment-calibrate',
    'experiment-pack',
    'experiment-sft',
    'experiment-prefer',
    'experiment-data',
    'experiment-mesh',
    'rank',
    'rank-lab',
    'rank-vs',
    'orders',
    'rd',
    'tree',
    'history',
    'scraps',
    'calendar',
    'hire',
    'rent',
    'race',
    'circle',
  ].includes(page)
    ? page
    : ''
}
// A reproducible run using ordinary game commands, confined to the temporary preview.
export function season() {
  const s = G.init('喵算智能', 0, 3, 202212)
  const names = ['橘子 · 初代', '橘子 · 程序员', '橘子 · 理科生']
  const work = [
    'data rights',
    'sft sdk',
    'pilot eval',
    'repo checkpoint',
    'filter quant',
    'ocr runner',
    'lora rag',
    'tokenizer math',
    'bf16 pack',
    'feedback',
    'zero context',
    'paged agent',
    'mix',
    '',
    '',
  ]
  for (const projects of work) {
    if (s.project?.finished) G.projectCommand(s, 'publish', undefined, names[s.archive.length])
    for (const key of projects.split(' ').filter(Boolean)) G.act(s, 'rd-' + key)
    if (!s.project && s.archive.length < names.length) {
      const n = s.archive.length
      G.projectCommand(s, 'launch', { ...T.planFor(s, n ? 4 : 0), focus: [0, 2, 4][n] })
    }
    if (s.turn <= 8) W.schedule(s, 1, 1)
    if (s.turn % 2 === 0) W.schedule(s, 2, 1)
    G.settle(s)
    s.review = false
    if (s.life.ready) W.afterHours(s, 0)
    // Leave the public release decision to the player and compare recipes without the data bonus.
    if (s.event >= 0) {
      const choice = G.currentEvent(s).choices[0]?.flag === 'open' ? 1 : 0
      if (G.decide(s, choice) === undefined) G.decide(s, 1 - choice)
    }
  }
  // One published baseline, with the newer versions awaiting the player's decisions.
  G.act(s, 'test-1-all')
  for (const key of ['mmlu', 'code', 'math', 'chat', 'long', 'ifeval', 'gpqa']) G.act(s, 'share-1-' + key)
  G.act(s, 'test-2-code')
  G.act(s, 'test-3-gpqa')
  return s
}

import { turnOf } from '../../src/history.ts'

// Optional comparison scenarios start with a funded lab. All weights and scores
// below use the same training, billing, archiving and evaluation as a normal game.
export function showcase(frontier = false) {
  const s = season()
  s.turn = turnOf('2025-01')
  s.gpu = frontier ? 8192 : 512
  // The comparison lab chose this hardware voluntarily.
  s.chip = '昇腾 910C'
  s.levels = [3, 3, 4]
  s.cash = frontier ? 500_000_000 : 90_000_000
  s.tech.corpus = 1
  const launch = (name: string, p: T.Plan) => {
    if (!G.projectCommand(s, 'launch', p)) throw Error(T.reason(s, p))
    for (let n = 0; n < 12 && !s.project?.finished; n++) {
      G.settle(s)
      s.review = false
      if (s.life.ready) W.afterHours(s, 0)
      if (s.event >= 0 && G.decide(s, 0) === undefined) G.decide(s, 1)
    }
    if (!G.projectCommand(s, 'publish', undefined, name)) throw Error('试验模型未完成')
  }
  if (!frontier) {
    G.act(s, 'test-3-all')
    launch('橘子 · 通识', { size: 3, route: 0, tokens: 1000, cards: 128 })
    G.act(s, 'test-4-all')
  }
  for (const key of 'textbook diversity verify audit synth decontam warmup mesh balance moe overlap flash base rope gqa mid rl grpo transfer distill trace'.split(
    ' ',
  ))
    s.tech[key] = 1
  s.packs = 2
  if (frontier) launch('天穹 · 671B', { size: 671, activated: 37, route: 0, tokens: 14800, cards: 4096 })
  else {
    launch('橘子 · 精读', { size: 3, route: 0, tokens: 1000, cards: 128 })
    G.act(s, 'test-5-all')
    launch('橘子 · 博览', { size: 3, route: 0, tokens: 18000, cards: 384 })
    G.act(s, 'test-6-all')
  }
  return s
}

// A staffed endgame lab for trying allocations above and below the recommendation.
export function largeLab() {
  const s = showcase(true)
  s.tech.loop = s.tech.swarm = s.tech.autolab = 1
  s.cash = 900_000_000
  if (!G.projectCommand(s, 'launch', { ...T.examples[5], cards: 8192 })) throw Error('无法启动万亿参数样机')
  for (let i = 0; i < 12 && !s.project?.finished; i++) {
    G.settle(s)
    s.review = false
    if (s.life.ready) W.afterHours(s, 0)
    if (s.event >= 0 && G.decide(s, 0) === undefined) G.decide(s, 1)
  }
  if (!G.projectCommand(s, 'publish', undefined, '天穹 · 1T')) throw Error('万亿参数样机未完成')
  for (const key of ['move2', 'hr', 'expandHQ', 'expandHQ', 'expandHQ']) G.act(s, key)
  W.join(s, 4)
  for (const p of s.life.roster) {
    if (p.id < 13 || p.firm === 0 || G.members(s, W.deptFor[p.field]).length >= [140, 20, 20][p.field])
      continue
    W.join(s, p.id, true)
  }
  G.act(s, 'coach-4-0')
  if (!G.act(s, 'rd-rsi')) throw Error('RSI 项目未启动')
  return s
}
