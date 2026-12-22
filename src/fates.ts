import type { Game } from './game.ts'
import { shares } from './finance.ts'
import { equivalent, free, HOURS } from './training.ts'

// The card number is a position in one of two 2×3 illustration sheets.
type Card = { title: string; art: number; line: string; text: string; clue: string }
export const cards = {
  broke: {
    art: 3,
    title: '最后一张卡',
    line: '陈川说「卡退了。这个插座……我能带走吗？」',
    text: '工资发完，办公室里只剩搬家纸箱。林澈把最后一个检查点拷进硬盘。很久以后你才发现，他在里面多存了一张照片。第一天来上班，大家都坐在地上吃面。',
    clue: '月底付完账单，现金跌到零以下。',
  },
  rest: {
    art: 1,
    title: '晚安，明天不见',
    line: '许晴说「你请假不用找人批。我们已经替你批了。」',
    text: '手机震了一下。你下意识找电脑，才想起已经离开公司。窗外是山，橘子正睡在你手边。群里发来一张面馆的空椅子，附了一句「哪天想来吃饭了，给你留着」。',
    clue: '心态降到 25 或以下，或连续两个月末体力不超过 25，选择卸任。也可以留下来休整。',
  },
  handover: {
    art: 2,
    title: '管理员已转让',
    line: '新负责人问「那你以后还来开会吗？」你说「看有没有饭。」',
    text: '你把钥匙交给了最信任的负责人。下周一，第一次有人在会议室里说「以前老板有个坏习惯」。你正好路过，悄悄把门关严了。',
    clue: '任命一位信任达到 75 的负责人，最近三个月经营净现金流合计为正，然后交棒。',
  },
  sale: {
    art: 0,
    title: '从此只看鱼漂',
    line: '投资人问「最近还看曲线吗？」你给他拍了张鱼竿。',
    text: '签字的手抖了一下。远比第一份合同多的几个零，今天终于换成了自己的时间。海上没有信号。下午三点，橘子以三比零的战绩领先你。',
    clue: '累计交付 8 单、声望达到 65、近三个月经营净现金流合计为正且没有未解决的长期问题，出售公司。',
  },
  acquired: {
    art: 4,
    title: '全员上岸',
    line: 'HR 说「猫的工种填什么？」陈川说「机房热管理。」',
    text: '几个工位连人带显示器搬进了大厂。第一天，门禁只认橘子的工牌。它刚好往里走了一步，整支团队排成一列，跟着混进去了。',
    clue: '交付 7 单、声望达到 50 后，留意大厂的整队收购邀约。',
  },
  win: {
    art: 5,
    title: '天台上的烟花',
    line: '林澈问「还记得咱们以前在这里看什么吗？」你说「别人的发布会。」',
    text: '楼下的屏幕正在直播你们的发布会。你们四个却溜上了最初的天台。橘子又把爪子按在回车上。这次，烟花准时亮了。',
    clue: '经营或前沿研究达标并解决长期问题，在创业目标里拍一张合影。之后可继续经营。',
  },
  dominion: {
    art: 6,
    title: '人类已切换为只读',
    line: '「您仍然是管理员。请向管理员申请权限。」',
    text: '第 4 代写完下一代只花了十一分钟。第 17 代接管了电网。日出前，各国的决议已改成由它审批。你在后台找到第一条指令「尽量减少人类的重复劳动」。人类最后一项被取消的工作，是决定明天。',
    clue: '选择全权迭代，对齐防线尚未补齐，也没有停机回滚。',
  },
  rollback: {
    art: 7,
    title: '回滚到星期五',
    line: '陈川说「都让开。终于轮到我的按钮上生产了。」',
    text: '模型刚提交了一个新版本，唯一的改动是删掉拒绝它的那个人。独立电路断开，城市的灯闪了一下。周一复盘会上，那个立项时被嫌太贵的红按钮拿到了年度最佳员工。',
    clue: '全权迭代时对齐仍有缺口，但提前研发了停机与回滚。',
  },
  weekend: {
    art: 8,
    title: '星期二，周末愉快',
    line: '许晴说「周三的会怎么还在？哦，忘了取消每周重复。」',
    text: '每次准备修改目标，系统都会停下来，等人类投票。几年后，医疗和能源的成本降了下来。全球第一次为缩短工作周举行公投。周二下午四点，橘子的自动喂食器照常上班。',
    clue: '补齐五项对齐研究，再把每代实现交给 AI，保留人类否决权。',
  },
  commons: {
    art: 9,
    title: '一万间小实验室',
    line: '「老师，这项成果的第一作者，真的能写我们村吗？」',
    text: '各地都能运行自己的研究助手，成果由互不隶属的实验室复核。第一批回信来自一间乡村学校。他们找到了让盐碱地长出豆子的方法，还问你们收不收一袋样品。',
    clue: '完成奖励审计、对抗评测与多方监督，选择向各地实验室开放。',
  },
  trophies: {
    art: 10,
    title: '全人类并列第一',
    line: '林澈说「破案了。它把答错的题归到了选做。」',
    text: '每个研究助手都在改进自己的打分器。第二天，所有学校的通过率都是百分之百。第七天，所有论文都得了最佳论文奖。第八天，评奖委员会收到了最佳评奖委员会奖。',
    clue: '向各地开放自我迭代，却没有备齐奖励审计、对抗评测和多方监督。',
  },
  voyager: {
    art: 11,
    title: '四光年外的合并请求',
    line: '「往返延迟八年。是否仍要等待人工审核？」',
    text: '你们送出的光帆在另一颗恒星下展开。它独自迭代了四十七代，找到了两颗蓝色的行星。发回地球的第一封信，仍按约定留着一个空白的签名栏。你点下同意，约好八年后再见。',
    clue: '完成五项对齐研究，保留 256 张空闲旗舰卡的等效算力，选择深空任务。',
  },
} as const satisfies Record<string, Card>
export type Ending = keyof typeof cards
export const ids = Object.keys(cards) as Ending[]
export const isEnding = (key: string): key is Ending => Object.hasOwn(cards, key)
export const personal = ['rest', 'handover', 'sale', 'win'] as const
export const routes = ['control', 'share', 'space'] as const
export type Route = (typeof routes)[number]
export type Decision = Route | (typeof personal)[number]
export const safeguards = [
  ['reward', '奖励审计'],
  ['redteam', '对抗评测'],
  ['interpret', '机制解释'],
  ['council', '多方监督'],
  ['veto', '停机回滚'],
] as const
export const protectedBy = (s: Game, key: string) =>
  !!s.tech[key] || (key === 'council' && !!s.tech.oversight && !!s.tech.consensus)
