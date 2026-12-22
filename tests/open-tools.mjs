// Load a late-game save fixture for unrelated legacy scenarios. No bypass in the UI.
import { allFeatures } from '../src/tutorial.ts'
export async function openTools(page) {
  const noCards = await page.evaluate(
    () => JSON.parse(localStorage.getItem('model-story.v2.auto') || '{}').gpu === 0,
  )
  if (noCards) {
    await page.locator('.desk-replies [data-go="rent"]').click()
    await page.locator('.first-picks button').last().click()
    await page.locator('.first-fleet [data-act]').click()
  }
  await page.evaluate((open) => {
    const key = 'model-story.v2.auto'
    const s = JSON.parse(localStorage.getItem(key))
    delete s.coaching
    s.tutorial = { open, seen: [], quiet: true }
    localStorage.setItem(key, JSON.stringify(s))
  }, allFeatures)
  await page.reload()
  await page.locator('#boot').waitFor({ state: 'detached', timeout: 30000 })
}
