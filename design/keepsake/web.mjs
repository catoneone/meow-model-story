import { boot } from './boot.js'
import { readFile, mkdir, writeFile, readdir, unlink } from 'node:fs/promises'
import { createHash } from 'node:crypto'

// Small, deterministic pixel skyline. It is part of the initial HTML.
export function skyline() {
  let seed = 202212
  function rand(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed * n) / 4294967296)
  }
  const bands = ['#4c4165', '#282944', '#16192f']
  let svg = ''
  bands.forEach((color, layer) => {
    let outline = '',
      lights = '',
      lamps = ''
    for (let x = -4; x < 640;) {
      const w = 12 + rand(22)
      const h = 12 + (2 - layer) * 9 + rand(12) + Math.floor((Math.abs(x - 320) / 320) * (15 + rand(50)))
      const top = 110 - h
      outline += `M${x} 110V${top}h${w}V110z`
      if (rand(3) === 1) outline += `M${x + 4} ${top}v-4h7v4z`
      if (h > 43 && rand(3) === 1) {
        outline += `M${x + 5} ${top}v-13h1v13z`
        lamps += `M${x + 5} ${top - 14}h1v2h-1z`
      }
      for (let y = top + 5; y < 109; y += 5)
        for (let a = x + 3; a < x + w - 2; a += 5) {
          if (rand(9) === 0) lights += `M${a} ${y}h2v2h-2z`
        }
      x += w + rand(3)
    }
    svg += `<path fill="${color}" d="${outline}"/><path fill="#ffce91" opacity="${[0.24, 0.62, 0.42][layer]}" d="${lights}"/><path class="blink" fill="#ff9987" d="${lamps}"/>`
  })
  return svg
}
export async function publishFiles(screen) {
  const international = process.argv.includes('--international')
  const dir = international ? 'sites/international/dist/' : 'sites/meow-model-story/dist/'
  await mkdir(dir + 'assets', { recursive: true })
  const files = new Map()
  function file(data, ext, folder = '') {
    const path = folder + createHash('sha256').update(data).digest('hex').slice(0, 20) + '.' + ext
    files.set(path, data)
    return path
  }
  let html = screen
    .replace('<head>', '<head><meta name="robots" content="noindex,nofollow">')
    .replace(
      /data:(?:image|font|application)\/(png|webp|woff2|jpeg|svg\+xml);base64,([A-Za-z0-9+/=]+)/g,
      (_, ext, data) => file(Buffer.from(data, 'base64'), ext === 'svg+xml' ? 'svg' : ext, 'assets/'),
    )
    .replace(
      /<style>([\s\S]*?)<\/style>/,
      (_, css) =>
        `<link rel="stylesheet" href="${file(css + '\nbutton[data-go="edition"],button[data-go="compare"],.ks-restore{display:none!important}', 'css')}">`,
    )
    .replace(/<script>([\s\S]*?)<\/script>/, (_, js) => `<script defer src="${file(js, 'js')}"></script>`)
  if (
    screen.includes('界面试玩版只在本页') ||
    !screen.includes('model-story.v2.') ||
    html.includes('<script>') ||
    html.length > 120000
  )
    throw Error('Unexpected production bundle: ' + html.length)
  const packs = []
  const assets = [...files].filter(([name]) => name.startsWith('assets/') && !name.endsWith('.svg'))
  const icon = [...files].find(([name]) => name.endsWith('.svg'))[1]
  let group = []
  function flush() {
    if (!group.length) return
    const data = Buffer.concat(group.map(([, v]) => v))
    const path = file(data, 'bin', 'assets/')
    packs.push({ path, size: data.length, files: group.map(([name, v]) => [name, v.length]) })
    group = []
  }
  for (const [name, bytes] of assets) {
    if (
      group.length &&
      (group[0][0].endsWith('woff2') !== name.endsWith('woff2') ||
        group.reduce((s, [, v]) => s + v.length, 0) + bytes.length > 3600000)
    )
      flush()
    group.push([name, bytes])
    files.delete(name)
  }
  flush()
  const css = [...files.keys()].find((n) => n.endsWith('.css'))
  const js = [...files.keys()].find((n) => n.endsWith('.js'))
  const splash = (await readFile(new URL('./boot.html', import.meta.url), 'utf8'))
    .replace('__SKYLINE__', skyline())
    .replace('__BUDDY__', icon.toString())
  html = html
    .replace(`<link rel="stylesheet" href="${css}">`, `<link rel="preload" as="script" href="${js}">`)
    .replace('<body>', () => '<body>' + splash)
    .replace(
      `<script defer src="${js}"></script>`,
      () => `<script>(${boot.toString()})(${JSON.stringify({ packs, css, js })})</script>`,
    )
    .replace('<noscript>', '<noscript><style>#boot{display:none}body{color:white}</style>')
  if (html.includes('rel="stylesheet"') || !html.includes('<script>(async function boot'))
    throw Error('Loader not installed')
  if (international) {
    const title = 'Meow Model Story · AI Startup Simulator'
    const description = 'Four founders, one cat, zero GPUs. Go back to December 2022 and run an AI startup in this free pixel-art browser game.'
    html = html
      .replace('<html lang="zh-CN">', '<html lang="en" data-default-language="en">')
      .replace('<meta name="robots" content="noindex,nofollow">', '')
      .replace(/<title>.*?<\/title>/, '<title>' + title + '</title>')
      .replace(/<meta name="description"[^>]+>/, [
        '<meta name="description" content="' + description + '">',
        '<meta property="og:title" content="' + title + '">',
        '<meta property="og:description" content="' + description + '">',
        '<meta property="og:type" content="website">',
        '<meta name="twitter:card" content="summary_large_image">',
      ].join('\n'))
      .replace('请开启 JavaScript 来运行大模型物语。', 'Enable JavaScript to play Meow Model Story.')
    if (!html.includes('data-default-language="en"') || html.includes('noindex'))
      throw Error('International entry point missing')
  }
  files.set('index.html', html)
  for (const [path, data] of files) await writeFile(dir + path, data)
  // Retire only previous fingerprinted outputs from this dedicated web build.
  for (const folder of ['', 'assets/'])
    for (const name of await readdir(dir + folder)) {
      if (/^[a-f0-9]{20}\.(js|css|png|webp|woff2|jpeg|svg|bin)$/.test(name) && !files.has(folder + name))
        await unlink(dir + folder + name)
    }
  console.log('Web release:', files.size, 'files, HTML', html.length)
}
