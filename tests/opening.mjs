import { chromium, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
await mkdir('test-results', { recursive: true })
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
const url = new URL('../index.html', import.meta.url).href
const errors = []
try {
  for (const [width, height, route] of [
    [1440, 900, 1],
    [390, 844, 0],
    [320, 670, 2],
    [1280, 720, 3],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (err) => errors.push(err.message))
    page.setDefaultTimeout(5000)
    const loc = (q) => page.locator(q)
    const go = (id) =>
      loc('[data-go="' + id + '"]:visible')
        .first()
        .click()
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('model-story.v2.auto')))
    const check = async () => {
      const box = await page.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight])
      expect(box[0]).toBeLessThanOrEqual(width + 1)
      expect(box[1]).toBeLessThanOrEqual(height + 1)
    }
    await page.goto(url)
    await page.evaluate(() => document.fonts.ready)
    await expect(loc('.title-screen')).toBeVisible()
    await expect(loc('.board')).toHaveCount(0)
    await check()
    // Older versions suppressed all new-game hints on this browser.
    await page.evaluate(() => localStorage.setItem('model-story.v2.coach-seen', 'true'))
    await go('new')
    await expect(loc('.welcome')).toContainText('城市')
    await expect(loc('[data-go="literacy-0"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(loc('.start-guide')).toHaveCount(0)
    await expect(loc('[data-go="literacy-1"]')).toBeEnabled()
    await go('region-0')
    await expect(loc('.welcome')).toContainText('出身')
    await check()
    await expect(loc('#start-name')).toHaveValue('喵算智能')
    await go('random-name')
    const rolled = await loc('#start-name').inputValue()
    expect(rolled).not.toBe('喵算智能')
    await go('random-name')
    expect(await loc('#start-name').inputValue()).not.toBe(rolled)
    await loc('#start-name').fill('橘子研究所')
    await page.evaluate(() => {
      window.before = {
        room: document.querySelector('.living'),
        actors: [...document.querySelectorAll('.cel')],
        boat: document.querySelector('.ferry'),
        animation: document.querySelector('.ferry').getAnimations()[0],
      }
    })
    await expect(loc('.ai-level button')).toHaveText(['不熟悉术语', '熟悉术语'])
    const level = width === 1280 ? 1 : 0
    await go('literacy-' + level)
    await expect(loc('.welcome')).toContainText(['解释', '操作'][level])
    await go('origin-1')
    await go('origin-2')
    await go('origin-3')
    await expect(loc('.initial-numbers')).toContainText('$1.4M')
    await go('origin-' + route)
    expect(
      await page.evaluate(() => {
        const b = window.before
        return (
          b.room === document.querySelector('.living') &&
          b.actors.every((a) => a.isConnected) &&
          b.boat.isConnected &&
          b.animation === b.boat.getAnimations()[0] &&
          b.animation.currentTime > 0
        )
      }),
    ).toBeTruthy()
    if (route % 2) await go('region-1')
    await expect(loc('#start-name')).toHaveValue('橘子研究所')
    await expect(loc('.board')).toHaveCount(0)
    await check()
    await go('begin')
    await go('pause-intro')
    await expect(loc('.intro-art')).toHaveClass(new RegExp('prologue-' + route))
    await expect(loc('.film-caption')).toContainText(['许晴', '林澈', '值班机器人', '老同事'][route])
    await expect(loc('.board')).toHaveCount(0)
    await check()
    await page.keyboard.press('ArrowRight')
    await expect(loc('.film-caption b')).toHaveText('我')
    await go('prev-intro')
    await expect(loc('.previous-line')).toBeDisabled()
    for (let j = 0; j < 6; j++) await go('next-intro')
    await expect(loc('.crew-bar b')).toHaveText('橘子研究所')
    await expect(loc('.crew-roster i')).toHaveCount(1)
    await go('next-intro')
    await expect(loc('.crew-roster i')).toHaveCount(2)
    await expect(loc('.crew-options button')).toHaveCount(2)
    const start = ['许晴', '林澈', '陈川', '陈川'][route]
    await expect(loc('.crew-roster')).toHaveAttribute('aria-label', '我、' + start)
    await check()
    await loc('.crew-options button').last().click()
    await expect(loc('.crew-msg.newest b')).toHaveText('我')
    await go('prev-intro')
    await loc('.crew-options button').first().click()
    await go('next-intro')
    await expect(loc('.crew-roster i')).toHaveCount(3)
    await go('next-intro')
    await go('next-intro')
    await expect(loc('.crew-roster i')).toHaveCount(4)
    const crew = await loc('.crew-roster').getAttribute('aria-label')
    expect(crew.split('、').sort()).toEqual(['许晴', '陈川', '林澈', '我'].sort())
    const skip = await loc('[data-go="skip-intro"]').boundingBox()
    expect((await loc('.script-box').boundingBox()).y).toBeGreaterThan(skip.y + skip.height)
    expect(await loc('.crew-feed').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThan(2)
    await go('next-intro')
    await expect(loc('.film-caption')).toContainText('橘子研究所')
    await expect(loc('.film-location')).toContainText(route % 2 ? '旧金山' : '杭州')
    await expect(loc('.intro-office .living')).toHaveCount(1)
    await expect(loc('.intro-office')).toHaveCSS('opacity', '1')
    await go('next-intro')
    await expect(loc('.film-caption')).toContainText((route === 2 ? 8 : 4) + ' 张 A100')
    await go('next-intro')
    await expect(loc('.next-line')).toContainText('进入公司')
    await go('next-intro')
    await expect(loc('.board')).toBeVisible()
    expect(await saved()).toMatchObject({
      origin: route,
      region: route % 2,
      name: '橘子研究所',
      turn: 1,
      ap: 8,
      model: 0,
      orders: [],
    })
    await expect(loc('.desk-words b')).toHaveText('陈川')
    const noCards = await saved()
    expect(noCards.gpu).toBe(0)
    await loc('.desk-replies [data-go="rent"]').click()
    await expect(loc('.first-picks button')).toHaveCount(route === 2 ? 3 : 2)
    const quantity = route === 2 ? 8 : 2
    await go('initial-' + quantity)
    expect(await saved()).toEqual(noCards)
    await loc('[data-act="gpu' + quantity + '"]').click()
    await expect(loc('.desk-words b')).toHaveText('林澈')
    expect(await saved()).toMatchObject({ gpu: quantity, cash: noCards.cash, ap: 8 })
    expect((await saved()).tutorial.literacy).toBe(level)
    await expect(loc('.try-token')).toHaveCount(0)
    if (!level) await expect(loc('.desk-words p')).toContainText('10 亿个参数')
    else await expect(loc('.desk-words p')).not.toContainText('10 亿个参数')
    await go('first-compare')
    await expect(loc('.desk-words b')).toHaveText('陈川')
    await page.waitForTimeout(280)
    await expect(loc('.desk-skip')).toHaveCount(0)
    if (width !== 1440) {
      const original = await saved()
      const size = route === 2 ? 1 : 3
      await go('first-' + size)
      await expect(loc('#param-size')).toHaveValue(String(size))
      await expect(loc('#param-tokens')).toHaveValue(size === 1 ? '20' : '40')
      await expect(loc('.coach-target[data-field="tokens"]')).toBeVisible()
      expect(await saved()).toEqual(original)
      if (level === 1) await expect(loc('.lesson-note')).toHaveCount(0)
      else await expect(loc('.lesson-note')).toContainText(size === 1 ? '200 亿' : '400 亿')
    }
    if (width === 1440) {
      const original = await saved()
      await page.goto(url + '?title')
      await expect(loc('[data-go="resume"]')).toContainText('橘子研究所')
      await go('new')
      await go('begin')
      await expect(loc('[data-go="begin-confirmed"]')).toBeVisible()
      await page.keyboard.press('Escape')
      await go('title')
      await go('resume')
      expect(await saved()).toEqual(original)
      await page.goto(url + '?title')
      await expect(loc('.title-screen')).toBeVisible()
      await go('new')
      await go('origin-3')
      await expect(loc('.start-guide')).toHaveCount(0)
      await go('begin')
      await go('begin-confirmed')
      await expect(loc('.film-caption b')).toHaveText('我', { timeout: 8500 })
      await go('skip-intro')
      await expect(loc('.board')).toBeVisible()
      expect((await saved()).origin).toBe(3)
      expect((await saved()).coaching).toBe(true)
      await expect(loc('.desk-words b')).toHaveText('陈川')
    }
    await page.close()
    console.log('标题、持续播放、选角、剧情、经营通过', width, route)
  }
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
