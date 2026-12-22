export type Milestone = {
  date: string
  title: string
  fact: string
  effect: string
  url: string
  keys?: string[]
  art?: number
  insight?: number
}
export const timeline: Milestone[] = [
  {
    date: '2022-11-30',
    title: 'ChatGPT 发布',
    fact: 'OpenAI 开放对话模型研究预览，介绍了监督微调和人类反馈强化学习。',
    effect: '对话助手需求涌现。启用底座后可研究指令微调。',
    url: 'https://openai.com/index/chatgpt/',
  },
  {
    date: '2023-02-24',
    title: 'Meta 发布 LLaMA',
    fact: '首代 LLaMA 提供 7B 至 65B 的研究模型。',
    effect: '团队借鉴公开研究，通用继续预训练的实验预算降低 20%。',
    url: 'https://ai.meta.com/blog/large-language-model-llama-meta-ai/',
  },
  {
    date: '2023-03-01',
    title: 'ChatGPT 与 Whisper 开放 API',
    art: 4,
    fact: '开发者可以通过 API 接入对话和语音转写能力。',
    effect: '接口进入产品原型，开发者 SDK 研发费用降低 20%。',
    keys: ['sdk'],
    url: 'https://openai.com/index/introducing-chatgpt-and-whisper-apis/',
  },
  {
    date: '2023-03-14',
    title: 'GPT-4 亮相',
    fact: 'OpenAI 公布支持图像和文本输入的 GPT-4。',
    effect: '更多客户愿意尝试大模型，API 基础需求增加 20%。',
    url: 'https://openai.com/index/gpt-4-research/',
  },
  {
    date: '2023-05-29',
    title: 'DPO 论文公开',
    fact: '研究者提出利用成对偏好数据直接优化语言模型的方法。',
    effect: '公开方法降低了 DPO 的积累门槛和研发成本。',
    keys: ['dpo'],
    url: 'https://arxiv.org/abs/2305.18290',
  },
  {
    date: '2023-06-13',
    title: '模型开始调用函数',
    art: 4,
    fact: 'OpenAI 为部分模型增加函数调用，让模型按给定结构生成工具参数。',
    effect: '工单助手试点的积累要求降低 8，研发费用降低 20%。',
    keys: ['pilot'],
    url: 'https://openai.com/index/function-calling-and-other-api-updates/',
  },
  {
    date: '2023-07-18',
    title: 'Llama 2 发布',
    fact: 'Meta 与微软公布面向研究与商业场景的 Llama 2 系列。',
    effect: '开源生态发展，迁移 14B 的研发门槛和费用降低。',
    keys: ['14b'],
    url: 'https://ai.meta.com/blog/llama-2/',
  },
  {
    date: '2023-09-27',
    title: 'Mistral 7B 发布',
    fact: 'Mistral 介绍分组查询注意力和滑动窗口注意力在小模型中的应用。',
    effect: '长上下文扩展更容易复现。',
    keys: ['context'],
    url: 'https://mistral.ai/news/announcing-mistral-7b/',
  },
  {
    date: '2023-11-13',
    title: '英伟达发布 H200',
    art: 0,
    fact: 'Hopper 家族迎来新成员。H200 用上 141 GB HBM3e 显存，主打大模型推理。',
    effect: '团队复盘显存方案，技术积累 +2。次年租赁市场新增 H200。',
    insight: 2,
    url: 'https://nvidianews.nvidia.com/news/nvidia-supercharges-hopper-the-worlds-leading-ai-computing-platform',
  },
  {
    date: '2023-12-06',
    title: 'AMD 推出 Instinct MI300 系列',
    art: 5,
    fact: 'AMD 发布面向数据中心的 MI300 系列，MI300X 面向生成式 AI 与高性能计算。',
    effect: '团队对照不同平台的精度策略，混合精度门槛降低 8，研发费用降低 20%。',
    keys: ['bf16'],
    url: 'https://www.amd.com/en/newsroom/press-releases/2023-12-6-amd-delivers-leadership-portfolio-of-data-center-a.html',
  },
  {
    date: '2024-02-05',
    title: 'DeepSeekMath 公开',
    fact: '论文提出 GRPO，探索数学推理任务的强化学习。',
    effect: '有了公开方法，GRPO 的研发门槛和费用降低。',
    keys: ['grpo'],
    url: 'https://arxiv.org/abs/2402.03300',
  },
  {
    date: '2024-03-18',
    title: '英伟达公布 Blackwell 平台',
    art: 0,
    fact: '两块接近光刻极限的芯片互连成一颗 GPU。发布会上，英伟达还介绍了机架级系统 GB200 NVL72。',
    effect: '团队重做机房预算，技术积累 +3。B200 从次年起可租用。',
    insight: 3,
    url: 'https://nvidianews.nvidia.com/news/nvidia-blackwell-platform-arrives-to-power-a-new-era-of-computing',
  },
  {
    date: '2024-05-13',
    title: 'GPT-4o 亮相',
    art: 1,
    fact: 'OpenAI 演示了文字、语音与视觉之间的实时交互。',
    effect: '视觉编码器的积累要求降低 8，研发费用降低 20%。',
    keys: ['vision'],
    url: 'https://openai.com/index/hello-gpt-4o/',
  },
  {
    date: '2024-09-12',
    title: 'OpenAI 推出 o1',
    fact: 'o1 展示了强化学习在复杂推理任务上的潜力。',
    effect: '推理需求增长，新签约市场的项目报价提高 10%。',
    url: 'https://openai.com/index/learning-to-reason-with-llms/',
  },
  {
    date: '2024-11-21',
    title: 'Ai2 发布 Tülu 3',
    fact: '开源后训练流程展示了如何利用可验证奖励开展强化学习。',
    effect: '可验证奖励强化学习 RLVR 的研发门槛和费用降低。',
    keys: ['rl'],
    url: 'https://allenai.org/blog/tulu-3',
  },
  {
    date: '2024-11-25',
    title: 'Anthropic 开源 MCP',
    art: 4,
    fact: '模型上下文协议给 AI 应用连接外部数据和工具提供了统一接口。',
    effect: '工具协议的积累要求降低 8，研发费用降低 20%。',
    keys: ['mcp'],
    url: 'https://www.anthropic.com/news/model-context-protocol',
  },
  {
    date: '2025-01-20',
    title: 'DeepSeek-R1 发布',
    fact: 'DeepSeek 同时公布推理模型与六个小型蒸馏模型。',
    effect: '多步推理蒸馏更容易复现。',
    keys: ['trace'],
    url: 'https://api-docs.deepseek.com/news/news250120/',
  },
  {
    date: '2025-02-24',
    title: 'Claude Code 研究预览',
    fact: 'Anthropic 发布 Claude 3.7 Sonnet，并介绍命令行编程工具 Claude Code。',
    effect: '团队开始尝试编程助手，获得一次额外行动。',
    url: 'https://www.anthropic.com/news/claude-3-7-sonnet',
  },
  {
    date: '2025-03-11',
    title: 'OpenAI 推出智能体开发工具',
    art: 4,
    fact: 'Responses API 和 Agents SDK 发布。开发者可以编排多个智能体，并追踪执行过程。',
    effect: '团队复现工具交接流程，任务记忆门槛降低 8，研发费用降低 20%。',
    keys: ['memory'],
    url: 'https://openai.com/index/new-tools-for-building-agents/',
  },
  {
    date: '2025-03-18',
    title: '英伟达发布 Blackwell Ultra',
    art: 5,
    fact: '新平台包含 GB300 NVL72 和 HGX B300 NVL16，将长时间推理作为重要应用场景。',
    effect: '团队复盘推理集群，技术积累 +3。次年租赁市场新增 B300。',
    insight: 3,
    url: 'https://nvidianews.nvidia.com/news/nvidia-blackwell-ultra-ai-factory-platform-paves-way-for-age-of-ai-reasoning',
  },
  {
    date: '2025-04-29',
    title: 'Qwen3 发布',
    fact: 'Qwen 团队发布支持思考与非思考模式的模型系列。',
    effect: '自适应推理的研发门槛和费用降低。',
    keys: ['route'],
    url: 'https://qwenlm.github.io/blog/qwen3/',
  },
  {
    date: '2025-07-28',
    title: 'Kimi K2 技术报告',
    fact: '总参数 1T，每个 Token 激活 32B，使用 15.5T Token 预训练。',
    effect: '混合专家研发费用降低。',
    keys: ['moe'],
    url: 'https://arxiv.org/abs/2507.20534',
  },
  {
    date: '2025-08-07',
    title: 'GPT-5 发布',
    fact: 'OpenAI 展示了在不同难度的请求间自动路由的统一系统。',
    effect: '如果已研发自适应推理，获得 5 点声望，否则基础需求降低 10%。',
    url: 'https://openai.com/index/introducing-gpt-5/',
  },
  {
    date: '2025-11-20',
    title: 'Olmo 3 开放训练流程',
    fact: 'Ai2 公开预训练、中训练、长上下文和后训练的多个检查点。',
    effect: '复盘公开实验，可靠性提高 4 点，中训练的积累门槛和费用降低。',
    keys: ['mid'],
    url: 'https://allenai.org/blog/olmo3',
  },
  {
    date: '2026-01-05',
    title: '英伟达推出 Rubin 平台',
    art: 0,
    fact: '英伟达把 Vera CPU、Rubin GPU、互连与网络等六种芯片放到同一代平台中协同设计。',
    effect: '团队拆解集群通信开销，通信重叠门槛降低 8，研发费用降低 20%。',
    keys: ['overlap'],
    url: 'https://nvidianews.nvidia.com/news/rubin-platform-ai-supercomputer',
  },
  {
    date: '2026-04-24',
    insight: 3,
    title: 'DeepSeek V4 预览',
    fact: 'Pro 总参数 1.6T，激活 49B。Flash 总参数 284B，激活 13B。',
    effect: '团队复盘稀疏架构，技术积累 +3。',
    url: 'https://api-docs.deepseek.com/news/news260424/',
  },
  {
    date: '2026-11-30',
    insight: 3,
    title: '万亿参数模型月报',
    fact: 'Kimi K3.1 Pro 模型卡披露总参数 2.8T，每个 Token 激活 104B。',
    effect: '团队复盘专家路由，技术积累 +3。',
    url: 'https://huggingface.co/moonshotai/Kimi-K3.1-Pro',
  },
]
export const turnOf = (date: string) => (+date.slice(0, 4) - 2022) * 12 + +date.slice(5, 7) - 11
export const monthOf = (turn: number) => ({
  year: 2022 + Math.floor((turn + 10) / 12),
  month: ((turn + 10) % 12) + 1,
})
export const dateOf = (turn: number) => monthOf(turn).year + ' 年 ' + monthOf(turn).month + ' 月'
export const unlock = (key: string) => timeline.find((x) => x.keys?.includes(key))
export const headlines = (turn: number) => timeline.filter((x) => turnOf(x.date) === turn)
export const headlineArt = (item: Milestone) =>
  item.art ??
  (/LLaMA|Llama|Mistral|Olmo|Tülu/.test(item.title)
    ? 2
    : /论文|Math|报告|月报/.test(item.title)
      ? 3
      : /Code|ChatGPT/.test(item.title)
        ? 4
        : 1)
