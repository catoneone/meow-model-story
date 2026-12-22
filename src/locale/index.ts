// Keep original game data and saves independent of the display language.
import catalog from './en.ts'
import { copy } from './copy.ts'
import { lines } from './lines.ts'
export type Language = 'zh' | 'en'
export let english = false
const entries: Record<string, string> = { ...catalog, ...copy, ...lines }
const han = /[\u3400-\u9fff]/
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const byFirst = new Map<string, string[]>()
let protectedNames: string[] = []
const surnames =
  '李陈张刘王杨马钱孙吴何许姜丁林徐谢陆赵宋周邓陶胡梁郑方唐姚沈苏金秦虞高冯杜田罗萧温程江顾夏柳白'
const family =
  'Li Chen Zhang Liu Wang Yang Ma Qian Sun Wu He Xu Jiang Ding Lin Xu Xie Lu Zhao Song Zhou Deng Tao Hu Liang Zheng Fang Tang Yao Shen Su Jin Qin Yu Gao Feng Du Tian Luo Xiao Wen Cheng Jiang Gu Xia Liu Bai'.split(
    ' ',
  )
const given =
  '之遥 思源 云杉 青和 亦宁 行舟 知意 一帆 彦清 子墨 言 予安 初阳 舒晴 维佳 晓海 时雨 书语 泽 林 牧白 秋 桐 晓 可 游 澜 清和 景行 飞白 夏 天乐 桥 遥 景明 禾 羽 诺 默 宁 乐 安 晨 翔 夕 川 澄 凌'.split(
    ' ',
  )
const roman =
  'Zhiyao Siyuan Yunshan Qinghe Yining Xingzhou Zhiyi Yifan Yanqing Zimo Yan Yuan Chuyang Shuqing Weijia Xiaohai Shiyu Shuyu Ze Lin Mubai Qiu Tong Xiao Ke You Lan Qinghe Jingxing Feibai Xia Tianle Qiao Yao Jingming He Yu Nuo Mo Ning Le An Chen Xiang Xi Chuan Cheng Ling'.split(
    ' ',
  )
