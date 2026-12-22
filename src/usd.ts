// A fixed game conversion keeps all saved contracts, prices and ledgers in their
// original integer units. One legacy accounting unit is exactly 14 US cents.
const dollars = new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
const cents = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const amount = (n: number) => Math.round(Math.abs(n) * 14) / 100
const prefix = (n: number) => (n < 0 ? '−$' : '$')
export const money = (n: number) =>
  prefix(n) + (Number.isInteger(amount(n)) ? dollars : cents).format(amount(n))
export function compact(n: number) {
  const value = amount(n)
  if (value < 1_000_000) return money(n)
  const billion = value >= 1_000_000_000
  return prefix(n) + dollars.format(value / (billion ? 1_000_000_000 : 1_000_000)) + (billion ? 'B' : 'M')
}
// Text cached in older saves includes formatted figures. Never rescale balances.
export const legacyText = (s: string) =>
  s
    .replace(/¥([\d,]+(?:\.\d+)?)( 亿| 万)?/g, (_, num: string, unit: string) => {
      const value = Number(num.replaceAll(',', '')) * (unit === ' 亿' ? 1e8 : unit === ' 万' ? 1e4 : 1)
      return unit ? compact(value) : money(value)
    })
    .replace('现金 1,000 万，另有 9,000 万训练专款。', '现金 $1.4M，另有 $12.6M 训练专款。')
    .replace(
      /API 单月实收 ([\d,]+) 元/g,
      (_, n: string) => 'API 单月实收 ' + money(Number(n.replaceAll(',', ''))),
    )
