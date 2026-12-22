import { dateOf, headlineArt, type Milestone } from './history.ts'
import type { Memory } from './world.ts'
import { esc } from './view.ts'

export const photo = (n: number) =>
  `<span class="press-photo" aria-hidden="true"><i class="news-atlas" style="background-position:${(n % 3) * 50}% ${Math.floor(n / 3) * 50}%"></i></span>`
export const storyTabs = (selected: boolean) =>
  `<div class="journal-tabs"><button data-go="album" aria-pressed="${!selected}">结局</button><button data-go="scraps" aria-pressed="${selected}">故事</button></div>`
export function historyCard(h: Milestone) {
  return `<article class="wire-item">${photo(headlineArt(h))}<div>
  <a href="${h.url}" target="_blank" rel="noreferrer">${h.date}　原文 ↗</a>
  <h3>${esc(h.title)}</h3><p>${esc(h.fact)}</p>
  <div class="wire-impact"><b>游戏内</b>${esc(h.effect)}</div></div></article>`
}
export function memories(pages: Memory[]) {
  return (
    storyTabs(true) +
    (pages.length
      ? pages
          .map(
            (p) => `<article class="wire-item">${photo(p.photo)}<div>
    <small>${dateOf(p.turn)} · ${esc(p.kind)}</small><h3>${esc(p.title)}</h3>
    ${p.line ? `<q>${esc(p.line)}</q>` : ''}<p>${esc(p.text)}</p><b>→ ${esc(p.choice)}</b>
    <div class="wire-impact">${esc(p.result)}</div></div></article>`,
          )
          .join('')
      : `<div class="memory-start">${photo(7)}<h3>第一张照片，等你赴约</h3><p>在日程里安排两格「下班赴约」，月底见。处理完的公司事件也会收在这里。</p></div>`)
  )
}