const people = new Map<string, string>()
let rosterRef: unknown
export function names(company: string, models: { name: string }[], roster: { name: string }[]) {
  protectedNames = [company, ...models.map((r) => r.name)].filter((n) => n && han.test(n) && n !== '喵算智能')
  if (rosterRef === roster) return
  rosterRef = roster
  people.clear()
  for (const { name } of roster) {
    const a = surnames.indexOf(name[0]),
      b = given.indexOf(name.slice(1))
    if (a >= 0 && b >= 0) people.set(name, family[a] + ' ' + roman[b])
  }
}
export function chooseLanguage(value: Language) {
  english = value === 'en'
  if (english && !byFirst.size) {
    for (const key of Object.keys(entries).sort((a, b) => b.length - a.length)) {
      if (!han.test(key)) continue
      const list = byFirst.get(key[0]) || []
      list.push(key)
      byFirst.set(key[0], list)
    }
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = english ? 'en' : 'zh-CN'
    document.title = english ? 'Meow Model Story' : '大模型物语'
  }
}
export function languageMenu() {
  return `<div class="game-language" role="group" aria-label="${english ? 'Language' : '语言'}" translate="no"><button type="button" lang="zh-CN" data-language="zh" aria-pressed="${!english}">中文</button><button type="button" lang="en" data-language="en" aria-pressed="${english}">English</button></div>`
}
function phrase(s: string): string {
  if (!han.test(s) || protectedNames.includes(s)) return s
  const exact = people.get(s) ?? entries[s]
  if (typeof exact === 'string') return exact
  const dynamic = sentence(s)
  if (dynamic !== undefined) return dynamic
  const name = protectedNames.find((n) => n.length > 1 && s.includes(n))
  if (name)
    return s
      .split(name)
      .map(phrase)
      .join(' ' + name + ' ')
      .trim()
  const value = s
    .replace(/(\d{4})\s*年\s*(\d{1,2})\s*月底/g, (_, y, m) => 'end of ' + months[+m - 1] + ' ' + y)
    .replace(/(\d{4})\s*年\s*(\d{1,2})\s*月/g, (_, y, m) => months[+m - 1] + ' ' + y)
    .replace(/(\d{4})\s*年/g, '$1 ')
    .replace(/(\d+)\s*个月/g, '$1 mo ')
    .replace(/(\d+)\s*张\s*(?=A100|H100|B200|H800)/g, '$1 × ')
    .replace(/(\d+)\s*张卡(?!时)/g, (_, n) => n + ' GPU' + (+n === 1 ? '' : 's') + ' ')
    .replace(/(\d+)\s*卡时/g, '$1 GPU-h ')
    .trim()
  if (/^\d{1,2} 月$/.test(value)) return months[parseInt(value) - 1] || value
  const chunks: string[] = []
  for (let i = 0; i < value.length;) {
    const c = value[i]
    const who = people.has(value.slice(i, i + 3))
      ? value.slice(i, i + 3)
      : people.has(value.slice(i, i + 2))
        ? value.slice(i, i + 2)
        : ''
    const match = byFirst.get(c)?.find((k) => value.startsWith(k, i))
    const key = who.length > (match?.length || 0) ? who : match
    if (key) {
      chunks.push(' ', people.get(key) ?? entries[key], ' ')
      i += key.length
    } else {
      chunks.push(c)
      i++
    }
  }
  return chunks
    .join('')
    .replace(/[，、]/g, ', ')
    .replace(/。/g, '. ')
    .replace(/：/g, ': ')
    .replace(/！/g, '! ')
    .replace(/？/g, '?')
    .replace(/[「」]/g, '"')
    .replace(/（/g, ' (')
    .replace(/）/g, ') ')
    .replace(/\s+/g, ' ')
    .replace(/ +([.,:!?)%])/g, '$1')
    .replace(/\( /g, '(')
    .trim()
}
function sentence(s: string): string | undefined {
  let m: RegExpMatchArray | null
  if ((m = s.match(/^和(.+)叙了旧，交情 \+15。/))) return `Caught up with ${phrase(m[1])} · Rapport +15`
  if (
    (m = s.match(
      /^(.+?) (.+?) · ([\d.]+) 人 · (\d+) 张 (\S+) 训练了 (.+?)B Token，(.+?)。产品部(.+?)。Infra 部(.+?)。/,
    ))
  ) {
    const progress = m[7].startsWith('已完成') ? 'Ready to name' : phrase(m[7])
    const product = m[8].includes('查错')
      ? 'Testing · +1 reliability'
      : 'Marketing · +' + m[8].split('+')[1] + ' demand'
    const infra = m[9].includes('推理') ? 'faster inference' : 'faster training'
    return `${m[1]} ${phrase(m[2])} · ${m[3]} staff · ${m[4]} × ${m[5]} · ${m[6]}B tokens. ${progress}. ${product}. Infra · ${infra}.`
  }
  if ((m = s.match(/^第 (\d+) 月$/))) return 'Month ' + m[1]
  if ((m = s.match(/^预计要 (\d+) 个月。先立项/)))
    return `ETA ${m[1]} mo. Start now, then help Lin in your schedule.`
  if ((m = s.match(/^林澈负责半个月 · 1 张卡最多跑 (\d+) 天/)))
    return `Lin · 0.5 staff · 1 GPU for up to ${m[1]} days`
  if ((m = s.match(/^用 (\d+) 张卡训练要 (\d+) 个月/)))
    return `With ${m[1]} GPUs, training takes ${m[2]} mo. Use the rest for R&D.`
  if ((m = s.match(/^还剩 ([\d,]+) 卡时。挑一项跑/)))
    return `${m[1]} GPU-h left. Pick a test. Scores are private for now.`
  if ((m = s.match(/^陈川签下 ([\d,]+) 张 (.+)，月租 (.+)，本月/)))
    return `Chen rented ${m[1]} × ${m[2]} for ${m[3]}/mo. We can start now.`
  if ((m = s.match(/^含交付当月，连续 6 个月支付运维费 (.+) \/ 月/)))
    return `Support costs ${m[1]}/mo for six months starting at delivery.`
  if ((m = s.match(/^最多同时进行 (\d+) 个项目。签约收 30%，达标验收收 70% 并支付合同额 ([\d.]+)%/)))
    return `Up to ${m[1]} projects at once. Collect 30% up front and 70% on delivery. Deployment costs ${m[2]}%. Miss the deadline and you owe the deposit plus 10% and lose 5 reputation. Offers expire after 3 months.`
  if ((m = s.match(/^余下 (\d+) 格自动休息，体力 (.+)/))) return `Rest for ${m[1]} slots. Energy ${m[2]}`
  if ((m = s.match(/^照现在的人手，月底能做到 ([\d.]+)%/)))
    return `We’ll reach ${m[1]}% this month. Help me decide which copies to keep?`
  if ((m = s.match(/^(\d+) 格 安排/))) return m[1] + (m[1] === '1' ? ' slot ›' : ' slots ›')
  if ((m = s.match(/^先租两张就够开工。.+换成 3B 得跑 (\d+) 个月/)))
    return `Two GPUs will do. Use one for 1B training and leave one for Lin’s research. A 3B model would take ${m[1]} mo.`
  if ((m = s.match(/^拨 3 张卡训 3B，预计 (\d+) 个月。剩下 (\d+) 张/)))
    return `A 3B run on three GPUs takes ${m[1]} mo. That leaves ${m[2]} for research. We pay for idle GPUs too.`
  if ((m = s.match(/^按 ([\d.]+) 人训练估算，给研发/)))
    return `Assumes ${m[1]} staff on training. Keep resources free for R&D. Pay for all GPUs at month-end.`
  if ((m = s.match(/^(\d+) 张 · (\d+) 个月$/))) return `${m[1]} GPU${m[1] === '1' ? '' : 's'} · ${m[2]} mo`
  if ((m = s.match(/^可用 ([\d,]+) 卡时。上线要按整张留卡，每张 (\d+) 卡时，最多分 (\d+) 张/)))
    return `${m[1]} GPU-h free. Reserve whole GPUs for the API, up to ${m[3]} at ${m[2]} GPU-h each.`
  if ((m = s.match(/^(.+)只剩 ([\d.]+) \/ ([\d.]+) 人可用。去人才市场/)))
    return `${phrase(m[1])} has ${m[2]} of ${m[3]} staff free. Let’s hire some help.`
  if ((m = s.match(/^可分配 (\d+) 张 · API 占 (\d+) 张/))) return `${m[1]} GPUs free · ${m[2]} on API`
  if ((m = s.match(/^模型部可分配 ([\d.]+) 人 · 研发已用 ([\d.]+) 人/)))
    return `Models · ${m[1]} staff free · ${m[2]} on R&D`
  if ((m = s.match(/^(\d+) 格$/))) return m[1] + (m[1] === '1' ? ' slot' : ' slots')
  if ((m = s.match(/^(\d+) 张卡到位了！(.*)/))) return `We have ${m[1]} GPUs! ${phrase(m[2])}`
  if ((m = s.match(/^Token 是计算文本量的单位。(\d+)B 代表/)))
    return `Tokens are pieces of text. ${m[1]}B means ${m[1]} billion tokens.`
  if ((m = s.match(/^(.+)的办公室签下来了。「(.+)」，门牌挂哪儿？/)))
    return `We signed the lease in ${phrase(m[1])}! Where should I hang the ${phrase(m[2])} sign?`
  if ((m = s.match(/^先靠门放吧。我问到 (\d+) 张/)))
    return `By the door. I found ${m[1]} A100s. How many should we rent? The meter starts when we sign.`
  if ((m = s.match(/^靠窗吧。云厂商留了 (\d+) 张/)))
    return `By the window. Our provider held ${m[1]} A100s for us. How many do we need?`
  if ((m = s.match(/^签约 (\d+) 张 · 月租 (.+)/))) return `Rent ${m[1]} GPUs · ${m[2]}/mo`
  if ((m = s.match(/^(\d+) 张$/))) return m[1] + (+m[1] === 1 ? ' GPU' : ' GPUs')
  if ((m = s.match(/^([\d.]+) 人$/))) return m[1] + ' staff'
  if ((m = s.match(/^训练分 (.+) 人，留人做研发/)))
    return `Assign ${m[1]} to training. Save the rest for R&D.`
  if ((m = s.match(/^拨 (\d+) 张卡训练/)))
    return `Use ${m[1]} GPU${m[1] === '1' ? '' : 's'} for training. Keep the rest for R&D.`
  if ((m = s.match(/^给它 (\d+)B 语料/))) return `Choose ${m[1]}B tokens.`
  if ((m = s.match(/^预计 (\d+) 个月，开跑吧/))) return `ETA ${m[1]} mo. Start training!`
  if ((m = s.match(/^把每月算力拉满，让这张卡跑 (\d+) 天/))) return `Max out the GPU slider (${m[1]} days).`
  if ((m = s.match(/^(\d+)B 预训练已开工，(.+) 人 · (\d+) 卡，预计 (\d+) 个月/)))
    return `Training ${m[1]}B · ${m[2]} staff · ${m[3]} GPU${m[3] === '1' ? '' : 's'} · ${m[4]} mo`
  if ((m = s.match(/^第 (\d+) 页，未收录/))) return 'Page ' + m[1] + ' · Locked'
  if ((m = s.match(/^筹备群 · (\d+) 人/))) return 'Founding team · ' + m[1]
}
export function tr(text: string): string {
  if (!english || !text || !han.test(text)) return text
  const key = text.trim().replace(/\s+/g, ' ')
  return (text.match(/^\s*/)?.[0] || '') + phrase(key) + (text.match(/\s*$/)?.[0] || '')
}

