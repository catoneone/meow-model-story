import { benchBody, isBench, openBench, startBench } from './benches.ts'
import { type Game } from './game.ts'
import { tech } from './content.ts'
import { gem } from './sprites.ts'
import { tiles } from './cards.ts'
import { openLab, collectLab, maxSteps, goal, type Laboratory } from './lab-sim.ts'
import { frame, paint } from './lab-draw.ts'

const benefits: Record<string, string> = {
  warmup: '预训练有效数据 +3%',
  filter: '预训练与续训有效数据 +2%',
  replay: '续训有效数据 +3%',
  distill: '蒸馏有效数据 +3%',
  grpo: '强化学习有效数据 +3%',
  sft: '指令微调有效数据 +3%',
  pipeline: '16 卡以上训练吞吐 +3%',
}
const control = (code: string, txt: string) => `<button type="button" data-sim="${code}">${txt}</button>`
const readout = (name: string) => `<output data-read="${name}"></output>`
function dial(code: string, label: string, lo = 0, hi = 100, step = 1) {
  return `<label class="lab-dial"><span>${label} ${readout(code)}</span><input aria-label="${label}" type="range" min="${lo}" max="${hi}" step="${step}" data-knob="${code}"></label>`
}
function controls(sim: Laboratory) {
  if (sim.kind === 'sort') return dial('x', sim.spec[1] + ' 上限') + dial('y', sim.spec[2] + ' 下限')
  if (sim.kind === 'loss') {
    const [min, max, step] =
      sim.key === 'warmup'
        ? [5, 80, 5]
        : sim.key === 'grpo'
          ? [2, 32, 2]
          : sim.key === 'lora'
            ? [4, 64, 4]
            : [0, 100, 5]
    return dial('rate', '学习率', 0.05, 7, 0.05) + dial('aux', sim.recipe[1], min, max, step)
  }
  return sim.spec[1]
    .split(' ')
    .map(
      (name, i) =>
        `<button type="button" data-sim="slot${i}" aria-label="${name}，选择调度"><span>${name}</span><b>${readout('slot' + i)} ${sim.spec[3]}</b></button>`,
    )
    .join('')
}
export function labView(s: Game, key: string) {
  const title = tech.find((t) => t.key === key)!.name
  const passed = s.trials?.includes(key)
  const paid = !!s.tech[key] || s.studies?.some((job) => job.key === key)
  const wrap = (
    kind: string,
    name: string,
    inside: string,
  ) => `<section class="xp-game lab-game lab-${kind}" data-lab="${key}">
    <header class="xp-head">${gem(tiles.indexOf(key))}<div><small>${title}</small><h3>${name}</h3></div>
    <b data-badge>${passed ? '✓ 研发 +' + (s.labScores?.[key] ?? (s.practiced?.includes(key) ? 40 : 25)) + '%' : paid ? '研发加速 35–60%' : '首研 −20%　研发加速 35–60%'}</b></header>
    <div class="xp-body">${inside}</div>
    <footer><button class="basic" data-go="tree">科技树</button><button class="xp-help" data-go="paper-${key}">纸上推演</button><button class="primary" data-go="node-${key}">回到技术卡</button></footer>
  </section>`
  if (isBench(key)) {
    const board = openBench(key)
    return wrap(key, board.title, benchBody(board))
  }
  const sim = openLab(key)
  const objective =
    sim.kind === 'loss'
      ? `验证 Loss ≤ ${goal}，保持 15 步`
      : sim.kind === 'sort'
        ? '纯度 ≥ 95%，召回 ≥ 90%'
        : '平衡三段负载，吞吐跑满 10 拍'
  const stats =
    sim.kind === 'loss'
      ? ['训练', '验证', '学习率']
      : sim.kind === 'sort'
        ? ['纯度', '召回', '误收']
        : ['吞吐', '排队', '积压点']
  const hint =
    sim.kind === 'loss'
      ? '拖动滑杆，观察两条曲线。'
      : sim.kind === 'sort'
        ? `拖动十字，框住圆点，避开叉号。`
        : '先点富余的一段，再点积压的一段。'
  return wrap(
    sim.kind,
    sim.title,
    `
      <div class="lab-mission"><b>${objective}</b><span>${readout('progress')}<i><i data-progress></i></i></span></div>
      <div class="lab-scope">
        <div class="lab-legend">${stats.map((t, i) => `<div>${t} ${readout('m' + i)}</div>`).join('')}<span>${readout('time')}</span></div>
        <canvas tabindex="0" role="img" aria-label="${objective}。${hint}"></canvas>
        <div class="lab-tools">${control('pause', 'Ⅱ  暂停')}${control('speed', '1×')}${sim.kind === 'loss' ? control('undo', '回滚低点') : ''}${control('reset', '↻ 重来')}
        ${sim.kind === 'loss' ? control('auto', '预热 + 余弦') : sim.kind === 'sort' ? `<span>● ${sim.spec[5]}　× ${sim.spec[6]}</span>` : ''}</div>
      </div>
      <div class="lab-controls">${controls(sim)}</div>
      <div class="lab-guide" aria-live="polite"><i></i><span data-tip>${hint}</span></div>
      <div class="lab-benefit">${benefits[key] ? `<b>${s.tech[key] ? '通过实时实验' : '通关并完成研发'}</b>　${benefits[key]}` : `<b>实验室模拟</b>　不消耗公司资源`}</div>
    `,
  )
}
export function mountLab(el: HTMLElement, s: Game, award: () => void) {
  const key = el.dataset.lab!
  if (isBench(key))
    return startBench(el, (sim) => {
      if (collectLab(s, sim)) award()
      return s.labScores?.[key] ?? 40
    })
  let sim = openLab(key)
  const canvas = el.querySelector('canvas')!
  const ui = (name: string) => el.querySelector<HTMLButtonElement>('[data-sim="' + name + '"]')!
  const knob = (name: string) => el.querySelector<HTMLInputElement>('[data-knob="' + name + '"]')!
  const outputs = new Map(
    Array.from(el.querySelectorAll<HTMLOutputElement>('[data-read]'), (o) => [o.dataset.read!, o]),
  )
  const tip = el.querySelector<HTMLElement>('[data-tip]')!
  const fill = el.querySelector<HTMLElement>('[data-progress]')!
  const badge = el.querySelector<HTMLElement>('[data-badge]')!
  const set = (out: HTMLElement, val: string) => {
    if (out.textContent !== val) out.textContent = val
  }
  const read = (code: string, val: string) => set(outputs.get(code)!, val)
  const adjust = (name: string, num: number, v: string) => {
    const input = knob(name)
    if (input.valueAsNumber !== num) input.valueAsNumber = num
    input.style.setProperty(
      '--fill',
      (100 * (num - Number(input.min))) / (Number(input.max) - Number(input.min)) + '%',
    )
    read(name, v)
  }
  const hold = () => (sim.kind === 'loss' ? 15 : sim.kind === 'sort' ? 24 : 10)
  let paused = false,
    selected = -1,
    speed = 1,
    hover = -1,
    frameId = 0,
    last = performance.now(),
    acc = 0,
    dragging = false,
    dirty = true,
    announced = false
  const render = () => {
    dirty = true
    let values: string[]
    let message = sim.tip()
    if (sim.kind === 'loss') {
      values = [sim.last.train.toFixed(3), sim.last.valid.toFixed(3), sim.display(sim.rate)]
      adjust('rate', sim.peak, sim.display(sim.peak))
      adjust('aux', sim.aux, sim.auxText())
      ui('auto').setAttribute('aria-pressed', String(sim.auto))
      set(ui('auto'), (sim.auto ? '✓ ' : '') + '预热 + 余弦')
      const label = el.querySelector('.lab-dial span')!.firstChild!
      const name = sim.auto ? '峰值学习率 ' : '学习率 '
      if (label.textContent !== name) label.textContent = name
      ui('undo').disabled = sim.tick === 0
    } else if (sim.kind === 'sort') {
      const { purity, recall, leak } = sim.report
      values = [purity + '%', recall + '%', leak + ' 篇']
      adjust('x', sim.x, sim.x + '%')
      adjust('y', sim.y, sim.y + '%')
      if (!sim.touched) message = '拖动十字，框住左上方的圆点，避开叉号。'
    } else {
      const sum = sim.waiting[1] + sim.waiting[2]
      values = [
        Math.round(100 * sim.speed) + '%',
        sum + ' 批',
        sim.slots[sim.slowest] < sim.spec[2][sim.slowest] ? sim.spec[1].split(' ')[sim.slowest] : '无',
      ]
      for (let i = 0; i < 3; i++) {
        read('slot' + i, String(sim.slots[i]))
        ui('slot' + i).setAttribute('aria-pressed', String(i === selected))
      }
      if (selected >= 0) message = '再点一个工位，移过去 1 ' + sim.spec[3] + '。'
      else if (!sim.touched) message = '先点富余的一段，再点积压的一段，调动资源。'
    }
    values.forEach((v, i) => read('m' + i, v))
    const cap = hold()
    read(
      'time',
      sim.kind === 'loss'
        ? sim.tick + ' / ' + maxSteps
        : sim.kind === 'sort'
          ? '抽检 ' + (1 + Math.floor(sim.tick / 3))
          : '第 ' + sim.tick + ' 拍',
    )
    read('progress', sim.won ? '✓ 通过' : sim.stable + ' / ' + cap)
    fill.style.width = (sim.won ? 100 : (sim.stable / cap) * 100) + '%'
    if (sim.over) paused = true
    if (sim.won && !announced) {
      announced = true
      paused = true
      if (collectLab(s, sim)) award()
      set(badge, '✓ 实验通过　研发 +' + (s.labScores?.[key] ?? 40) + '%')
    }
    el.classList.toggle('achieved', sim.won)
    el.classList.toggle('paused', paused)
    set(ui('pause'), sim.over ? '▶ 再跑' : paused ? '▶ 继续' : 'Ⅱ 暂停')
    set(ui('speed'), speed + '×')
    set(tip, message)
  }
  const restart = (keep = false) => {
    const old = sim
    sim = openLab(key)
    if (keep && old.kind === 'loss' && sim.kind === 'loss') {
      sim.aux = old.aux
      sim.peak = old.peak
      sim.setAuto(old.auto)
    }
    paused = false
    selected = -1
    acc = 0
    announced = false
    hover = -1
  }
  const transfer = (idx: number) => {
    if (sim.kind !== 'line') return
    if (selected < 0) selected = idx
    else {
      sim.transfer(selected, idx)
      selected = -1
    }
  }
  el.addEventListener('click', (e) => {
    const op = (e.target as HTMLElement).closest<HTMLElement>('[data-sim]')?.dataset.sim
    if (!op) return
    if (op === 'pause') {
      if (sim.over) restart(true)
      else paused = !paused
    }
    if (op === 'speed') speed = speed === 1 ? 2 : speed === 2 ? 4 : 1
    if (op === 'reset') restart()
    if (op === 'auto' && sim.kind === 'loss') {
      if (sim.over) restart(true)
      sim.setAuto(!sim.auto)
    }
    if (op === 'undo' && sim.kind === 'loss') {
      sim.rewind()
      paused = true
    }
    if (op.startsWith('slot')) transfer(Number(op.slice(-1)))
    render()
  })
  el.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement
    const code = input.dataset.knob
    const num = input.valueAsNumber
    if (!code || !Number.isFinite(num)) return
    if (sim.kind === 'loss' && sim.over) restart(true)
    sim.touched = true
    if (sim.kind === 'loss') {
      if (code === 'rate') sim.peak = num
      if (code === 'aux') {
        sim.aux = num
        if (key === 'warmup' && !sim.auto) sim.setAuto(true)
      }
    }
    if (sim.kind === 'sort') {
      if (code === 'x') sim.x = num
      if (code === 'y') sim.y = num
    }
    render()
  })
  const point = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect()
    hover = e.clientX - rect.left
    dirty = true
    if (sim.kind === 'sort' && dragging) {
      const f = frame(rect.width, rect.height)
      const pct = (v: number) => Math.max(0, Math.min(100, Math.round(v * 100)))
      sim.x = pct((hover - f.x) / f.w)
      sim.y = pct(1 - (e.clientY - rect.top - f.y) / f.h)
      sim.touched = true
      render()
    }
  }
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId)
    dragging = true
    point(e)
    if (sim.kind === 'line') {
      transfer(Math.max(0, Math.min(2, Math.floor((hover * 3) / canvas.clientWidth))))
      render()
    }
  })
  canvas.addEventListener('pointermove', point)
  canvas.addEventListener('pointerleave', () => {
    hover = -1
    dirty = true
  })
  canvas.addEventListener('lostpointercapture', () => {
    dragging = false
  })
  const onResize = new ResizeObserver(() => {
    dirty = true
  })
  onResize.observe(canvas)
  const animate = (now: number) => {
    if (!el.isConnected) return
    const dt = Math.min(100, now - last)
    last = now
    const delay = sim.kind === 'loss' ? 100 : sim.kind === 'sort' ? 115 : 220
    if (!paused && !document.hidden) {
      acc += dt * speed
      while (acc >= delay && !paused) {
        sim.step()
        acc -= delay
        render()
      }
    }
    if (dirty || (sim.kind === 'line' && !paused)) {
      paint(canvas, sim, hover, acc / delay, selected)
      dirty = false
    }
    frameId = requestAnimationFrame(animate)
  }
  render()
  frameId = requestAnimationFrame(animate)
  return () => {
    cancelAnimationFrame(frameId)
    onResize.disconnect()
  }
}
