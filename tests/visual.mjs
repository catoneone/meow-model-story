import { openTools } from './open-tools.mjs'
import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
await mkdir('test-results', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage()
page.on('pageerror', (err) => console.log(err))
await page.goto(pathToFileURL('index.html').href)
await page.evaluate(() => document.fonts.ready)
if (process.env.PLAY)
  for (const key of ['new', 'begin', 'skip-intro']) await page.locator('[data-go="' + key + '"]').click()
if (process.env.PLAY) await openTools(page)
for (const arg of process.argv.slice(2)) {
  const [width, height, panel] = arg.split('x')
  await page.setViewportSize({ width: +width, height: +height })
  if (panel)
    await page
      .locator('[data-go="' + panel + '"]:visible')
      .last()
      .click({ timeout: 2000 })
  await page.screenshot({ path: 'test-results/' + arg + '.png', animations: 'disabled', fullPage: true })
  if (panel) await page.keyboard.press('Escape')
  console.log(arg, await page.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]))
}
await browser.close()
