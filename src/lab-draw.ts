import { tr } from './locale/index.ts'
import { goal, maxSteps, type Trainer, type Sorter, type Pipeline, type Laboratory } from './lab-sim.ts'

type C = CanvasRenderingContext2D
const mint = '#66edce',
  peach = '#ffc878',
  violet = '#b59afe',
  red = '#ff887d',
  muted = '#a8adc7',
  grid = '#c2c4ff20'
const round = (v: number) => Math.round(v) + 0.5
function rule(c: C, x: number, y: number, a: number, b: number, color = grid, dash: number[] = []) {
  c.beginPath()
  c.strokeStyle = color
  c.lineWidth = 1
  c.setLineDash(dash)
  c.moveTo(round(x), round(y))
  c.lineTo(round(a), round(b))
  c.stroke()
  c.setLineDash([])
}
function text(
  c: C,
  t: string,
  x: number,
  y: number,
  color = muted,
  align: CanvasTextAlign = 'left',
  size = 11,
) {
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.font = '600 ' + size + 'px Nunito,"Noto Sans SC Variable","Microsoft YaHei UI",sans-serif'
  c.fillText(tr(t), x, y)
}
function dot(c: C, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.fillStyle = color
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fill()
}
export const frame = (w: number, h: number) => ({ x: 34, y: 12, w: w - 53, h: h - 37 })
function plot(c: C, w: number, h: number, sim: Trainer, hover: number) {
  const f = frame(w, h)
  const ax = (v: number) => f.x + (f.w * v) / maxSteps
  const ay = (v: number) => f.y + (f.h - 32) * (1 - Math.min(1, v / 5.2))
  const bottom = ay(0) + 32
  const by = (v: number) => bottom - Math.min(1, v / 7) * 27
  for (let n = 0; n <= maxSteps; n += w < 490 ? 60 : 30) {
    rule(c, ax(n), f.y, ax(n), bottom)
    text(c, '' + n, ax(n), bottom + 13, muted, 'center')
  }
  for (let n = 0; n <= 5; n++) {
    rule(c, f.x, ay(n), f.x + f.w, ay(n))
    text(c, '' + n, 21, ay(n), muted, 'right')
  }
  text(c, 'LR', 23, by(3.5), violet, 'right', 10)
  c.fillStyle = '#3fe8ae14'
  c.fillRect(f.x, ay(goal), f.w, ay(0) - ay(goal))
  rule(c, f.x, ay(goal), f.x + f.w, ay(goal), '#71e4be90', [5, 5])
  text(c, '≤ ' + goal, ax(maxSteps) - 3, ay(goal) - 10, mint, 'right')
  if (sim.auto && sim.tick < maxSteps) {
    const from = sim.start,
      ramp = sim.key === 'warmup' ? sim.aux : 18
    const x1 = ax(from),
      x2 = ax(Math.min(from + ramp, maxSteps))
    c.fillStyle = '#c89afe0c'
    c.fillRect(x1, f.y, x2 - x1, f.h)
    rule(c, x2, f.y, x2, bottom, '#c99aff67', [3, 3])
  }
  if (sim.tick < maxSteps - 2 && !sim.won) {
    const future = sim.projection()
    c.setLineDash([4, 5])
    c.lineWidth = 1.35
    for (const key of ['valid', 'lr'] as const) {
      c.beginPath()
      const y = key === 'valid' ? ay : by
      c.strokeStyle = key === 'valid' ? peach + '9c' : violet + 'a8'
      for (let i = sim.tick; i <= maxSteps; i += 2) c.lineTo(ax(i), y(future[i][key]))
      c.stroke()
    }
    c.setLineDash([])
    if (sim.tick < maxSteps - 50) text(c, '虚线 · 预估', ax(maxSteps) - 4, ay(4.6), muted, 'right', 10)
  }
  function series(key: 'train' | 'valid' | 'lr', color: string) {
    const y = key === 'lr' ? by : ay
    c.beginPath()
    for (let i = 0; i < sim.points.length; i++) c.lineTo(ax(i), y(sim.points[i][key]))
    c.lineWidth = key === 'lr' ? 1.65 : 2.05
    c.lineJoin = 'round'
    c.strokeStyle = color
    c.stroke()
    if (key === 'lr' || key === 'train') {
      c.lineTo(ax(sim.tick), y(0))
      c.lineTo(f.x, y(0))
      const grad = c.createLinearGradient(0, key === 'lr' ? by(7) : f.y, 0, y(0))
      grad.addColorStop(0, color + (key === 'lr' ? '73' : '45'))
      grad.addColorStop(1, color + '04')
      c.fillStyle = grad
      c.fill()
    }
    dot(c, ax(sim.tick), y(sim.last[key]), 6.5, color + '30')
    dot(c, ax(sim.tick), y(sim.last[key]), 3.2, color)
  }
  rule(c, ax(sim.tick), f.y, ax(sim.tick), bottom, '#ffffff3a', [2, 4])
  series('train', mint)
  series('valid', peach)
  series('lr', violet)
  if (hover >= f.x && hover <= ax(sim.tick) + 2) {
    const n = Math.min(sim.tick, Math.round(((hover - f.x) * maxSteps) / f.w))
    const p = sim.points[n]
    rule(c, ax(n), f.y, ax(n), bottom, '#e6e4f9ab')
    dot(c, ax(n), ay(p.train), 3, mint)
    dot(c, ax(n), ay(p.valid), 3, peach)
    const x = ax(n) + (ax(n) + 128 > w ? -126 : 9)
    c.fillStyle = '#0d1128f5'
    c.beginPath()
    c.roundRect(x, 10, 116, 85, 7)
    c.fill()
    text(c, 'STEP   ' + n, x + 10, 23, '#fff')
    text(c, '训练    ' + p.train.toFixed(3), x + 10, 43, mint)
    text(c, '验证    ' + p.valid.toFixed(3), x + 10, 62, peach)
    text(c, 'LR    ' + sim.display(p.lr), x + 10, 81, violet)
  }
}
function field(c: C, w: number, h: number, sim: Sorter) {
  const f = frame(w, h)
  const ax = (v: number) => f.x + (f.w * v) / 100
  const ay = (v: number) => f.y + (f.h * (100 - v)) / 100
  for (let i = 0; i <= 100; i += 20) {
    rule(c, ax(i), f.y, ax(i), ay(0))
    rule(c, f.x, ay(i), ax(100), ay(i))
    text(c, i + '', ax(i), ay(0) + 13, muted, 'center')
    text(c, i + '', 25, ay(i), muted, 'right')
  }
  const x = ax(sim.x),
    y = ay(sim.y)
  c.fillStyle = '#43daa522'
  c.fillRect(f.x, f.y, x - f.x, y - f.y)
  rule(c, x, f.y, x, ay(0), mint, [4, 3])
  rule(c, f.x, y, ax(100), y, mint, [4, 3])
  for (const point of sim.samples) {
    const show = sim.included(point)
    const a = ax(point.x),
      b = ay(point.y)
    const r = (w < 440 ? 3 : 4) + (point.id > sim.samples[sim.samples.length - 1].id - 2 ? 1 : 0)
    if (point.good) {
      dot(c, a, b, r, show ? mint : peach)
      if (!show) dot(c, a, b, r - 1.4, '#22243d')
    } else {
      const color = show ? red : '#9f9ab2'
      c.lineWidth = show ? 2.4 : 1.4
      c.strokeStyle = color
      c.beginPath()
      c.moveTo(a - r, b - r)
      c.lineTo(a + r, b + r)
      c.moveTo(a - r, b + r)
      c.lineTo(a + r, b - r)
      c.stroke()
    }
  }
  dot(c, x, y, 14, '#6cfbda48')
  dot(c, x, y, 8, mint)
  dot(c, x, y, 4, '#1c3444')
}
function belt(c: C, w: number, h: number, sim: Pipeline, phase: number, selected: number) {
  const col = w / 3
  const names = sim.spec[1].split(' ')
  for (let i = 0; i < 3; i++) {
    const mid = col * (i + 0.5)
    const need = sim.spec[2][i],
      have = sim.slots[i]
    const color = have < need ? red : have === need ? mint : peach
    const width = Math.min(139, col * 0.65)
    const left = mid - width / 2
    if (i !== 2) {
      const to = mid + col - width / 2
      const right = left + width
      const cy = h / 2
      rule(c, right, cy + 9, to, cy + 9)
      rule(c, right, cy - 9, to, cy - 9)
      for (let j = 0; j < 6; j++) {
        c.fillStyle = j < sim.waiting[i + 1] ? peach : '#ffffff19'
        const spacing = (to - right) / 7
        c.fillRect(to - (j + 1) * spacing - spacing * 0.27, cy - 5, spacing * 0.54, 10)
      }
      if (sim.moved[i]) {
        dot(c, right + (to - right) * phase, cy, 3, mint)
      }
      text(c, String(sim.waiting[i + 1]) + '/6', (right + to) / 2, cy + 24, muted, 'center')
    }
    text(c, names[i], mid, 16, '#fff3df', 'center', w < 430 ? 12 : 14)
    c.beginPath()
    c.roundRect(left, 35, width, h - 76, 8)
    c.fillStyle = i === selected ? '#4b4164' : '#11192e'
    c.fill()
    c.lineWidth = i === selected ? 2 : 1
    c.strokeStyle = i === selected ? violet : color + '80'
    c.stroke()
    const slots = Math.max(need, have)
    const stride = Math.min(14, (h - 89) / slots)
    for (let j = 0; j < slots; j++) {
      const y = h / 2 + (j - (slots - 1) / 2) * stride - 3
      const a = width - 16
      c.fillStyle = j < have ? color + '52' : '#dc636128'
      c.fillRect(left + 8, y - stride * 0.35, a, stride * 0.7)
      if (j < have) {
        c.fillStyle = color
        c.fillRect(left + 12, y - 1.8, 3.6, 3.6)
        if (sim.moved[i] || sim.work[i])
          c.fillRect(left + 22, y - 1, Math.max(0, (a - 20) * ((phase + 0.1 * j) % 1)), 2)
      }
    }
    text(c, have < need ? '积压' : have > need ? '富余' : '平衡', mid, h - 20, color, 'center', 12)
  }
}
export function paint(
  canvas: HTMLCanvasElement,
  sim: Laboratory,
  hover: number,
  phase: number,
  selected: number,
) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  const dpr = Math.min(3, devicePixelRatio || 1)
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  const c = canvas.getContext('2d')!
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  if (sim.kind === 'loss') plot(c, w, h, sim, hover)
  if (sim.kind === 'sort') field(c, w, h, sim)
  if (sim.kind === 'line') belt(c, w, h, sim, phase, selected)
}
