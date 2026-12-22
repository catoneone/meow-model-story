// This function is inlined into the document so the first paint needs no network round trip.
export async function boot({ packs, css, js }) {
  const root = document.getElementById('boot')
  const rail = root.querySelector('.rail')
  const fill = root.querySelector('.fill')
  const pct = root.querySelector('.pct')
  const message = root.querySelector('.message')
  const button = root.querySelector('button')
  let language = new URLSearchParams(location.search).get('lang')
  try { language ||= JSON.parse(localStorage.getItem('model-story.v2.language')) } catch {}
  const en = (language || document.documentElement.dataset.defaultLanguage) === 'en'
  if (en) {
    root.setAttribute('aria-label', 'Loading game')
    document.documentElement.lang = 'en'
    document.title = 'Meow Model Story'
    const caption = root.querySelector('.caption')
    caption.textContent = document.title
    caption.style.cssText = 'letter-spacing:-.03em;font-size:clamp(21px,7vw,30px)'
    rail.setAttribute('aria-label', 'Loading progress')
    message.textContent = 'Opening the office'
    button.textContent = 'Retry'
  }
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  let current = -1
  function show(value) {
    if (value <= current) return
    current = value
    rail.setAttribute('aria-valuenow', value)
    pct.textContent = value + '%'
    fill.style.width = pct.textContent
  }
  const total = packs.reduce((s, p) => s + p.size, 0)
  const high = new Map()
  const urls = new Map()
  const types = { woff2: 'font/woff2', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml' }
  const pending = new Set(packs)
  const cache = await (async () => {
    try {
      return await caches.open('model-story.art.v1')
    } catch {
      return null
    }
  })()
  function update(p, n) {
    high.set(p, Math.max(n, high.get(p) || 0))
    show(Math.min(96, Math.floor(([...high.values()].reduce((s, v) => s + v, 0) * 96) / total)))
  }
  async function read(path, p, retry) {
    const controller = new AbortController()
    let timer
    function reset() {
      clearTimeout(timer)
      timer = setTimeout(() => controller.abort(), 25000)
    }
    try {
      reset()
      const r = await fetch(path, { cache: retry ? 'reload' : 'force-cache', signal: controller.signal })
      if (!r.ok) throw Error('HTTP ' + r.status)
      if (!p || !r.body) return await r.blob()
      const reader = r.body.getReader()
      const parts = []
      let received = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        reset()
        parts.push(value)
        received += value.byteLength
        update(p, received)
      }
      return new Blob(parts)
    } finally {
      clearTimeout(timer)
    }
  }
  async function load(p, retry) {
    let data
    if (cache && !retry)
      data = await cache
        .match(p.path)
        .then((r) => r?.blob())
        .catch(() => null)
    const cached = data?.size === p.size
    if (!cached) data = await read(p.path, p, retry)
    if (data.size !== p.size) throw Error('Incomplete download')
    if (globalThis.crypto?.subtle) {
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await data.arrayBuffer()))
      const fingerprint = Array.from(digest.slice(0, 10), (v) => v.toString(16).padStart(2, '0')).join('')
      if (!p.path.includes(fingerprint)) throw Error('Bad download')
    }
    if (cache && !cached) cache.put(p.path, new Response(data)).catch(() => {})
    let offset = 0
    for (const [name, size] of p.files) {
      const blob = data.slice(offset, offset + size, types[name.split('.').pop()])
      urls.set(name, URL.createObjectURL(blob))
      offset += size
    }
    pending.delete(p)
    update(p, p.size)
  }
  async function again(task) {
    try {
      return await task(false)
    } catch {
      await sleep(650)
      return task(true)
    }
  }
  function retry(label) {
    message.textContent = label
    button.hidden = false
    return new Promise((resolve) => {
      button.onclick = () => {
        button.hidden = true
        resolve()
      }
    })
  }
  async function prepare() {
    let sheet
    do {
      message.textContent = en ? 'Loading game assets' : '正在加载游戏资源'
      const queue = [...pending]
      async function worker() {
        while (queue.length) {
          const p = queue.shift()
          try {
            await again((r) => load(p, r))
          } catch {}
        }
      }
      await Promise.all([
        ...(sheet
          ? []
          : [
              again(async (r) => {
                const text = await (await read(css, null, r)).text()
                if (!text.includes('@font-face')) throw Error('Missing stylesheet')
                sheet = text
              }).catch(() => {}),
            ]),
        ...Array.from({ length: 4 }, worker),
      ])
      if (sheet && !pending.size) break
      await retry(en ? 'Some files failed to load' : '部分资源未加载，点击重试')
    } while (true)
    message.textContent = en ? 'Setting up your office' : '正在布置办公室'
    show(97)
    const style = document.createElement('style')
    style.textContent = sheet.replace(
      /assets\/[a-f0-9]{20}\.(woff2|webp|png|svg)/g,
      (name) => urls.get(name) ?? name,
    )
    document.head.append(style)
    const ready = new Set()
    // Decode the visible scene only. All other images and font slices are already local.
    function warm() {
      for (const el of document.querySelectorAll('#app,#app *,dialog[open],dialog[open] *')) {
        if (!el.getClientRects().length) continue
        const bg = getComputedStyle(el).backgroundImage
        for (const match of bg.matchAll(/blob:[^"')\s]+/g)) ready.add(match[0])
      }
    }
    await new Promise((resolve, reject) => {
      const game = document.createElement('script')
      game.onload = resolve
      game.onerror = reject
      game.src = js
      document.body.append(game)
    })
    if (!document.getElementById('app').firstElementChild) throw Error('Game did not start')
    await frame()
    warm()
    show(99)
    await Promise.all([
      document.fonts?.ready,
      ...[...ready].map((src) => {
        const img = new Image()
        img.src = src
        return img.decode?.().catch(() => {})
      }),
    ])
    await frame()
    show(100)
    message.textContent = en ? 'Ready!' : '准备就绪'
    await sleep(190)
    root.style.opacity = '0'
    await sleep(300)
    root.remove()
    if (cache) {
      const keep = new Set(packs.map((p) => new URL(p.path, location.href).href))
      cache
        .keys()
        .then((keys) => Promise.all(keys.filter((k) => !keep.has(k.url)).map((k) => cache.delete(k))))
        .catch(() => {})
    }
  }
  try {
    await prepare()
  } catch {
    await retry(en ? 'Couldn’t load the game' : '启动中断，请重新加载')
    location.reload()
  }
}
