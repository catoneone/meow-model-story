export const defaultName = '喵算智能'
const options = [
  '摸鱼研究院',
  '炼丹不炸炉',
  '硅基打工喵',
  '显存告急',
  '再来一张卡',
  '梯度下降社',
  '明天就开源',
  '一本正经胡说',
  '参数随缘',
  '深度睡眠',
  '对齐一下',
  '猫力无限',
  '不写周报',
  '一卡通智能',
  '甲方说得对',
  '赛博牛马',
  '算力组不加班',
  '橘子大模型',
  '大力出奇迹',
  '加班到收敛',
]
const englishOptions = [
  'Purrplexity', 'Nine Lives', 'CatGPT', 'Loss Vegas', 'Deep Nap', 'One More GPU',
  'Softmaxxing', 'Token Broke', 'Overfit Inc', 'No Grad', 'Meow of MoE', 'Batch Cat',
]
export function randomName(current: string, english = false) {
  const available = (english ? englishOptions : options).filter((v) => v !== current)
  return available[Math.floor(Math.random() * available.length)]
}
