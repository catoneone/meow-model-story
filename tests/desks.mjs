import { openTools } from './open-tools.mjs'
// Use isolated Chrome profiles. Drive recruitment and inspect animations in real time.
import { chromium, expect } from '@playwright/test'
import * as G from '../src/game.ts'
import * as W from '../src/world.ts'

const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
const errors = []
const url = new URL('../index.html', import.meta.url).href
try {
  for (const width of [1440, 390, 320]) {
    const mobile = width !== 1440
    const page = await browser.newPage({
      viewport: { width, height: mobile ? 750 : 900 },
      reducedMotion: mobile ? 'reduce' : 'no-preference',
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(6000)
    const loc = (selector) => page.locator(selector)
    const go = (id) =>
      loc('[data-go="' + id + '"]:visible')
        .first()
        .click()
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('model-story.v2.auto')))
    await page.goto(url)
    await go('new')
    await go('begin')
    await go('skip-intro')
    await openTools(page)
    // Fixed opening roster with a successful first offer to 姜宁.
    await page.evaluate(
      (state) => localStorage.setItem('model-story.v2.auto', JSON.stringify(state)),
      G.init('喵算', 0, 0, 1),
    )
    await page.reload()
    const people = loc('.workplace .spot.person')
    expect(await people.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))).toEqual([
      '林澈',
      '许晴',
      '我',
      '陈川',
    ])
    if (!mobile) {
      await people.first().hover()
      expect(await people.first().evaluate((el) => getComputedStyle(el, '::after').content)).toBe('"林澈"')
      const sky = loc('.workplace .prop-sky')
      await sky.hover()
      expect(await sky.evaluate((el) => getComputedStyle(el, '::after').content)).toBe('none')
      await sky.click()
      await expect(loc('body')).toHaveClass(/wet/)
      await expect(loc('.loft-reaction')).toHaveCount(0)
      await sky.click()
      await expect(loc('body')).not.toHaveClass(/wet/)
      await loc('.workplace .cat').click()
      await expect(loc('.loft-reaction')).toHaveCount(0)
    }
    await go('zone-1')
    await expect(loc('.workplace .staff-cel')).toHaveCount(0)
    await expect(loc('.workplace .vacancy')).toHaveCount(4)
    await go('recruit-5')
    await loc('[data-act="hire4"]').click()
    await page.keyboard.press('Escape')
    const first = await state()
    expect(first.desks).toEqual([0, 1, 2, 3, -1, 4, -1, -1])
    expect(first.floor).toBe(1)
    await page.reload()
    const staff = loc('.workplace .staff[data-desk="5"]')
    await expect(staff).toHaveAttribute('aria-label', '姜宁')
    await staff.click()
    await expect(loc('.actor-message')).toHaveText(/姜宁/)
    await expect(loc('.actor-message')).toHaveAttribute('data-go', 'person-5')
    if (!mobile) {
      const cel = loc('.workplace .staff-cel[data-pid="5"]')
      await expect(cel).toHaveAttribute('data-action', 'work')
      await expect(cel).toHaveAttribute('data-frame', '3', { timeout: 12500 })
      await staff.click()
      await expect(cel).toHaveAttribute('data-action', 'caught')
      await expect(loc('.actor-message')).toHaveText(/这把打完/)
      expect(await state()).toEqual(first)
      await expect(cel).toHaveAttribute('data-action', 'work', { timeout: 3800 })
    }
    await loc('.actor-message').click()
    await expect(loc('.circle-profile .identity')).toContainText('姜宁')
    await go('finddesk-5')
    await expect(loc('.found-desk')).toHaveAttribute('data-name', '姜宁')
    await go('seats')
    await expect(loc('.desk-list .free')).toHaveCount(3)
    expect(await loc('.modal-body').evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThanOrEqual(1)
    await go('finddesk-2')
    await expect(loc('.found-desk')).toHaveClass(/p3/)
    expect((await state()).ap).toEqual(first.ap)
    console.log('指定工位、录用、读档、查看本人和返回工位通过', width)
    await page.close()
  }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(4000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  for (const region of [0, 1]) {
    for (const [site, size] of [8, 20, 48].entries()) {
      const s = G.init('喵算', region, 1, 19)
      if (site) G.act(s, 'move' + site)
      for (let i = 4; i < size; i++) W.join(s, i)
      await page.evaluate((s) => localStorage.setItem('model-story.v2.auto', JSON.stringify(s)), s)
      await page.reload()
      const seen = []
      for (let zone = 0; zone < [2, 3, 6][site]; zone++) {
        if (zone)
          await page
            .locator('[data-go="zone-' + zone + '"]')
            .first()
            .click()
        const room = page.locator('.workplace .living')
        // A new seat mask may appear in the scene, full-screen view and lease
        // cards simultaneously. A reference to another card's SVG clips the wrong desk.
        expect(
          await room.locator('.depth-plane').evaluateAll((planes) =>
            planes.every((plane) => {
              const id = plane.querySelector('clipPath')?.id
              return (
                id &&
                getComputedStyle(plane).clipPath.includes('#' + id) &&
                document.querySelectorAll('#' + id).length === 1 &&
                getComputedStyle(plane).pointerEvents === 'none'
              )
            }),
          ),
        ).toBe(true)
        if (!zone && site !== 1) {
          const states = await room.evaluate((node) => {
            const actor = node.querySelector('.cast-xu')
            const patch = node.querySelector('.window-coaster')
            const frame = actor.dataset.frame
            const pickup = actor.classList.contains('cast-pickups')
            actor.classList.remove('cast-pickups')
            const visibility = ['0', '6', '8'].map((f) => {
              actor.dataset.frame = f
              return getComputedStyle(patch).visibility
            })
            actor.dataset.frame = frame
            actor.classList.toggle('cast-pickups', pickup)
            return visibility
          })
          expect(states).toEqual(['hidden', 'visible', 'hidden'])
        }
        const drawn = await room.locator('.staff-cel').evaluateAll((els) =>
          els.map((e) => ({
            id: +e.dataset.pid,
            ready: getComputedStyle(e).backgroundImage.startsWith('url(') && e.clientHeight > 0,
          })),
        )
        for (const d of drawn) expect(d.ready).toBeTruthy()
        const seats = await room.locator('.staff').evaluateAll((els) =>
          els.map((e) => {
            const r = e.getBoundingClientRect()
            return {
              id: +e.dataset.go.slice(6),
              desk: +e.dataset.desk,
              name: e.dataset.name,
              clickable:
                document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('button') ===
                e,
            }
          }),
        )
        for (const [i, a] of seats.entries()) {
          const p = W.getPerson(s, s.desks[a.desk])
          expect(a).toMatchObject({ id: p.id, name: p.name, clickable: true })
          expect(drawn[i].id).toBe(p.id)
          seen.push(p.id)
        }
      }
      expect(new Set(seen)).toEqual(new Set(s.team.slice(4).map(W.pid)))
      console.log('满员工区、档案和点击区域通过', region, size)
    }
  }
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
