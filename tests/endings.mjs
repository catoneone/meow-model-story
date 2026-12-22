import {openTools} from './open-tools.mjs'
import { answer } from './scene-steps.mjs'
import { chromium, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import * as G from '../src/game.ts'
import * as W from '../src/world.ts'
import { cards, ids, safeguards } from '../src/fates.ts'
await mkdir('test-results', { recursive: true })
const file = new URL('../index.html', import.meta.url).href
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
const errors = []
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 670],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    page.setDefaultTimeout(5000)
    page.on('pageerror', (e) => errors.push(e.message))
    const loc = (sel) => page.locator(sel)
    const click = (key) =>
      loc('dialog[open] [data-go="' + key + '"],body:not(:has(dialog[open])) [data-go="' + key + '"]')
        .first()
        .click()
    const check = async () => {
      const spill = await page.evaluate(() => {
        const b = document.querySelector('.modal-body') || document.body
        return Math.max(b.scrollWidth - b.clientWidth, document.body.scrollWidth - innerWidth)
      })
      expect(spill).toBeLessThanOrEqual(1)
    }
    const save = async (s) => {
      await page.evaluate((state) => localStorage.setItem('model-story.v2.auto', JSON.stringify(state)), s)
      await openTools(page)
      await loc('.board').waitFor()
    }
    await page.goto(file)
    await click('album')
    await expect(loc('.memory:disabled')).toHaveCount(12)
    await click('spoilers')
    await check()
    await click('memory-broke')
    for (const [i, id] of ids.entries()) {
      await expect(loc('.fate-letter h2')).toHaveText(cards[id].title)
      await check()
      if (i < ids.length - 1) await loc('.memory-nav button').last().click()
    }
    expect(await page.evaluate(() => localStorage.getItem('model-story.v2.album'))).toBeNull()
    expect(await page.evaluate(() => localStorage.getItem('model-story.v2.auto'))).toBeNull()
    const s = G.init('喵算智能', 0, 1, 126)
    s.turn = 57
    s.cash = 410000000
    s.gpu = 2048
    s.model = 1000
    s.stats = [98, 45, 96]
    s.tech = { swarm: 1, autolab: 1 }
    s.levels = [3, 3, 3]
    s.frontier = 43
    s.insight = 100
    // Staff the lab at the current recommendation so the project can finish within the test.
    for (const key of ['move2', 'hr', 'expandHQ', 'expandHQ']) expect(G.act(s, key)).toBeTruthy()
    const staff = G.studyLimits(s, 'rsi').ref.n
    for (const p of s.life.roster) {
      if (G.studyLimits(s, 'rsi').staff >= staff) break
      if (p.field === 0 && p.id >= 13) W.join(s, p.id, true)
    }
    expect(G.studyLimits(s, 'rsi').staff).toBeGreaterThanOrEqual(staff)
    await save(s)
    await click('goal')
    await expect(loc('.sheet-goal [data-go="rsi"]')).toHaveCount(0)
    await click('back')
    await click('rd')
    await click('track-9')
    await check()
    await loc('[data-act="rd-rsi"]').click()
    await expect(loc('.proposal')).toHaveCount(0)
    await click('back')
    for (let m = 0; m < 20; m++) {
      await click('settle')
      await click('commit')
      await expect(loc('.study-report').first()).toContainText('递归改进')
      await click('reviewed')
      if (await loc('.sheet-event').count()) await answer(page, 'choose-1')
      if (await loc('.proposal').count()) {
        expect(m).toBeGreaterThan(0)
        break
      }
    }
    await expect(loc('.proposal')).toContainText('第一封合并请求')
    await expect(loc('[data-go="decision-space"]')).toBeDisabled()
    await check()
    await click('decision-control')
    await expect(loc('.proposal')).toContainText('失控风险极高')
    await check()
    await click('rsi')
    await click('decision-control')
    await click('final-control')
    await expect(loc('.fate-letter h2')).toHaveText(cards.dominion.title)
    await check()
    await page.reload()
    await expect(loc('.fate-letter h2')).toHaveText(cards.dominion.title)
    await click('album')
    await expect(loc('.memory.found')).toHaveCount(1)
    await click('memory-dominion')
    await page.keyboard.press('Escape')
    await expect(loc('.sheet-ending')).toBeVisible()
    s.tech.rsi = 1
    for (const [k] of safeguards) s.tech[k] = 1
    await save(s)
    await click('rsi')
    await click('decision-space')
    await click('final-space')
    await expect(loc('.fate-letter h2')).toHaveText(cards.voyager.title)
    const t = G.init()
    await save(t)
    await click('goal')
    await expect(loc('.goal-task')).toContainText('训练基础模型')
    await expect(loc('.sheet-goal .fate-choice,.sheet-goal .rsi-link,.goal-past')).toHaveCount(0)
    await check()
    await click('train')
    await expect(loc('.sheet-train')).toBeVisible()
    t.life.roster[0].skills[3] = 20
    await save(t)
    await click('goal')
    await click('decision-rest')
    await click('calendar')
    await expect(loc('.hp-box')).toContainText('心态')
    await page.keyboard.press('Escape')
    await click('goal')
    await click('decision-rest')
    await click('final-rest')
    await expect(loc('.fate-letter h2')).toHaveText(cards.rest.title)
    await click('title')
    await click('album')
    await expect(loc('.memory.found')).toHaveCount(3)
    await page.close()
    console.log('图鉴、RSI 授权、终局重读、创始人休整与卸任通过', width)
  }
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
