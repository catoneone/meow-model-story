import * as G from './game.ts'
import * as T from './training.ts'
import * as W from './world.ts'
import { stages } from './content.ts'

type Objective = {
  title: string
  detail: string
  page: string
  action: string
  art: 'model' | 'gpu' | 'orders' | 'api' | 'rep' | 'rd' | 'coin' | 'goal'
  progress?: [number, number]
  reward?: number
}

// The meeting and the goal sheet must open the same editable draft.
export function apiDraft(s: G.Game) {
  if (s.project || !s.model || s.model >= 3 || (s.stats[0] >= 40 && s.stats[2] >= 60)) return
  const plan = { ...T.planFor(s), size: 3, tokens: 40 }
  if (T.reason(s, plan)) return
  const [ability, , reliable] = T.quality(s, plan)
  if (ability >= 40 && reliable >= 60) return plan
}

export function apiStep(s: G.Game) {
  const plan = apiDraft(s)
  if (plan) {
    const [ability, , reliable] = T.quality(s, plan)
    const months = T.estimate(s, plan).months
    return {
      page: 'prepare-api',
      action: '预览 3B 方案',
      detail: `上线需要能力 40、可靠性 60。用 ${plan.cards} 张卡训练 3B，预计 ${months} 个月，能力 ${ability}、可靠性 ${reliable}。`,
    }
  }
  if (s.stats[0] < 40 || s.stats[2] < 60) {
    if (!s.project && T.crewLimit(s) < 0.5)
      return {
        page: 'hire',
        action: '查看模型部',
        detail: '模型离上线还有差距。先给模型部留出至少半个人做下一轮训练。',
      }
    if (!s.project && !T.slots(s))
      return {
        page: 'rent',
        action: '查看显卡',
        detail: '模型还需训练。现有卡已分完，可以调整租约，或等下月释放算力。',
      }
    return {
      page: 'train',
      action: s.project ? '查看训练' : '调整训练',
      detail: `上线需要能力 40、可靠性 60。当前是 ${s.stats[0]} 和 ${s.stats[2]}，先把模型练好。`,
    }
  }
  if (T.apiSlots(s) < T.minOnline(s))
    return {
      page: 'rent',
      action: '查看显卡',
      detail: `模型已经达标。上线至少要预留 ${T.minOnline(s)} 张整卡。`,
    }
  if (G.staffing(s, 2).left < 1)
    return {
      page: 'hire',
      action: '查看 Infra 部',
      detail: '模型已经达标。还要给 Infra 部留出半个人来上线。',
    }
  return {
    page: 'api',
    action: '试算上线成本',
    detail: `模型已经达标。选报价、分显卡，再看预计收入能不能覆盖卡租。`,
  }
}

// The home screen and goal sheet follow the same save state. No calendar unlocks.
export function objective(s: G.Game): Objective {
  const title = G.firstStep(s)
  if (!s.gpu)
    return {
      title,
      detail: '陈川拿到了 A100 的报价。选一批现货，签约后按月付租。',
      page: 'rent',
      action: '对比月租',
      art: 'gpu',
    }
  if (!s.model) {
    const p = s.project
    if (p?.finished)
      return {
        title,
        detail: '训练已经完成。给这版模型起个名字，确认后启用。',
        page: 'train',
        action: '查看训练成果',
        art: 'model',
      }
    if (p)
      return {
        title,
        detail: T.scaleName(p.size) + ' 模型正在训练。月底结算进度，这段时间可以安排团队做其他事。',
        page: 'train',
        action: '查看训练',
        art: 'gpu',
        progress: [T.percent(p), 100],
      }
    if (s.archive.length)
      return {
        title,
        detail: '模型库里已有训练成果，选一版作为公司当前使用的模型。',
        page: 'library',
        action: '打开模型库',
        art: 'model',
      }
    return {
      title,
      detail: '从预训练开始。选好参数量、语料和显卡，启动第一次训练。',
      page: 'train',
      action: '配置训练',
      art: 'model',
    }
  }
  if (!s.demo)
    return {
      title,
      detail: '用「' + G.modelName(s) + '」跑一份客户的真实样本。',
      page: 'orders',
      action: '去演示',
      art: 'orders',
    }
  const stage = stages[s.stage]
  if (stage) {
    const [page, action, art] = (
      [
        ['orders', '查看订单', 'orders'],
        ['api', '配置服务', 'api'],
        ['orders', '查看订单', 'orders'],
        ['orders', '查看订单', 'rep'],
        ['train', '训练模型', 'model'],
      ] as const
    )[s.stage]
    let detail = stage.detail
    if (!s.stage) {
      const order = s.orders.find((o) => o.accepted)
      detail = order
        ? order.work > 0
          ? '合同已签，安排产品部和客户联调。'
          : '联调结束，核对客户的验收要求，交付模型。'
        : s.orders.length
          ? '客户发来了试用需求。核对验收要求，签下第一笔合同。'
          : '安排产品部寻找新客户，争取第一笔合同。'
    }
    return {
      title: stage.title,
      detail,
      page,
      action,
      art,
      ...(s.stage === 1 ? apiStep(s) : {}),
      reward: stage.reward,
      progress: [G.progress(s), stage.target],
    }
  }
  if (W.issueCount(s))
    return {
      title: '解决长期问题',
      detail: '还有 ' + W.issueCount(s) + ' 项问题影响公司经营。',
      page: 'fix',
      action: '查看专项攻关',
      art: 'rd',
    }
  if (s.endless || G.businessWin(s) || G.researchWin(s))
    return {
      title: '自由经营',
      detail: '团队已经站稳脚跟，接下来的方向由你决定。',
      page: 'tree',
      action: '查看科技树',
      art: 'goal',
    }
  if (s.frontier && !s.tech.audit && G.discovered(s, 'audit'))
    return {
      title: '独立盲测与审计',
      detail: '给这一代模型做一次独立复核。',
      page: 'node-audit',
      action: '查看研究',
      art: 'rd',
    }
  if (s.frontier && s.tech.audit)
    return {
      title: '备足半年开支',
      detail: '计入贷款后，还需留出 ' + G.compact(G.reserveGoal(s) - s.cash) + '。',
      page: 'finance',
      action: '查看财务',
      art: 'coin',
    }
  if (s.rep < 60)
    return {
      title: '恢复公司声望',
      detail: '按期交付，保持服务稳定。',
      page: 'orders',
      action: '查看订单',
      art: 'rep',
      progress: [s.rep, 60],
    }
  return {
    title: '让经营现金流转正',
    detail: '最近三个月合计 ' + G.signed(G.lastQuarter(s)) + '。融资和奖励不计入经营收入。',
    page: 'finance',
    action: '查看财务',
    art: 'coin',
  }
}
