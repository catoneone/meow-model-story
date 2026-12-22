import { openTools } from './open-tools.mjs'
// Follow actual player controls for both regions, saving to isolated browser profiles.
import { chromium, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
await mkdir('test-results', { recursive: true })
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
const errors = []
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 670],
  ]) {
    for (const region of [0, 1]) {
      const page = await browser.newPage({
        viewport: { width, height },
        reducedMotion: width === 1440 ? 'no-preference' : 'reduce',
      })
      page.setDefaultTimeout(4000)
      page.on('pageerror', (e) => errors.push(String(e)))
      await page.goto(new URL('../index.html', import.meta.url).href)
      const go = (key) => page.locator(`[data-go="${key}"]:visible`).first().click()
      const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('model-story.v2.auto')))
      await go('new')
      if (region) await go('region-1')
      await go('begin')
      await go('skip-intro')
      await openTools(page)
      const from = await state()
      const scene = page.locator('.workplace .living')
      for (const site of [0, 1, 2, 0]) {
        const old = await state()
        if (site !== old.lease.site) {
          await page.locator('.workplace .location').click()
          await go('lease-' + site)
          await expect(page.locator('[aria-pressed=true].rental')).toHaveCount(1)
          expect(
            await page.locator('.modal-body').evaluate((n) => n.scrollWidth - n.clientWidth),
          ).toBeLessThanOrEqual(1)
          if (site === 2) await page.screenshot({ path: `test-results/lease-${region}-${width}.png` })
          await page.locator(`[data-act="move${site}"]`).click()
          const current = await state()
          expect(current.ap).toBe(old.ap)
          expect(current.cash).toBe(old.cash - ([1, 3, 9][site] * (region ? 36000 : 16000)) / 2)
          expect(current.lease).toEqual({ site, morale: 70, wings: 0 })
          await page.reload()
          expect(await state()).toMatchObject({ cash: current.cash, lease: current.lease, ap: current.ap })
        }
        await expect(scene).toHaveClass(new RegExp((region ? 'sf-' : 'hz-') + ['loft', 'lab', 'hq'][site]))
        await expect(scene.locator('.cel')).toHaveCount(5)
        expect(
          await scene
            .locator('.cel')
            .evaluateAll((els) => els.every((e) => getComputedStyle(e).backgroundImage.startsWith('url('))),
        ).toBeTruthy()
        if (site === 0 && old.lease.site === 2) break
        if (width === 1440) {
          await go('office')
          const room = page.locator('dialog .living')
          for (const [name, link] of [
            ['p1', 'rd'],
            ['p2', 'orders'],
            ['p3', 'calendar'],
            ['p4', 'rent'],
          ]) {
            await room.locator('.' + name).click()
            await expect(room.locator('.actor-message')).toHaveAttribute('data-go', link)
          }
          await room.locator('.cat').click()
          await expect(room.locator('.cast-cat')).not.toHaveAttribute('data-frame', '0')
          await page.keyboard.press('Escape')
        } else {
          await expect(page.locator('body')).toHaveClass(/still/)
          await scene.locator('.p3').click()
          await expect(scene.locator('.actor-message')).toBeInViewport()
          await expect(scene.locator('.cast-lead')).not.toHaveAttribute('data-frame', '0')
          await scene.locator('.actor-message').click()
          await expect(page.locator('.calendar-shell')).toBeVisible()
          await page.keyboard.press('Escape')
        }
      }
      expect((await state()).ap).toEqual(from.ap)
      console.log('租赁、搬家、角色互动、读档通过', region, width)
      await page.close()
    }
  }
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
