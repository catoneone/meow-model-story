import { answer } from './scene-steps.mjs'
import { openTools } from './open-tools.mjs'
import { chromium, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('test-results', { recursive: true })
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
const errors = []
async function testScreen(width, height, file) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(3000)
  page.on('pageerror', (err) => errors.push(err))
  await page.goto(file)
  await page.evaluate(() => document.fonts.ready)
  const key = 'model-story.v2.auto'
  const state = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)
  const btn = (attr, val) =>
    page
      .locator(
        'dialog[open] [' +
          attr +
          '="' +
          val +
          '"]:visible, body:not(:has(dialog[open])) [' +
          attr +
          '="' +
          val +
          '"]:visible',
      )
      .last()
  const go = (v) => btn('data-go', v).click()
  const act = (v) => btn('data-act', v).click()
  const back = () => page.keyboard.press('Escape')
  const shot = (id) =>
    page.screenshot({ path: 'test-results/' + id + '-' + width + '.png', animations: 'disabled' })
  const check = async (label) => {
    const extra = await page.evaluate(() => {
      const sheet = document.querySelector('.modal-body')
      const body = document.body
      return Math.max(body.scrollWidth - innerWidth, sheet ? sheet.scrollWidth - sheet.clientWidth : 0)
    })
    assert.ok(extra <= 1, label + ' overflows ' + extra + 'px ' + width)
  }
  await check('welcome')
  await go('new')
  await go('region-1')
  await go('origin-2')
  await page.locator('#start-name').fill('云端测试')
  await expect(page.locator('#start-name')).toHaveValue('云端测试')
  await go('preview')
  await check('preview')
  await back()
  await go('region-0')
  await go('begin')
  await go('skip-intro')
  await openTools(page)
  assert.equal((await state()).gpu, 8)
  assert.equal((await state()).name, '云端测试')
  for (const id of [
    'rent',
    'finance',
    'goal',
    'history',
    'name',
    'log',
    'help',
    'office',
    'orders',
    'hire',
    'api',
    'rd',
    'settings',
  ]) {
    await go(id)
    await check(id)
    if (['history', 'rd', 'help', 'orders'].includes(id))
      await expect(page.locator('.modal-body')).not.toContainText(/中训练|RLVR|GRPO|后续历史节点/)
    await back()
  }
  await go('settings')
  await go('save')
  await back()
  assert.equal((await state()).orders.length, 0)
  assert.equal((await state()).model, 0)
  await go('rd')
  await go('tree')
  await check('tree')
  await expect(page.locator('.invention')).toHaveCount(6)
  await expect(page.locator('.tech-atlas')).not.toContainText(/中训练|蒸馏|GRPO|DPO|混合专家/)
  await expect(page.locator('.branch-clue')).toHaveCount(6)
  await shot('tree')
  await back()
  await go('train')
  await page.locator('[data-job="launch"]').click()
  await back()
  await go('settle')
  await go('commit')
  await shot('month')
  await page.reload()
  await expect(page.locator('#dialog-title')).toContainText('经营月报')
  await go('reviewed')
  await back()
  await expect(page.locator('.event-copy')).toBeVisible()
  await answer(page, 'choose-1')
  await go('train')
  await page.locator('#model-name').fill('橘子')
  await page.locator('[data-job="publish"]').click()
  assert.equal((await state()).archive[0].name, '橘子')
  await go('orders')
  await act('showcase')
  await act('order0')
  await act('order0')
  assert.equal((await state()).done, 1)
  await back()
  await go('rd')
  await go('tree')
  await go('node-sft')
  const beforeStats = (await state()).stats
  await act('rd-sft')
  await expect(page.locator('[data-act="rd-distill"]')).toHaveCount(0)
  await expect(page.locator('[data-act="rd-dpo"]')).toHaveCount(0)
  assert.deepEqual((await state()).stats, beforeStats)
  await back()
  await go('rd')
  await go('track-5')
  await act('rd-eval')
  await back()
  await go('settle')
  await expect(page.locator('.study-list')).toContainText('月底预计')
  await expect(page.locator('.study-list button')).toHaveCount(2)
  await go('commit')
  await expect(page.locator('.study-report')).toContainText('指令微调')
  await go('reviewed')
  await go('rd')
  await go('track-2')
  await expect(page.locator('[data-act="rd-distill"]')).toHaveCount(1)
  assert.equal((await state()).stats[0], 50)
  await back()
  await go('api')
  await go('plan-2')
  await page.locator('#cards').selectOption('2')
  await act('api2-2')
  await back()
  assert.equal((await state()).online, 2)
  await go('hire')
  await go('candidates')
  await act('hire4')
  await check('members')
  await go('departments')
  const lead = page.locator('[data-lead="1"]')
  await lead.locator('summary').click()
  await expect(lead.locator('[data-pick-lead="1"] [data-jewel="amethyst"]')).toHaveCount(1)
  await expect(lead.locator('[data-pick-lead="1"]')).toHaveText('林澈')
  if ((await state()).team.includes(4)) {
    await lead.locator('[data-pick-lead="5"]').click()
    await expect(lead.locator('[data-candidate="5"] .lead-person')).toContainText('实战型')
    await expect(lead.locator('[data-act="coach-5-1"]')).toContainText('管理 +1')
    assert.equal((await state()).life.leaders[0], -1)
    await lead.locator('[data-pick-lead="1"]').click()
  } else {
    await expect(lead.locator('[data-pick-lead="5"]')).toHaveCount(0)
  }
  await expect(lead.locator('[data-act="coach-1-2"]')).toHaveCount(0)
  const ap = (await state()).ap
  await go('assist-1-1')
  await expect(lead.locator('summary')).toContainText('亲自带队中')
  await expect(lead.locator('.shift-buttons b')).toHaveText('1')
  assert.equal((await state()).ap, ap - 1)
  assert.equal((await state()).life.assist[1], 1)
  await go('assist-1-0')
  assert.equal((await state()).ap, ap)
  await expect(lead.locator('summary')).not.toContainText('亲自带队中')
  await act('coach-1-1')
  await expect(lead.locator('summary')).toContainText('林澈')
  assert.equal((await state()).life.leaders[0], 1)
  await go('growth-1')
  await lead.locator('summary').click()
  await act('coach-1-0')
  await expect(lead.locator('summary')).toContainText('目标授权')
  await lead.locator('summary').click()
  await act('reclaim-1')
  await expect(lead.locator('summary')).toContainText('创始人兼管')
  await check('department leader')
  await back()
  // Trigger a high-profile contract review after testing a low-profile launch.
  const exposed = await state()
  assert.equal(exposed.risk[2], 0)
  exposed.turn = 7 // June 2023, H100 rentals open
  exposed.rep = 55
  exposed.risk[2] = 99
  await page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [key, exposed])
  await page.reload()
  await go('rent')
  await expect(page.locator('.contract-risk')).toContainText('99/100')
  await page.locator('[data-pick-chip="H100"]').click()
  assert.equal((await state()).pending, undefined)
  await act('switch-H100')
  await expect(page.locator('[data-act=cancelGPU]')).toBeVisible()
  await back()
  for (let j = 0; j < 1; j++) {
    await go('settle')
    await go('commit')
    await go('reviewed')
  }
  await shot('crisis')
  await answer(page, 'choose-1')
  await expect(page.locator('.trouble')).toBeVisible()
  await go('fix')
  await act('fix-ascend0')
  await check('recovery')
  await expect(btn('data-act', 'fix-ascend1')).toBeDisabled()
  for (let i = 0; i < 3; i++) {
    if (i) {
      await go('fix')
      if (i === 1) await act('fix-ascend1')
      else await expect(btn('data-go', 'hold-fix-ascend1')).toBeVisible()
    }
    await back()
    await go('settle')
    await go('commit')
    await go('reviewed')
    if ((await state()).event >= 0) await answer(page, 'choose-1')
    assert.equal((await state()).issues.ascend, i === 2 ? 2 : 1)
  }
  await go('settings')
  await go('load-confirm')
  await go('load')
  assert.equal((await state()).done, 0)
  await go('settings')
  await go('reset')
  await go('restart')
  await expect(page.locator('#start-name')).toBeVisible()
  await go('region-1')
  await go('origin-1')
  await go('begin')
  await go('skip-intro')
  await openTools(page)
  await go('rent')
  await page.locator('[data-pick-size="16"]').click()
  await act('gpu16')
  await back()
  assert.equal((await state()).gpu, 16)
  await go('settings')
  await go('name')
  await page.locator('#rename input').fill('北湾数据')
  await page.locator('#rename button[type=submit]').click()
  await page.reload()
  await expect(page.locator('.company')).toContainText('北湾数据')
  await check('in game')
  await shot('running')
  console.log('浏览器流程通过', width, height)
  await page.close()
}
try {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
    [320, 670],
  ]) {
    await testScreen(w, h, pathToFileURL('index.html').href)
  }
  assert.equal(errors.length, 0)
} finally {
  console.log('页面错误', errors)
  await browser.close()
}
