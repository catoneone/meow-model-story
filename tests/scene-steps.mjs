import { expect } from '@playwright/test'
export async function readScene(page) {
  const box = page.locator('.story-caption')
  const answers = page.locator('.story-answers')
  for (let i = 0; i < 10 && (await answers.isHidden()); i++) await box.click()
  await expect(answers).toBeVisible()
}
export async function answer(page, id) {
  await readScene(page)
  await page.locator('.story-answers [data-go="' + id + '"]').click()
  await expect(page.locator('.story-stage.resolved')).toBeVisible()
  await expect(page.locator('.story-answer')).toHaveCount(0)
  const box = page.locator('.resolved .story-caption')
  if ((await box.locator('.story-more').textContent()) === '···') await box.click()
  if (await box.count()) await box.click()
}
