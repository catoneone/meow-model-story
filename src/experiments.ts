import { puzzles, type Puzzle } from './practicals.ts'
import type { Game } from './game.ts'
export type Trial = {
  paper?: boolean
  key: string
  items: Puzzle['items']
  marks: number[]
  threshold: number
  checked: boolean
  won: boolean
  attempt: number
  hint: boolean
}

export function startTrial(key: string, attempt = 0): Trial {
  const p = puzzles[key]
  let seed = key.split('').reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0), 123 + attempt)
  function draw(n: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * n)
  }
  const items = p.items.map((x) => ({ ...x }))
  if (p.mode === 'threshold') items.sort((a, b) => a.weight! - b.weight!)
  else {
    for (let i = items.length - 1; i > 0; i--) {
      const j = draw(i + 1)
      ;[items[i], items[j]] = [items[j], items[i]]
    }
    if (p.mode === 'order' && items.every((x, i) => x.answer === i + 1)) items.reverse()
    if (p.mode === 'pair') {
      const pos = draw(items.length)
      for (const [i, it] of items.entries())
        if (i === pos || (i !== (pos + 1) % items.length && draw(2))) {
          it.pair = [...it.pair!].reverse()
          it.answer = 0
        }
    }
  }
  return {
    key,
    items,
    marks: items.map(() => 0),
    threshold: 50,
    checked: false,
    won: false,
    attempt,
    hint: false,
  }
}
export function judge(t: Trial) {
  const p = puzzles[t.key]
  const { items, marks } = t
  const sum = marks.filter(Boolean).length
  const errors = items.map((it, i) =>
    p.mode === 'pick'
      ? marks[i] !== it.answer
      : marks[i] !== (p.mode === 'order' ? it.answer : it.answer ? 1 : 2),
  )
  const passed = errors.filter((wrong) => !wrong).length
  if (p.mode === 'threshold') {
    const loss = (level: number) => {
      const fp = items.filter((it) => it.weight! >= level && !it.answer).length
      const fn = items.filter((it) => it.weight! < level && it.answer).length
      return { fp, fn, points: fp * Math.max(1, p.penalty!) + fn * Math.max(1, 1 / p.penalty!) }
    }
    const { fp, fn, points } = loss(t.threshold)
    const target = Math.min(...Array.from({ length: 11 }, (_, i) => loss(i * 10).points))
    return {
      pass: points === target,
      ready: true,
      target,
      points,
      fp,
      fn,
      errors: [],
      feedback: '损失 ' + points + ' 分，最少可以只扣 ' + target + ' 分。',
    }
  }
  if (p.mode === 'balance' || p.mode === 'pack') {
    const left = items.reduce((n, x, i) => n + x.weight! * Number(!!marks[i]), 0)
    const right = items.reduce((n, x, i) => n + x.weight! * Number(!marks[i]), 0)
    const value = items.reduce((n, x, i) => n + (x.value ?? 0) * Number(!!marks[i]), 0)
    const balanced = p.mode === 'balance'
    let target = 0
    for (let mask = 0; mask < 1 << items.length; mask++) {
      let w = 0,
        v = 0
      for (let i = 0; i < items.length; i++)
        if ((mask >> i) & 1) {
          w += items[i].weight!
          v += items[i].value ?? 0
        }
      if (balanced) target = Math.max(target, Math.min(w, left + right - w))
      else if (w <= p.limit!) target = Math.max(target, v)
    }
    const points = balanced ? Math.min(left, right) : value
    const allowed = balanced || left <= p.limit!
    return {
      pass: points === target && allowed,
      ready: !!sum,
      points,
      target,
      left,
      right,
      errors: [],
      feedback: balanced
        ? '当前负载差 ' + Math.abs(left - right) + '，最小差值 ' + (left + right - target * 2) + '。'
        : allowed
          ? '当前收益 ' + value + '，最高可以达到 ' + target + '。'
          : '超出预算 ' + (left - p.limit!) + '，先腾出一些空间。',
    }
  }
  return {
    pass: passed === items.length,
    ready: p.mode === 'pick' || sum === items.length,
    points: passed,
    target: items.length,
    errors,
    feedback: passed + ' / ' + items.length + ' 正确。再看看标红的位置。',
  }
}
export function playTrial(t: Trial, move: string) {
  if (move === 'reset') {
    Object.assign(t, startTrial(t.key, t.attempt + 1))
    return
  }
  if (t.won) return
  if (move === 'hint') {
    t.hint = !t.hint
    return
  }
  if (move === 'check') {
    const r = judge(t)
    if (r.ready) {
      t.checked = true
      t.won = r.pass
    }
    return
  }
  const p = puzzles[t.key]
  const [op, num, value] = move.split('-')
  const n = Number(num)
  if (op === 'level' && p.mode === 'threshold' && n >= 0 && n <= 100 && n % 10 === 0) t.threshold = n
  else if (op === 'mark' && t.items[n] && p.mode !== 'threshold') {
    if (p.mode === 'order') {
      const prev = t.marks[n]
      if (prev) t.marks = t.marks.map((m) => (m === prev ? 0 : m > prev ? m - 1 : m))
      else t.marks[n] = Math.max(...t.marks) + 1
    } else if (p.mode === 'bin' || p.mode === 'pair') {
      if (value === '1' || value === '2') t.marks[n] = +value
    } else t.marks[n] = 1 - t.marks[n]
  } else return
  t.checked = false
}
// Only completion is persisted. Replays can never multiply the discount.
export function recordTrial(s: Game, t: Trial) {
  if (!t.won || !judge(t).pass || s.trials?.includes(t.key)) return false
  ;(s.trials ??= []).push(t.key)
  return true
}
