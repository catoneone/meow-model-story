import { openTools } from './open-tools.mjs'
import { chromium, expect } from '@playwright/test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { season } from '../design/keepsake/season.ts'
import { puzzles } from '../src/practicals.ts'
import { startTrial } from '../src/experiments.ts'
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
const key = 'model-story.v2.auto'
const errors = []
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 680],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
    page.setDefaultTimeout(4000)
    page.on('pageerror', (e) => errors.push(e))
    await page.goto(pathToFileURL('index.html').href)
    const save = season()
    await page.evaluate(([key, s]) => localStorage.setItem(key, JSON.stringify(s)), [key, save])
    const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
    const loc = (selector) => page.locator(selector)
    const go = (k) =>
      loc(
        'dialog[open] [data-go="' +
          k +
          '"]:visible,body:not(:has(dialog[open])) [data-go="' +
          k +
          '"]:visible',
      )
        .first()
        .click()
    const fit = async (name) => {
      const spill = await loc('.modal-body').evaluate((el) =>
        Math.max(el.scrollWidth - el.clientWidth, document.body.scrollWidth - innerWidth),
      )
      assert.ok(spill <= 1, name + ' ' + width + ' ' + spill)
    }
    await openTools(page)
    await go('rd')
    await go('tree')
    await go('atlas-switch')
    await expect(loc('.atlas-toggle')).toHaveAttribute('aria-pressed', 'true')
    await fit('tree')
    for (const id of ['calibrate', 'prefer', 'refuse', 'sdk', 'pack', 'data', 'zero']) {
      const opening = loc('[data-go="experiment-' + id + '"]')
      await opening.scrollIntoViewIfNeeded()
      await opening.click()
      await fit(id)
      if (id === 'refuse') await go('paper-refuse')
      if (id === 'data') {
        await loc('[data-knob=x]').fill('74')
        await loc('[data-knob=y]').fill('31')
        await loc('[data-sim=speed]').click()
        await expect(loc('[data-badge]')).toContainText('实验通过')
        await fit(id + ' pass')
        await go('tree')
        await expect(loc('[data-go="experiment-data"]')).toHaveAttribute('data-trial', 'done')
        continue
      }
      const p = puzzles[id]
      const t = startTrial(id)
      const mark = (i) => go('try-mark-' + i)
      if (id === 'calibrate') {
        await go('try-check')
        await expect(loc('.xp-correct')).toBeVisible()
        await go('try-level-70')
      } else if (p.mode === 'order') {
        for (let n = 1; n <= t.items.length; n++) await mark(t.items.findIndex((x) => x.answer === n))
      } else if (p.mode === 'bin' || p.mode === 'pair') {
        for (const [i, it] of t.items.entries()) await go('try-mark-' + i + '-' + (it.answer ? 1 : 2))
      } else if (p.mode === 'pack' || p.mode === 'balance') {
        for (const [i, it] of t.items.entries())
          if ((id === 'pack' ? [7, 5, 4] : [7, 5]).includes(it.weight)) {
            if (id !== 'zero' || it.weight === 7 || i === t.items.findIndex((item) => item.weight === 5))
              await mark(i)
          }
      } else for (const [i, it] of t.items.entries()) if (it.answer) await mark(i)
      await go('try-check')
      await expect(loc('.xp-result')).toBeVisible()
      await fit(id + ' pass')
      await go('tree')
      await expect(loc('[data-go="experiment-' + id + '"]')).toHaveAttribute('data-trial', 'done')
    }
    const persisted = await state()
    assert.equal(persisted.trials.length, 7)
    assert.deepEqual([persisted.cash, persisted.ap, persisted.used], [save.cash, save.ap, save.used])
    await page.reload()
    await go('rd')
    await go('track-8')
    await expect(loc('[data-go=experiment-calibrate]')).toContainText('+25%')
    await page.keyboard.press('Escape')
    await go('calendar')
    await go('rank')
    await go('rank-lab')
    await loc('.lab-lineage summary').click()
    await expect(loc('.lab-steps>div')).toHaveCount(3)
    await fit('lab')
    await loc('[data-act=test-3-mmlu]').click()
    await page.reload()
    await go('calendar')
    await go('rank')
    await expect(loc('.score-table')).not.toContainText('橘子 · 理科生')
    await go('rank-lab')
    await expect(loc('.lab-test').first()).toContainText('27.2%')
    await loc('[data-act=share-3-mmlu]').click()
    assert.equal((await state()).trophies?.length ?? 0, 0)
    await page.reload()
    await go('rd')
    await go('tree')
    await go('atlas-switch')
    const sim = (key) => loc('[data-sim="' + key + '"]').click()
    const pick = (key) => loc('[data-pick="' + key + '"]').click()
    const play = async (id, fn) => {
      await go('experiment-' + id)
      await fit(id)
      await fn()
      await expect(loc('[data-badge]')).toContainText('实验通过', { timeout: 10000 })
      assert.ok((await state()).practiced.includes(id))
      await fit(id + ' 完成')
      await go('tree')
      await expect(loc('[data-go="experiment-' + id + '"]')).toHaveAttribute('data-trial', 'done')
    }
    await play('tokenizer', async () => {
      for (const id of ['0-3', '0-4', '0-0', '0-1', '3-0', '3-1', '5-2', '5-3']) await pick(id)
    })
    await play('checkpoint', async () => {
      for (const id of [0, 2, 3, 5, 7, 9]) await pick(id)
    })
    await play('agent', async () => {
      await sim('speed')
      await sim('slot0')
      await sim('slot2')
    })
    await play('textbook', async () => {
      const canvas = loc('.lab-sort canvas')
      await canvas.scrollIntoViewIfNeeded()
      const box = await canvas.boundingBox()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + 34 + 0.35 * (box.width - 53), box.y + 12 + 0.33 * (box.height - 37), {
        steps: 5,
      })
      await page.mouse.up()
      await sim('speed')
    })
    await play('warmup', async () => {
      await sim('pause')
      const before = await loc('[data-read=m1]').textContent()
      await loc('[data-knob=rate]').fill('6.0')
      await page.waitForTimeout(275)
      assert.equal(await loc('[data-read=m1]').textContent(), before)
      await sim('pause')
      await expect(loc('[data-tip]')).toContainText('Loss 冲高')
      await sim('undo')
      await loc('[data-knob=rate]').fill('3.0')
      await sim('auto')
      await sim('speed')
      await sim('speed')
      await sim('pause')
    })
    await go('atlas-switch')
    await go('node-warmup')
    const saved = await state()
    await loc('[data-act=rd-warmup]').click()
    await expect(loc('[data-go=hold-warmup]')).toBeVisible()
    assert.equal((await state()).tech.warmup, undefined)
    await page.reload()
    await go('rd')
    await loc('.study-list [data-go=node-warmup]').click()
    await go('withdraw-warmup')
    const cleared = await state()
    for (const key of ['used', 'cash', 'ap']) assert.equal(saved[key], cleared[key])
    assert.deepEqual(saved.life.labUsed, cleared.life.labUsed)
    const config = loc('[data-funding=warmup]')
    await config.locator('summary').click()
    await config.locator('[data-budget=staff]').fill('2')
    await config.locator('[data-budget=hours]').fill('600')
    await expect(config.locator('[data-forecast]')).toContainText('月底完成')
    await loc('[data-act=rd-warmup]').click()
    await go('hold-warmup')
    assert.equal((await state()).used, saved.used)
    await config.locator('[data-budget=staff]').fill('2')
    await config.locator('[data-budget=hours]').fill('600')
    await go('assign-warmup')
    assert.equal((await state()).used, saved.used + 600)
    await page.keyboard.press('Escape')
    await go('settle')
    await go('commit')
    assert.equal((await state()).tech.warmup, 1)
    await expect(loc('.study-report')).toContainText('学习率')
    console.log('实时实验、纸上推演、折扣存档、撤回与结算、3B 评测与公开通过', width)
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
