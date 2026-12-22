// Presentation only. Familiarity never enters the economy or training formula.
export type Familiarity = 0 | 1
const choices = ['不熟悉术语', '熟悉术语']
export const promises = ['遇到术语，我会顺手解释一句。', '我只提示游戏操作。']
export function experience(level: Familiarity) {
  return `<div class="ai-level" role="group" aria-label="大模型术语">${choices.map((label, i) => `<button type="button" data-go="literacy-${i}" aria-pressed="${i === level}">${label}</button>`).join('')}</div>`
}
export function explain(level: Familiarity | undefined, key: string, amount?: number) {
  if (level !== 0) return ''
  const notes: Record<string, string> = {
    size: '参数量衡量模型规模。1B 是 10 亿个参数，模型越大通常越费算力。',
    tokens:
      amount && amount > 0
        ? `Token 是计算文本量的单位。${amount}B 代表 ${amount * 10} 亿个。`
        : 'Token 是计算文本量的单位。数据越多，训练通常越久。',
    people: '半个人月是一个人半个月的工时，其余时间还能做研发。',
    cards: 'GPU 就是显卡。训练多用一张，研发就少一张。',
    launch: '预训练先做出基础模型，之后能在它上面继续改进。',
    publish: '底座就是可以接着训练的模型，下一版能省下从头训练的成本。',
    'research-0': '研发能改进训练方法，人和显卡要跟训练共用。',
    'bench-0': '基准测试用同一套题比较模型。先测客户最看重的能力。',
    'bench-1': '一张显卡跑一小时，算一个卡时。评测会占用空闲卡时。',
    'order-0': '推理就是让模型回答新问题。客户越多，要预留的算力就越多。',
  }
  return notes[key] ?? ''
}
const entries = [
  [
    '参数和 Token 有什么区别？',
    '参数是模型学到的数字，Token 是它读写文字的单位。一段话可以切成许多块，一个块可能是一个字，也可能是一个词的一部分。1B 参数配 20B Token，就是用 200 亿块文本训练 10 亿个参数。',
  ],
  [
    '预训练和底座是什么？',
    '预训练让模型从大量数据中学到通用能力。练出的基础模型叫底座，之后能在同一个底座上开发适合不同客户的版本。',
  ],
  [
    '多拿几张显卡能快多少？',
    'GPU 是擅长并行计算的芯片。显存装不下训练所需的数据时，来回搬运也要时间。多张卡可以分工，但交换结果也要时间，所以加倍用卡未必快一倍。',
  ],
  [
    '后训练、蒸馏和强化学习',
    '基础模型练好后，可以用示范教它按指令回答。蒸馏让学生模型模仿老师的输出。强化学习（RL）根据奖励调整回答策略，比如用程序能否通过测试给分。两种方法可以组合。',
  ],
  [
    '推理和 API 是什么？',
    '训练改变模型的参数，推理用已有参数生成回答。API 是其他软件调用模型的接口。客户不断发来请求，就得给在线服务留出算力。',
  ],
  [
    '评测分数能说明什么？',
    'Benchmark 是同一套任务和评分规则。不同任务测不同能力。如果训练时提前看过考题，分数就可能虚高。还要拿没见过的真实任务试一试。',
  ],
]
export function handbook(level: Familiarity) {
  return `<section class="ai-handbook"><b>大模型术语</b>${experience(level)}<small>${promises[level]}</small></section>`
}
export function glossary() {
  return `<details class="ai-lexicon"><summary>橘子的模型小词典</summary>${entries.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</details>`
}