// Translate presentation nodes only. Never rewrite IDs, form values or serialized game state.
const attrs = ['aria-label', 'aria-valuetext', 'title', 'placeholder', 'alt']
function attribute(el: Element, key: string) {
  const value = el.getAttribute(key)
  if (value && han.test(value)) {
    const translated = tr(value)
    if (value !== translated) el.setAttribute(key, translated)
  }
}
export function localize(node: Node) {
  if (!english) return
  if (node.nodeType === 3) {
    const value = node.nodeValue || ''
    if (han.test(value)) node.nodeValue = tr(value)
  } else if (node instanceof Element) {
    if (node.matches('[translate=no],script,style,canvas,textarea')) return
    for (const key of attrs) if (node.hasAttribute(key)) attribute(node, key)
    for (let child = node.firstChild; child; child = child.nextSibling) localize(child)
  }
}
export function watchLanguage() {
  const observer = new MutationObserver((records) => {
    if (!english) return
    for (const r of records) {
      if (!r.target.isConnected || (r.target instanceof Element && r.target.closest('[translate=no]')))
        continue
      if (r.type === 'childList') {
        for (const n of r.addedNodes) if (n.isConnected) localize(n)
      } else if (r.target instanceof Element) attribute(r.target, r.attributeName!)
    }
    observer.takeRecords()
  })
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: attrs,
  })
}
