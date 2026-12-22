// Each merge applies to all sentences. It cannot span document boundaries.
export class TokenBench {
  key = 'tokenizer'
  title = '词表里只剩四个空位'
  rows = ['喵算写代码', '喵算改代码', '喵算写周报', 'AI写代码', 'AI审代码', 'AI写周报'].map((x) => [...x])
  initial = this.rows.flat().length
  words: string[] = []
  past: string[][][] = []
  selected?: [number, number]
  target = 11
  get saved() {
    return this.initial - this.rows.flat().length
  }
  get won() {
    return this.saved >= this.target
  }
  get full() {
    return this.words.length >= 4
  }
  join(row: number, index: number) {
    if (!this.rows[row]?.[index] || this.full || this.won) return
    const [r, i] = this.selected ?? [-1, -1]
    if (r !== row || Math.abs(index - i) !== 1) {
      this.selected = r === row && index === i ? undefined : [row, index]
      return
    }
    this.selected = undefined
    const [a, b] = this.rows[row].slice(Math.min(i, index), Math.min(i, index) + 2)
    this.past.push(this.rows)
    this.words.push(a + b)
    this.rows = this.rows.map((line) => {
      const result: string[] = []
      for (let j = 0; j < line.length; j++) {
        if (line[j] === a && line[j + 1] === b) {
          result.push(a + b)
          j++
        } else result.push(line[j])
      }
      return result
    })
  }
  undo() {
    this.selected = undefined
    const rows = this.past.pop()
    if (rows) {
      this.rows = rows
      this.words.pop()
    }
  }
  get tip() {
    if (this.won) return '压缩成功！整批语料都能复用新词，越常见的组合越省。'
    if (this.full) return '词表满了。撤回一次，试试出现次数更多的组合。'
    if (this.selected) return '再点相邻的词块，所有相同的组合都会一起合并。'
    if (this.words.length)
      return (
        '「' +
        this.words.at(-1) +
        '」这次省下 ' +
        (this.past.at(-1)!.flat().length - this.rows.flat().length) +
        ' 个 Token。'
      )
    return '点两个相邻的词块，把它们合成一个 Token。'
  }
}
// A backward pass needs one activation at a time. For a missing activation,
// replay the forward layers from the nearest checkpoint, then release scratch space.
export class MemoryBench {
  key = 'checkpoint'
  title = '显存又差一点'
  sizes = [7, 2, 5, 4, 2, 8, 3, 6, 3, 5]
  work = [3, 6, 3, 4, 7, 4, 6, 4, 7, 2]
  saved = Array<boolean>(10).fill(true)
  tick = 0
  won = false
  get memory() {
    return this.sizes.reduce((n, x, i) => n + (this.saved[i] ? x : 0), 0)
  }
  get replay() {
    const stages: number[][] = []
    for (let i = this.sizes.length - 1; i >= 0; i--) {
      const stagesBefore: number[] = []
      for (let j = i; j >= 0 && !this.saved[j]; j--) stagesBefore.unshift(j)
      stages.push(stagesBefore)
    }
    return stages
  }
  get cost() {
    return this.replay.flat().reduce((n, i) => n + this.work[i], 0)
  }
  get ready() {
    return this.memory <= 14 && this.cost <= 32
  }
  toggle(i: number) {
    if (i < 0 || i >= this.saved.length || this.won) return
    this.saved[i] = !this.saved[i]
    this.tick = 0
  }
  step() {
    if (this.won) return
    this.tick++
    if (this.tick >= 10) {
      this.tick = 0
      this.won = this.ready
    }
  }
  get tip() {
    if (this.won) return '反向传播跑完了！留下关键层，丢掉的中间结果从最近的存档重算。'
    if (this.ready) return '正在跑一轮反向传播，观察橙色的重算路径。'
    if (this.memory > 14) return '点击绿色层释放显存。优先试试占用大、重算便宜的层。'
    return '连续跳过太多层，反复重算拖慢了进度。点回中间几层。'
  }
}
export type Bench = TokenBench | MemoryBench
export const isBench = (key: string) => key === 'checkpoint' || key === 'tokenizer'
export const openBench = (key: string) => (key === 'checkpoint' ? new MemoryBench() : new TokenBench())
const read = (n: number, target: number) =>
  `<span class="${n > target ? 'too-much' : ''}">${n} / ${target}</span>`
