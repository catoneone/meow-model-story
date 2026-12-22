import { chromium, expect } from '@playwright/test'
import { openTools } from './open-tools.mjs'
import { chooseLanguage, tr } from '../src/locale/index.ts'
import { names } from '../src/cards.ts'

const url = new URL(process.argv[2] || '../index.html', import.meta.url)
url.searchParams.delete('lang')
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
try {
  chooseLanguage('en')
  for (const label of names) expect(tr(label)).not.toMatch(/[\u3400-\u9fff]/)
  expect(tr('3B 有 30 亿个参数。')).toContain('three billion')
  expect(tr('1 张 · 2 个月')).toBe('1 GPU · 2 mo')
  chooseLanguage('zh')
  expect(tr('继续游戏')).toBe('继续游戏')
  for (const width of [375, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: 820 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(6000)
    const show = async (addr) => {
      await page.goto(addr)
      await page.locator('#boot').waitFor({ state: 'detached', timeout: 30000 })
    }
    const go = (action) => page.locator(`[data-go="${action}"]:visible`).first().click()
    const lang = (code) => page.locator(`[data-language="${code}"]:visible`).last().click()
    const auto = () => page.evaluate(() => JSON.parse(localStorage.getItem('model-story.v2.auto')))
    await show(url.href)
    await expect(page.locator('.title-actions')).toContainText('新游戏')
    await lang('en')
    await expect(page).toHaveTitle('Meow Model Story')
    await show(url.href)
    await expect(page.locator('.title-actions')).toContainText('New Game')
    await go('new')
    await expect(page.locator('#start-name')).toHaveValue('Meow Labs')
    await go('random-name')
    await expect(page.locator('#start-name')).toHaveValue(/^[A-Za-z0-9 ]+$/)
    await page.locator('#start-name').fill('月亮 Lab')
    await go('begin')
    await expect(page.locator('body')).toContainText('ChatGPT just dropped')
    await go('skip-intro')
    await openTools(page)
    const before = await auto()
    expect(before.name).toBe('月亮 Lab')
    await go('settings')
    await lang('zh')
    await expect(page.locator('dialog[open]')).toContainText('游戏音效')
    await lang('en')
    await expect(page.locator('dialog[open]')).toContainText('Sound')
    expect(await auto()).toEqual(before)
    await show(url.href + '?lang=zh')
    await expect(page.locator('.title-actions')).toContainText('继续游戏')
    await show(url.href + '?lang=en')
    await expect(page.locator('.title-actions')).toContainText('Continue')
    await go('resume')
    await expect(page.locator('#app')).toContainText('月亮 Lab')
    expect((await auto()).turn).toBe(before.turn)
    expect(errors).toEqual([])
    console.log('Language, links and save compatibility OK', width)
    await page.close()
  }
} finally {
  await browser.close()
}
