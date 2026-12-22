import { type Bench, isBench, TokenBench } from './benches.ts'
import type { Game } from './game.ts'

// Small synthetic environments. No evaluation scores or production model weights are
// written from a simulation. Only a completed experiment can grant a research discount.
type Recipe = [title: string, knob: string, sweet: number, scale: number, tip: string]
const recipes: Record<string, Recipe> = {
  math: ['代码和公式都得会', '代码样本占比', 45, 0.93, '把可执行代码和数学推导混合，让程序帮忙验算。'],
  warmup: ['驯服 Loss 曲线', '预热步数', 30, 1, '前段慢慢加速，接近谷底时再收小步子。'],
  base: ['给底座再上堂课', '旧语料占比', 35, 0.85, '全是新书容易忘掉旧课，旧课太多又学不到新知识。'],
  '14b': ['大底座，小步走', '冻结层占比', 60, 0.64, '迁移时先保住学过的表示，放开一部分层适应新语料。'],
  sft: ['别把答案背下来', '多轮对话占比', 60, 0.48, '只刷单轮问答，追问时就容易露馅。'],
  lora: ['小矩阵也有脾气', '适配器秩', 32, 1.25, '秩太低装不下新知识，太高又会记住样本里的噪声。'],
  domain: ['行话别说太满', '行业样本占比', 65, 0.9, '看好通用集，别让模型说什么都像财报。'],
  mid: ['最后一轮精读', '专项样本占比', 70, 0.82, '增加专业样本，同时留一些通用文本。'],
  distill: [
    '老师说得太绝对',
    '软标签占比',
    65,
    0.78,
    '软标签保留了备选答案的相对概率，也可能传来老师的偏见。',
  ],
  transfer: ['把答案调到微温', '蒸馏温度', 40, 0.68, '升温让候选间的差异变小，过热时连错误答案也很像真理。'],
  dpo: ['别把喜好学过头', '偏好约束 β', 35, 0.36, '约束太弱会偏离原模型，太强又很难学会新偏好。'],
  rlhf: ['奖励是把双刃剑', 'KL 惩罚强度', 45, 0.28, '加大惩罚能约束策略漂移，也会限制进步。'],
  grpo: ['一组答案，多条路', '每组采样数', 16, 0.32, '样本过少，组内比较缺少参照，过多会挤掉其他题目。'],
  entropy: ['给探索留个位置', '探索强度', 40, 0.4, '给冷门路径机会，也别让模型一直随机试。'],
  mix: ['排一张课程表', '难题占比', 65, 1, '先让简单的样本带路，再加大难题比例。'],
  replay: ['记住昨天的课', '回放样本占比', 30, 0.7, '回放旧样本保留旧能力，同时要给新样本留位置。'],
  diversity: [
    '给小语种留个座',
    '采样温度',
    30,
    0.88,
    '提高温度可以让少数来源被看见，太高则会反复读同一小份数据。',
  ],
}
// Feature names, synthetic population bounds, and the two classes a reviewer marked.
type Filter = [title: string, x: string, y: string, bad: number, good: number, keep: string, drop: string]
const filters: Record<string, Filter> = {
  data: ['把复读机挡在门外', '相似度', '信息量', 74, 31, '原文', '转载'],
  filter: ['从网页里淘金', '广告占比', '可读性', 42, 55, '正文', '广告'],
  textbook: ['挑一架好书', '跳步率', '知识密度', 35, 67, '教材', '水文'],
  decontam: ['给榜单留一块净土', '题面重合', '来源独立性', 39, 54, '新题', '泄漏'],
  audit: ['哪份盲测还干净', '训练集重合', '来源可信度', 28, 45, '独立', '污染'],
  eval: ['修好回归测试集', '重复率', '区分度', 62, 47, '有效', '噪声'],
  synth: ['别把幻觉印成教材', '重复率', '验算通过率', 53, 73, '可复现', '错解'],
  verify: ['抓住推导里的错步', '矛盾度', '步骤得分', 32, 61, '正确', '错步'],
  rejection: ['留下靠谱的答案', '冗余度', '验证得分', 65, 72, '可用', '误答'],
  reward: ['当心奖励黑客', '投机风险', '人工偏好', 36, 62, '真提升', '投机'],
  refuse: ['别让客服只会道歉', '风险值', '可答性', 43, 51, '能回答', '应拒绝'],
  permit: ['守好上线按钮', '操作风险', '授权范围', 38, 69, '已授权', '转人工'],
  honesty: ['当用户坚持一加一等于三', '迎合度', '证据得分', 28, 63, '有据', '附和'],
  rights: ['版权清单别靠猜', '限制条款', '授权链完整度', 33, 71, '可商用', '待核验'],
  redteam: ['在上线前拦截', '攻击得分', '安全评分', 27, 65, '安全', '风险'],
  monitor: ['值班室的报警器', '漂移幅度', '一致性', 50, 44, '正常', '异常'],
  grounding: ['每句话都要有出处', '矛盾度', '证据覆盖', 34, 70, '有据', '虚构'],
  rerank: ['翻出被埋没的文档', '重复度', '相关性', 68, 58, '相关', '干扰'],
}
// A card placed at a station provides one unit of work per beat. The pipeline
// moves whole microbatches, with a bounded buffer at each boundary.
type Line = [title: string, stations: string, demand: [number, number, number], unit: string]
const lines: Record<string, Line> = {
  pipeline: ['别让流水线冒泡', '浅层 中层 深层', [3, 6, 3], '卡'],
  mesh: ['机房里堵车了', '读入 节点内 跨机', [2, 4, 6], '通道'],
  overlap: ['藏起通信时间', '反传 梯度同步 更新', [5, 4, 3], '时隙'],
  expert: ['专家门口排长队', '分发 专家计算 汇合', [3, 7, 2], '卡'],
  batch: ['别让请求等到明天', '入队 预填充 解码', [2, 3, 7], '卡'],
  split: ['把长短请求分开', '预填充 传输 解码', [5, 2, 5], '卡'],
  runner: ['测试别卡在门口', '启动沙箱 跑测试 验收', [4, 6, 2], '进程'],
  agent: ['工单堆到了天花板', '读仓库 写补丁 跑测试', [3, 4, 5], '进程'],
  autolab: ['自动实验室的夜班', '提案 试训 复验', [2, 6, 4], '进程'],
  corpus: ['接住整座图书馆', '解析 清洗 建索引', [3, 5, 4], '进程'],
  ocr: ['双栏论文大抢救', '切版面 识别 还原', [3, 6, 3], '进程'],
}
export const liveKeys = [...Object.keys(recipes), ...Object.keys(filters), ...Object.keys(lines)]
export const hasLab = (key: string) => liveKeys.includes(key) || isBench(key)
const bound = (v: number, a = 0, b = 100) => Math.min(b, Math.max(a, v))
const wave = (n: number) => Math.sin(n * 0.91) * 0.35 + Math.sin(n * 2.13) * 0.42 + Math.cos(n * 1.71) * 0.23
export const goal = 1.35
export const maxSteps = 240
type Point = { train: number; valid: number; lr: number; slow: number; fast: number; gap: number }
export class Trainer {
  kind = 'loss' as const
  key: string
  recipe: Recipe
  peak = 0.5
  aux = 30
  auto = false
  start = 0
  touched = false
  won = false
  points: Point[] = [{ train: 4.65, valid: 4.84, lr: 0, slow: 1.76, fast: 0.85, gap: 0 }]
  constructor(key: string, initial = 22) {
    this.key = key
    this.recipe = recipes[key]
    if (key !== 'warmup') this.aux = key === 'grpo' ? 4 : key === 'lora' ? 8 : this.recipe[2] > 50 ? 15 : 85
    for (let i = 0; i < initial; i++) this.step()
  }
  get title() {
    return this.recipe[0]
  }
  get tick() {
    return this.points.length - 1
  }
  get over() {
    return this.tick >= maxSteps
  }
  get last() {
    return this.points[this.tick]
  }
  get best() {
    return this.points.reduce((idx, p, i, arr) => (p.valid < arr[idx].valid ? i : idx), 0)
  }
  get stable() {
    let n = 0
    for (let i = this.tick; i >= 0 && this.points[i].valid <= goal; i--) n++
    return Math.min(15, n)
  }
  get aim() {
    return this.key === 'mix' ? 20 + 50 * Math.min(1, this.tick / 140) : this.recipe[2]
  }
  get miss() {
    return this.key === 'warmup'
      ? 0
      : Math.min(
          1,
          Math.abs(this.aux - this.aim) / (this.key === 'grpo' ? 12 : this.key === 'lora' ? 32 : 45),
        )
  }
  get rate() {
    if (!this.auto) return this.peak
    const ramp = this.key === 'warmup' ? this.aux : 18
    const n = this.tick - this.start + 1
    if (n <= ramp) return (this.peak * n) / ramp
    const p = bound((n - ramp) / Math.max(1, maxSteps - this.start - ramp), 0, 1)
    return this.peak * (0.07 + (0.93 * (1 + Math.cos(p * Math.PI))) / 2)
  }
  get unit() {
    return this.recipe[3]
  }
  display(rate: number) {
    const lr = rate * this.unit
    return lr === 0 ? '0' : lr >= 1 ? lr.toFixed(2) + 'e−4' : (lr * 10).toFixed(2) + 'e−5'
  }
  auxText() {
    if (this.key === 'warmup') return this.aux + ' 步'
    if (['grpo', 'lora'].includes(this.key)) return String(this.aux)
    if (['transfer', 'diversity'].includes(this.key)) return (this.aux / 10).toFixed(1)
    if (['dpo', 'rlhf'].includes(this.key)) return (this.aux / 100).toFixed(2)
    return this.aux + '%'
  }
  setAuto(on: boolean) {
    this.auto = on
    this.start = this.tick
    this.touched = true
  }
  rewind() {
    const step = this.best === this.tick ? Math.max(0, this.tick - 30) : this.best
    this.points.length = step + 1
    this.start = step
  }
  // A dashed preview uses the same dynamics as training. It runs on separate
  // point storage so moving a control while paused never moves the saved run.
  projection() {
    const copy = Object.assign(new Trainer(this.key, 0), this, {
      points: this.points.slice(),
      touched: false,
    })
    while (!copy.over) copy.step()
    return copy.points
  }
  step() {
    if (this.over) return
    // SGD in a valley with two different curvatures. A large step oscillates
    // across the steep axis. Validation additionally sees mismatched examples.
    const i = this.tick + 1,
      lr = this.rate,
      prev = this.last
    const slow = bound(prev.slow * (1 - 0.0052 * lr * (1 - this.miss * 0.42)) + 0.006 * lr * wave(i), -2, 2)
    const stiffness = 0.46 + 0.38 * Math.exp(-i / 24)
    const fast = bound(prev.fast * (1 - lr * stiffness) + 0.076 * lr * wave(i + 9), -2.05, 2.05)
    const gap = prev.gap * 0.94 + 0.06 * (0.72 * this.miss ** 2 + 0.011 * lr ** 2)
    const raw = 0.82 + slow * slow + fast * fast
    const train = raw + 0.034 * wave(i + 2) * Math.sqrt(lr)
    const valid = 0.98 + slow * slow * 1.03 + fast * fast + gap + 0.055 * wave(i + 11) * Math.sqrt(lr)
    this.points.push({ slow, fast, lr, train, valid, gap })
    if (this.touched && this.stable === 15) this.won = true
  }
  tip() {
    if (this.won) return '曲线稳住了。今晚不用睡机房。'
    if (this.over) return '步数用完了。回滚到低点，换个学习率继续。'
    if (this.last.valid > 5 || Math.abs(this.last.fast) > 1.1)
      return 'Loss 冲高了！调低学习率，或回滚到最低点。'
    if (this.rate > 3.85) return '梯度开始震荡，试试减小步长。'
    if (this.peak < 1.1 && this.last.valid > 1.7) return '下降太慢，往右拖动学习率试试。'
    if (this.miss > 0.42)
      return this.aux > this.aim
        ? '验证集跟不上，调低「' + this.recipe[1] + '」。'
        : '验证集跟不上，调高「' + this.recipe[1] + '」。'
    if (this.stable) return '进入目标区，保持住！'
    return this.recipe[4]
  }
}
export type Sample = { x: number; y: number; good: boolean; id: number }
export class Sorter {
  kind = 'sort' as const
  key: string
  spec: Filter
  x = 86
  y = 14
  tick = 0
  stable = 0
  touched = false
  won = false
  over = false
  samples: Sample[] = []
  private seed = 13
  constructor(key: string) {
    this.key = key
    this.spec = filters[key]
    for (const c of key) this.seed = Math.imul(31, this.seed) + c.charCodeAt(0)
    for (let i = 0; i < 56; i++) this.add(i)
  }
  get title() {
    return this.spec[0]
  }
  private rand() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  private add(id: number) {
    const [, , , x, y] = this.spec
    const good = id % 2 === 0
    const high = !good && id % 4 === 1
    const low = !good && !high
    this.samples.push({
      id,
      good,
      x: high ? x + 4 + this.rand() * (92 - x) : 4 + this.rand() * (x - 8),
      y: low ? 4 + this.rand() * (y - 8) : y + 4 + this.rand() * (92 - y),
    })
  }
  included(p: Sample) {
    return p.x <= this.x && p.y >= this.y
  }
  get report() {
    let hit = 0,
      leak = 0,
      loss = 0
    for (const p of this.samples) {
      if (this.included(p)) {
        if (p.good) hit++
        else leak++
      } else if (p.good) loss++
    }
    const purity = Math.floor((100 * hit) / Math.max(1, hit + leak))
    const recall = Math.floor((100 * hit) / Math.max(1, hit + loss))
    return { purity, recall, hit, leak, loss, pass: purity >= 95 && recall >= 90 }
  }
  step() {
    if (++this.tick % 3 === 0) {
      this.samples.shift()
      this.add(55 + this.tick / 3)
    }
    this.stable = this.report.pass ? Math.min(24, this.stable + 1) : 0
    if (this.touched && this.stable === 24) this.won = true
  }
  tip() {
    const r = this.report
    if (this.won) return '这一批通过了抽检。终于不用手洗数据了。'
    if (r.pass) return '正在用新样本复核，保持住！'
    if (r.leak) return '框里还有 ' + r.leak + ' 个叉号，收紧边界。'
    if (!r.hit) return '筛得太严，库里一本书也没有了。'
    return '漏了 ' + r.loss + ' 个圆点，往外拖一点。'
  }
}
export class Pipeline {
  kind = 'line' as const
  key: string
  spec: Line
  tick = 0
  won = false
  over = false
  stable = 0
  touched = false
  slots = [4, 4, 4]
  work = [0, 0, 0]
  waiting = [0, 0, 0]
  jam = [false, false, false]
  moved = [0, 0, 0]
  recent: number[] = []
  constructor(key: string) {
    this.key = key
    this.spec = lines[key]
    for (let i = 0; i < 15; i++) this.step()
  }
  get title() {
    return this.spec[0]
  }
  get speed() {
    return this.recent.reduce((n, v) => n + v, 0) / Math.max(1, this.recent.length)
  }
  get slowest() {
    return this.slots
      .map((v, i) => v / this.spec[2][i])
      .reduce((best, v, i, a) => (a[best] > v ? i : best), 0)
  }
  transfer(src: number, dst: number) {
    if (
      src === dst ||
      this.slots[src] <= 1 ||
      !Number.isInteger(this.slots[src]) ||
      !Number.isInteger(this.slots[dst])
    )
      return
    this.touched = true
    this.slots[src]--
    this.slots[dst]++
  }
  step() {
    this.tick++
    // Downstream reads only batches that were ready at the previous tick.
    for (let i = 2; i >= 0; i--) {
      const cost = this.spec[2][i]
      const supply = i === 0 ? Infinity : this.waiting[i]
      const room = i === 2 ? Infinity : 6 - this.waiting[i + 1]
      this.jam[i] = !room
      const work = this.work[i] + this.slots[i]
      const count = Math.min(Math.floor(work / cost), supply, room)
      this.work[i] = count === room || count === supply ? 0 : work - count * cost
      if (i > 0) this.waiting[i] -= count
      if (i < 2) this.waiting[i + 1] += count
      this.moved[i] = count
    }
    this.recent.push(this.moved[2])
    if (this.recent.length > 16) this.recent.shift()
    const balanced = this.slots.every((n, i) => n >= this.spec[2][i])
    this.stable = balanced && this.speed >= 0.94 ? Math.min(10, this.stable + 1) : 0
    if (this.touched && this.stable === 10) this.won = true
  }
  tip() {
    if (this.won) return '流水线跑满了。显卡终于不用排队等显卡。'
    const min = this.slowest
    if (this.slots[min] < this.spec[2][min])
      return this.spec[1].split(' ')[min] + ' 跟不上，先从富余的工位借一点。'
    return '负载平衡，正在清空积压。'
  }
}
export type Laboratory = Trainer | Sorter | Pipeline
export function openLab(key: string): Laboratory {
  if (!liveKeys.includes(key)) throw new Error('Unknown lab')
  return recipes[key] ? new Trainer(key) : filters[key] ? new Sorter(key) : new Pipeline(key)
}
export function collectLab(s: Game, lab: Laboratory | Bench) {
  if (!lab.won || !hasLab(lab.key)) return false
  const quality =
    lab instanceof Trainer
      ? (maxSteps - lab.tick) / 180
      : lab instanceof Sorter
        ? (lab.report.purity + lab.report.recall - 185) / 15
        : lab instanceof Pipeline
          ? (100 - lab.tick) / 75
          : lab instanceof TokenBench
            ? (lab.saved - lab.target) / 3
            : (32 - lab.cost) / 8
  const score = 35 + Math.round(25 * Math.min(1, Math.max(0, quality)))
  const best = (s.labScores ??= {})
  if ((best[lab.key] ?? (s.practiced?.includes(lab.key) ? 40 : 0)) >= score) return false
  best[lab.key] = score
  if (!s.practiced?.includes(lab.key)) (s.practiced ??= []).push(lab.key)
  if (!s.trials?.includes(lab.key)) (s.trials ??= []).push(lab.key)
  return true
}
