import type { Rank } from './world.ts'
const logo = {
  work: '<path fill="#5daafa" d="M2 5h16v12H2z"/><path fill="#3569bd" d="M2 11h16v6H2z"/><path fill="#adebff" d="M2 5h16v2H2zM6 2h8v2H6zM6 4h2v1H6zM12 4h2v1h-2z"/><path fill="#ffdc78" d="M8 9h4v4H8z"/>',
  meet: '<path fill="#935ec8" d="M1 3h15v11H8v2H6v2H4v-4H1z"/><path fill="#deaaff" d="M1 3h15v8H1z"/><path fill="#6a408c" d="M3 6h2v2H3zM7 6h2v2H7zM11 6h2v2h-2z"/><path fill="#ffc96f" d="M11 12h8v4h-2v3h-2v-3h-4z"/>',
  run: '<path fill="#298287" d="M1 13h2v-2h2V9h3V7h2V5h3v2h4v9H1z"/><path fill="#5df0c7" d="M1 12h4v-2h3V8h2V6h2v3h5v5H1z"/><path fill="#edffef" d="M1 14h16v2H1zM8 9h2v2H8zM5 11h2v2H5z"/>',
  rest: '<path fill="#ffe58c" d="M7 1h5v2h-2v6h2v2h6v2h-2v2h-2v2H6v-2H4v-2H2V5h2V3h3z"/><path fill="#eba557" d="M2 10h2v2h2v2h8v-1h2v-2h2v2h-2v2h-2v2H6v-2H4v-2H2z"/><path fill="#fff7d9" d="M15 2h2v5h-2zM14 3h4v2h-4z"/>',
  visit:
    '<path fill="#ff9c76" d="M1 4h17v12H1z"/><path fill="#da6350" d="M1 6h3v2H1zM4 8h3v2H4zM7 10h5v2H7zM12 8h3v2h-3zM15 6h3v2h-3z"/><path fill="#ffe0b7" d="M1 4h17v2H1zM4 6h11v2H4zM7 8h5v2H7z"/>',
  hp: '<path fill="#ff7387" d="M3 3h5v2h3V3h5v2h2v6h-2v2h-2v2h-2v2H7v-2H5v-2H3v-2H1V5h2z"/><path fill="#ffc1b2" d="M4 5h4v2H4zM3 7h2v2H3z"/><path fill="#c44666" d="M16 7h2v4h-2v2h-2v2h-2v2H7v-2h4v-2h2v-2h3z"/>',
  star: '<path fill="#ffd479" d="M8 1h3v4h2v2h5v3h-2v2h-2v5h-3v-2H8v2H5v-5H3v-2H1V7h5V5h2z"/><path fill="#fff6cc" d="M8 6h2v2H8zM5 8h4v2H5z"/>',
}
export const glyph = (k: keyof typeof logo) =>
  `<svg aria-hidden="true" class="cal-icon" viewBox="0 0 19 19" shape-rendering="crispEdges">${logo[k]}</svg>`
const jewels = {
  R: {
    name: 'sapphire',
    label: '蓝钻',
    art: `<path fill="#499de0" d="M12 2 21 11 12 22 3 11Z"/><path fill="#b5f4ff" d="M12 2v10L3 11Z"/><path fill="#2860ad" d="m12 12 9-1-9 11Z"/><path fill="#fff" d="m12 6 4 5-4 3-4-3Z"/>`,
  },
  SR: {
    name: 'amethyst',
    label: '紫晶',
    art: `<path fill="#8b4bce" d="m7 3 10 0 5 7-10 12L2 10Z"/><path fill="#dbb4ff" d="M7 3h10l-5 7h-10Z"/><path fill="#ae70fa" d="m17 3 5 7H12Z"/><path fill="#6b38b6" d="m22 10-10 12V10Z"/><path fill="#f8e3ff" d="m12 3 5 7-5 7-5-7Z"/><path fill="#fff" d="M12 3v7H7Z"/>`,
  },
  SSR: {
    name: 'sunstone',
    label: '金星',
    art: `<path fill="#ffb11c" d="m12 1 3.6 6.5L23 9l-5.2 5.5 1 7.5-6.8-3.5L5.2 22l1-7.5L1 9l7.4-1.5Z"/><path fill="#fff786" d="m12 1 0 11-11-3 7.4-1.5ZM23 9l-11 3 6.8 10-1-7.5Z"/><path fill="#e97918" d="M5.2 22 12 12v6.5ZM12 12l3.6-4.5L23 9Z"/><path fill="#fffdeb" d="m12 6 1.6 4.4L18 12l-4.4 1.6L12 18l-1.6-4.4L6 12l4.4-1.6Z"/>`,
  },
}
export const interviewGem = (rank: Rank) => {
  const { label, art } = jewels[rank]
  return `<svg class="interview-gem" role="img" aria-label="${label}" viewBox="0 0 24 24">${art}</svg>`
}
export const face = (i: number, rank?: Rank) => {
  const jewel = rank && jewels[rank]
  const pos = i >= 18 ? i - 18 : i % 9,
    k = i >= 18 ? 4 : 3
  return (
    '<i class="heads ' +
    (k === 4 ? 'peers' : i >= 9 ? 'colleagues' : 'heads-base') +
    '" style="background-size:' +
    k * 100 +
    '% ' +
    k * 100 +
    '%;background-position:' +
    ((pos % k) * 100) / (k - 1) +
    '% ' +
    (Math.floor(pos / k) * 100) / (k - 1) +
    (jewel
      ? `%" data-jewel="${jewel.name}" role="img" aria-label="${jewel.label}"><svg class="portrait-jewel" aria-hidden="true" viewBox="0 0 24 24">${jewel.art}</svg></i>`
      : '%"></i>')
  )
}
export const gem = (i: number) =>
  '<i class="gem tech-' +
  Math.floor(i / 16) +
  '" style="background-position:' +
  ((i % 4) * 100) / 3 +
  '% ' +
  (Math.floor((i % 16) / 4) * 100) / 3 +
  '%"></i>'
export const badge = (id: number) => '<i class="firmIcon f' + id + '" aria-hidden="true"></i>'
