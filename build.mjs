import sharp from 'sharp'
import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { watch } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))

const scenes = [
  'future-atlas',
  'life-atlas',
  'startup-rooftop',
  'startup-portrait-cover',
  'startup-portraits',
  'startup-wordmark',
  'prologue-0',
  'prologue-1',
  'prologue-2',
  'prologue-3',
  'tech-0',
  'tech-1',
  'tech-2',
  'tech-3',
  'tech-4',
  'tech-5',
  'news-atlas',
  'heads',
  'peers',
  'colleagues',
  'noodles',
  'loft-sunset-v3',
  'loft-rain-v3',
  'cast-lin',
  'cast-xu',
  'cast-lead',
  'cast-chen-alpha',
  'cast-cat',
  'back-sf-loft',
  'cast-pickups',
  'cast-cat-inbetweens',
  'empty-hz-lab',
  'empty-sf-lab',
  'empty-hz-hq',
  'empty-sf-hq',
  'wing-loft',
  'wing-lab',
  'wing-hq',
  'wing-sf-loft',
  'wing-sf-lab',
  'wing-sf-hq',
  'wing-hz-night',
  ...Array.from({ length: 6 }, (_, i) => 'staff-sprites-' + i),
]
const selector = (key) => {
  if (key === 'heads') return '.heads-base'
  if (key.startsWith('cast-')) return '.cel.' + key
  if (key.startsWith('loft-'))
    return key.includes('rain')
      ? '.office-art.living .rain-art'
      : '.office-art.living .sun-art,.office-art.hz-loft:not(.living)'
  if (key.startsWith('back-')) return '.office-art.' + key.slice(5)
  if (key.startsWith('empty-')) return '.office-art.' + key.slice(6)
  if (key.startsWith('wing-') && key !== 'wing-hz-night') return '.office-art.' + key
  return '.' + key
}
// Find the transparent gutters in each hand-drawn sheet. Anchor every pose
// at the same desktop and elbow, even if the gutters are a few pixels uneven.
async function staffFrames(key, source) {
  const {
    data,
    info: { width, height },
  } = await source.clone().extractChannel('alpha').raw().toBuffer({ resolveWithObject: true })
  function cuts(hist) {
    const stride = hist.length / 5
    const edges = [0]
    for (let k = 1; k < 5; k++) {
      const mid = Math.round(stride * k)
      let best = mid
      for (let j = mid - 28; j <= mid + 28; j++)
        if (hist[j] + Math.abs(j - mid) < hist[best] + Math.abs(best - mid)) best = j
      edges.push(best)
    }
    return [...edges, hist.length]
  }
  const ys = new Uint32Array(height)
  for (let i = 0; i < data.length; i++) ys[Math.floor(i / width)] += data[i]
  const rows = cuts(ys)
  const pct = (n) => +(100 * n).toFixed(4) + '%'
  const result = []
  for (let r = 0; r < 5; r++) {
    const xs = new Uint32Array(width)
    for (let j = rows[r] * width; j < rows[r + 1] * width; j++) xs[j % width] += data[j]
    const cols = cuts(xs)
    const boxes = []
    for (let c = 0; c < 5; c++) {
      let x0 = width,
        x1 = 0,
        y0 = height,
        y1 = 0
      for (let y = rows[r]; y < rows[r + 1]; y++)
        for (let x = cols[c]; x < cols[c + 1]; x++) {
          if (data[y * width + x] < 110) continue
          x0 = Math.min(x0, x)
          x1 = Math.max(x1, x)
          y0 = Math.min(y0, y)
          y1 = Math.max(y1, y)
        }
      const w = x1 - x0 + 1,
        h = y1 - y0 + 1
      if (w < 120 || h < 155) throw new Error('Missing frame in ' + key)
      boxes.push({ x0, y0, w, h })
    }
    const base = boxes[0]
    boxes.forEach(({ x0, y0, w, h }, c) => {
      result.push(
        `.${key}.row-${r}[data-frame="${c}"]{left:${pct(0.5 - base.w / (2 * base.h))};width:${pct(w / base.h)};height:${pct(h / base.h)};background-size:${pct(width / w)} ${pct(height / h)};background-position:${pct(x0 / (width - w))} ${pct(y0 / (height - h))}}`,
      )
    })
  }
  return result.join('\n')
}
let assets
async function scenesCSS() {
  return (
    await Promise.all(
      scenes.map(async (key) => {
        const room = /^(loft-|back-|empty-|wing-)/.test(key)
        const source = sharp((room ? 'assets/office-v4/' : 'assets/') + key + '.png')
        const frames = key.startsWith('staff-sprites-') ? await staffFrames(key, source) : ''
        const webp = await source.webp({ quality: 94, effort: 4, smartSubsample: true }).toBuffer()
        return `${selector(key)}{background-image:url(data:image/webp;base64,${webp.toString('base64')})}${frames}`
      }),
    )
  ).join('\n')
}
// Include the original unicode ranges so the browser decodes only the glyphs a screen uses.
const scDir = 'node_modules/@fontsource-variable/noto-sans-sc/'
const latinDir = 'node_modules/@fontsource-variable/nunito/'
async function gameFonts() {
  const css = await readFile(scDir + 'index.css', 'utf8')
  const url = async (path) => 'data:font/woff2;base64,' + (await readFile(path)).toString('base64')
  const files = [...new Set([...css.matchAll(/url\(\.\/(files\/[^)]+)\)/g)].map((m) => m[1]))]
  const data = new Map(await Promise.all(files.map(async (file) => [file, await url(scDir + file)])))
  const chinese = css.replace(/url\(\.\/(files\/[^)]+)\)/g, (_, file) => 'url(' + data.get(file) + ')')
  const latin = await url(latinDir + 'files/nunito-latin-wght-normal.woff2')
  return `@font-face{font-family:Nunito;src:url(${latin}) format('woff2');font-weight:450 950;font-display:swap}
${chinese}`
}
const typography = gameFonts()
export async function standalone() {
  assets ??= scenesCSS()
  const bundle = await build({
    absWorkingDir: process.cwd(),
    entryPoints: ['src/main.ts'],
    bundle: true,
    write: false,
    minify: true,
    target: 'es2021',
    charset: 'utf8',
    legalComments: 'none',
    format: 'iife',
  })
  const licenses = await Promise.all(
    [
      'lucide',
      '@fontsource/fusion-pixel-12px-proportional-sc',
      '@fontsource/jetbrains-mono',
      '@fontsource-variable/noto-sans-sc',
      '@fontsource-variable/nunito',
    ].map((dir) => readFile('node_modules/' + dir + '/LICENSE', 'utf8')),
  )
  const packed = async (path, mime) => 'data:' + mime + ';base64,' + (await readFile(path)).toString('base64')
  const font = (key, file) =>
    packed(`node_modules/@fontsource/${key}/files/${key}-latin-${file}-normal.woff2`, 'font/woff2')
  const html = `<!DOCTYPE html>
<html lang="zh-CN"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#101426">
<meta name="description" content="经营一家四人 AI 创业公司，训练模型、争取订单，把第一笔预付款变成长期收入。">
<title>大模型物语 · AI 创业模拟器</title>
<link rel="icon" href="${await packed('assets/logo.svg', 'image/svg+xml')}">
<style>
${await typography}
@font-face{font-family:Pixel;src:url(${await font('fusion-pixel-12px-proportional-sc', '400')}) format('woff2');font-display:swap}
@font-face{font-family:Jet;src:url(${await font('jetbrains-mono', '600')}) format('woff2');font-display:swap}
.sprite{background-image:url(${await packed('assets/icons.png', 'image/png')})}
.brand-mark{background-image:url(${await packed('assets/logo.svg', 'image/svg+xml')})}
${await assets}
${await readFile('src/style.css', 'utf8')}
${await readFile('src/studio.css', 'utf8')}
${await readFile('src/loft.css', 'utf8')}
${await readFile('src/workroom.css', 'utf8')}
${await readFile('src/weather.css', 'utf8')}
${await readFile('src/coach.css', 'utf8')}
${await readFile('src/tree.css', 'utf8')}
@scope (.life-view) {
${await readFile('src/common-life.css', 'utf8')}
}
${await readFile('src/life.css', 'utf8')}
${await readFile('src/opening.css', 'utf8')}
${await readFile('src/finale.css', 'utf8')}
${await readFile('src/folio.css', 'utf8')}
${await readFile('src/experiments.css', 'utf8')}
${await readFile('src/typography.css', 'utf8')}
${await readFile('src/story.css', 'utf8')}
${await readFile('src/locale.css', 'utf8')}
</style>
</head><body>
<div id="app"></div><dialog aria-labelledby="dialog-title" id="modal"></dialog>
<div id="toast" role="status" aria-live="polite"></div>
<noscript>请开启 JavaScript 来运行大模型物语。</noscript>
<script>${bundle.outputFiles[0].text}</script>
<!-- ${licenses.join('\n').replaceAll('--', '—')} -->
</body></html>`
  return html
}
async function compile() {
  await writeFile('index.html', await standalone())
  console.log('已生成可独立运行的 index.html')
}
const direct =
  process.argv[1] && (await import('node:path')).resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (direct) await compile()
if (direct && process.argv.includes('--serve')) {
  let timer
  for (const dir of ['src', 'assets'])
    watch(dir, () => {
      if (dir === 'assets') assets = undefined
      clearTimeout(timer)
      timer = setTimeout(() => compile().catch(console.error), 150)
    })
  const port = Number(process.env.PORT || 5173)
  createServer(async (req, res) => {
    if (!['/', '/index.html'].includes(req.url.split('?')[0])) return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(await readFile('index.html'))
  }).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`))
}