function tokenBoard(sim: TokenBench) {
  const [row, index] = sim.selected ?? [-1, -1]
  return `<div class="lab-mission"><b>最多合并 4 次，省下 11 个 Token</b><span>${sim.saved} / 11</span></div>
    <div class="lab-scope"><div class="lab-legend"><div>原文 <b>${sim.initial}</b></div><div>当前 <b>${sim.initial - sim.saved}</b></div><span>词表 ${sim.words.length} / 4</span></div>
    <div class="wordboard">${sim.rows
      .map(
        (line, r) =>
          `<div>${line
            .map((word, i) => {
              const cls =
                r === row && index === i
                  ? 'picked'
                  : r === row && Math.abs(i - index) === 1
                    ? 'side'
                    : word === sim.words.at(-1)
                      ? 'joined'
                      : word.length > 1
                        ? 'merged'
                        : ''
              return `<button type="button" data-pick="${r}-${i}" class="${cls}" aria-pressed="${cls === 'picked'}">${word}</button>`
            })
            .join('')}</div>`,
      )
      .join('')}</div>
    <div class="lab-tools"><button data-pick="undo" ${sim.words.length ? '' : 'disabled'}>↶ 撤回</button><button data-pick="clear">↻ 重来</button><span>${sim.words.join('　')}</span></div></div>`
}
function memoryBoard(sim: MemoryBench) {
  return `<div class="lab-mission"><b>缓存不超过 14 GB，重算不超过 32 ms</b></div>
    <div class="lab-scope"><div class="lab-legend"><div>缓存 ${read(sim.memory, 14)} GB</div><div>重算 ${read(sim.cost, 32)} ms</div><span>反传</span></div>
    <div class="memoryboard">${sim.saved.map((save, i) => `<button data-pick="${i}" aria-pressed="${save}"><span>L${i + 1}</span><i style="--act:${(sim.sizes[i] / 8) * 100}%"></i><strong>${sim.sizes[i]} GB</strong><small>${sim.work[i]} ms</small></button>`).join('')}</div>
    <div class="lab-tools"><button data-pick="clear">↻ 重来</button><span>绿 · 缓存　橙 · 重算　紫 · 反传</span></div></div>`
}
export function benchBody(sim: Bench) {
  return `<div class="lab-bench">${sim instanceof TokenBench ? tokenBoard(sim) : memoryBoard(sim)}</div>
    <div class="lab-guide" aria-live="polite"><i></i><span data-tip>${sim.tip}</span></div>
    <div class="lab-benefit"><b>实验室模拟</b>　不消耗公司资源</div>`
}
export function startBench(el: HTMLElement, award: (sim: Bench) => number) {
  let sim = openBench(el.dataset.lab!)
  const board = el.querySelector<HTMLElement>('.lab-bench')!
  const update = () => {
    el.querySelector('[data-tip]')!.textContent = sim.tip
    el.classList.toggle('achieved', sim.won)
    if (sim.won) {
      const bonus = award(sim)
      el.querySelector('[data-badge]')!.textContent = '✓ 实验通过　研发 +' + bonus + '%'
    }
  }
  const light = () => {
    if (!(sim instanceof MemoryBench)) return
    const current = 9 - sim.tick
    const replay = sim.replay[sim.tick]
    el.querySelectorAll('.memoryboard button').forEach((btn, i) => {
      btn.classList.toggle('active', i === current)
      btn.classList.toggle('replay', replay.includes(i))
    })
  }
  el.addEventListener('click', (e) => {
    const pick = (e.target as Element).closest<HTMLButtonElement>('[data-pick]')?.dataset.pick
    if (!pick) return
    if (pick === 'clear') sim = openBench(sim.key)
    else if (sim instanceof TokenBench) {
      if (pick === 'undo') sim.undo()
      else {
        const [r, i] = pick.split('-').map(Number)
        sim.join(r, i)
      }
    } else sim.toggle(+pick)
    board.innerHTML = sim instanceof TokenBench ? tokenBoard(sim) : memoryBoard(sim)
    update()
    light()
  })
  light()
  if (sim instanceof TokenBench) return () => {}
  const timer = window.setInterval(() => {
    if (document.hidden || !(sim instanceof MemoryBench) || sim.won) return
    sim.step()
    light()
    if (sim.won) update()
  }, 235)
  return () => window.clearInterval(timer)
}
