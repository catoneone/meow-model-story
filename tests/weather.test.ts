import { test } from 'node:test'
import assert from 'node:assert/strict'
import { climate, outside } from '../src/weather.ts'

test('city and calendar change the weather without consuming gameplay randomness', () => {
  for (const region of [0, 1]) {
    assert.equal(climate(region, 1).cloudy, false)
    const months = Array.from({ length: 12 }, (_, n) => climate(region, n + 1))
    assert.equal(new Set(months.map((c) => c.season)).size, 4)
    assert.ok(months.some((c) => c.cloudy))
    assert.equal(
      months.some((c) => c.weather === 'snow'),
      !region,
    )
    assert.equal(
      months.some((c) => c.weather === 'fog'),
      !!region,
    )
  }
  assert.equal(climate(0, 2).weather, 'snow')
  assert.equal(climate(0, 7).weather, 'rain')
  assert.equal(climate(1, 7).weather, 'fog')
  assert.equal(climate(1, 13).weather, 'rain')
  assert.equal(climate(0, 11).weather, 'leaves')
})

test('each window has its own clip, seasonal layer and single weather switch', () => {
  const ids = new Set<string>()
  for (const city of ['hz', 'sf'])
    for (const room of ['loft', 'lab', 'hq'])
      for (const zone of ['', 'wing-']) {
        const scene = zone + city + '-' + room
        for (const turn of [1, 4, 7, 11]) {
          const art = outside(scene, turn)
          assert.ok(art.includes('weather-view'))
          const clip = art.match(/clipPath id="([^"]+)"/)?.[1]
          assert.ok(clip)
          assert.ok(art.includes('clip-path="url(#' + clip + ')"'))
          assert.ok(!ids.has(clip))
          ids.add(clip)
          assert.equal(art.match(/data-go="sky"/g)?.length, 1)
          assert.ok(!/NaN|undefined/.test(art))
        }
      }
})

test('the ferry and the weather share one window clip behind the cast', async () => {
  const { livingRoom } = await import('../src/loft.ts')
  const room = livingRoom(2)
  const start = room.indexOf('<g clip-path="url(#glass-')
  const end = room.indexOf('</svg>', start)
  const glass = room.slice(start, end)
  assert.ok(start >= 0 && end > start)
  for (const layer of ['ferry', 'wx-fall snow', 'day-sky', 'highrise']) {
    assert.ok(glass.includes('class="' + layer + '"'))
  }
  assert.ok(room.indexOf('class="performers') > end)
})