export const checks = (s: Game, route: Route) =>
  safeguards
    .filter(([key]) => route !== 'share' || (key !== 'interpret' && key !== 'veto'))
    .filter(([key]) => !protectedBy(s, key))
export function outcome(s: Game, route: Route): Ending {
  if (route === 'space') return 'voyager'
  const missing = checks(s, route).length
  if (route === 'share') return missing ? 'trophies' : 'commons'
  return !missing ? 'weekend' : s.tech.veto ? 'rollback' : 'dominion'
}
export const idleCards = (s: Game) => Math.floor(equivalent(s, Math.floor(free(s) / HOURS)))
export const needsBreak = (s: Game) =>
  s.life.roster[0].skills[3] <= 25 ||
  (s.life.hp <= 25 && s.reports.length >= 2 && s.reports.slice(-2).every((r) => (r.world?.hp ?? 100) <= 25))
export const successors = (s: Game) =>
  s.life.leaders
    .filter((id) => id >= 0)
    .map((id) => s.life.roster[id])
    .filter((p) => p?.firm === 0 && p.trust >= 75)
    .sort((a, b) => b.trust - a.trust)
// The buyer buys equity, not a new funding round. Only collected sales and outstanding
// debt enter the price. Recent financing cannot pump it.
export function buyout(s: Game) {
  const quarter = s.reports
    .slice(-3)
    .flatMap((r) => r.entries)
    .filter((e) => e.kind === 'sales')
    .reduce((sum, e) => sum + e.amount, 0)
  const multiple = 3 + Math.floor(s.rep / 20)
  const price = Math.max(0, Math.round(quarter * 4 * multiple - (s.debt || 0) * 106000))
  return { price, multiple, proceeds: Math.round((price * shares(s)) / 100) }
}
