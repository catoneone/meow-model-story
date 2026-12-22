import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 1420 },
    reducedMotion: 'reduce',
    deviceScaleFactor: 1.5,
  })
  page.setDefaultTimeout(4000)
  await page.goto(pathToFileURL('index.html').href)
  await page.evaluate(() => document.fonts.ready)
  for (const key of ['new', 'begin', 'skip-intro']) await page.locator('[data-go="' + key + '"]').click()
  await page.locator('.model[data-go="tree"]').click()
  await page.addStyleTag({
    content: '.sheet-tree{max-height:none!important}.sheet-tree .modal-body{overflow:visible!important}',
  })
  await page.mouse.move(0, 0)
  await page.locator('.sheet-tree').screenshot({ path: 'docs/科技树.png', animations: 'disabled' })
} finally {
  await browser.close()
}
