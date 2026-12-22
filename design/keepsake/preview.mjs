import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const dir = 'design/keepsake/'
const release = process.argv.includes('--release')
const ready = (text) =>
  [
    'Noto Sans SC Variable',
    '@font-face{font-family:Nunito;',
    '.sheet.folio',
    '.tech-4{',
    '.tech-5{',
    '.xp-body',
    '</html>',
  ].every((item) => text.includes(item))
let html = await readFile('index.html', 'utf8')
// A development watcher may still be finishing or running the previous build script.
if (release || !ready(html)) {
  html = await (await import('../../build.mjs')).standalone()
  if (!ready(html)) throw new Error('缺少实验图表或科技图集，保留上次完整的试玩版。')
}
let entry = (await readFile('src/main.ts', 'utf8')).replaceAll('\r\n', '\n')
// Keep all changes in this independent build, including its temporary save slots.
function swap(a, b) {
  if (!entry.includes(a)) throw new Error('Missing hook ' + a)
  entry = entry.replace(a, () => b)
}
if (release) {
  swap(
    "import { main } from './view.ts'",
    `import { main, mount, artbook, scrapbook, state, flip } from '../design/keepsake/screen.ts'
import { fitPanel, refreshForecast } from '../design/keepsake/atelier.ts'`,
  )
} else {
  swap(
    "import { main } from './view.ts'",
    `import { main, mount, artbook, scrapbook, state, flip, previewGame } from '../design/keepsake/screen.ts'
import {season, samplePage, showcase,largeLab} from '../design/keepsake/season.ts'
import { fitPanel, refreshForecast } from '../design/keepsake/atelier.ts'
const memory = new Map<string, string>()
const localStorage = { getItem:(k:string)=>memory.get(k), setItem:(k:string,v:string)=>memory.set(k,v), removeItem:(k:string)=>memory.delete(k) }`,
  )
  swap(
    'let s = !setup && prev ? prev : G.init()',
    'const demo=samplePage(new URLSearchParams(location.search)); let s = demo === "rank-vs-a5-a4-0" ? showcase() : demo === "rank-lab-4" ? showcase(true) : demo==="rd" && new URLSearchParams(location.search).has("scale") ? largeLab() : demo && demo!=="goal" ? season() : previewGame()',
  )
  swap('let setup = !prev || !reload', 'let setup = false')

  swap(
    "let page = previewAlbum ? 'album' : required(s)",
    "const view = new URLSearchParams(location.search); let showInterviews=demo==='hire'&&view.has('interview'); let showLeads=!showInterviews&&demo==='hire'&&view.has('leaders');if(showLeads){W.join(s,4);W.join(s,5);G.act(s,'rd-warmup',{staff:1,hours:525})} let showBudget=demo==='rd'&&(view.has('allocation')||view.has('scale'));if(showBudget&&!view.has('scale'))G.act(s,'rd-warmup'); let page = previewAlbum || view.has('book') ? 'album' : view.has('team') ? 'hire' : required(s)||demo",
  )
}
swap('} else root.innerHTML = main(s, sound)', '} else mount(root,s,sound)')
swap(
  'dialog.innerHTML = panel(panelGame, page, o)',
  `dialog.innerHTML = page === 'album' && !state.classic ? artbook(collected,preview) :
    page.startsWith('scraps') && !state.classic ? scrapbook(panelGame, Number(page.split('-')[1])||0,!setup && !required(s)) : panel(panelGame, page, o)` +
    (release
      ? ''
      : `
    .replace('进度会自动保存在当前浏览器。手动存档独立于自动进度，重开后也能读取。','界面试玩版只在本页保留进度，刷新后会重新开始。')
    .replace('<h2 id="dialog-title">创业相册</h2>', '<h2 id="dialog-title">创业相册</h2><button class="ks-restore" data-go="compare">翻开相册</button>')`),
)
swap(
  'function dismiss() {',
  `function dismiss() {
  if(page==='album' && state.zoom){
    state.zoom=false
    render()
    return
  }`,
)
swap(
  'function click(go: string) {',
  `function click(go: string) {
  if(go==='album' && page!=='album' && !page.startsWith('memory-')){
    state.zoom=false
    flip(collected.length ? Fate.ids.indexOf(collected[collected.length-1]) : 0)
  }
  if(go==='edition'){
    play('tap')
    state.paper=!state.paper
    render()
    return
  }
  if(go==='photo' && page==='album' && (preview || collected.includes(Fate.ids[state.index]))){
    play('tap')
    state.zoom=!state.zoom
    render()
    return
  }
  if (go==='compare' || go.startsWith('leaf-')) {
    play('tap')
    if(go==='compare') {
      if(page.startsWith('memory-')){
        state.index = Math.max(0,Fate.ids.indexOf(page.slice(7) as Fate.Ending))
        page='album'
      }
      state.classic = !state.classic
    } else flip(Number(go.slice(5)))
    render()
    return
  }`,
)
swap(
  'if (e.isComposing || (dialog.open && opening)) return',
  `if (e.isComposing || (dialog.open && opening)) return
  if(page.startsWith('scraps') && !state.classic && (e.key==='ArrowRight'||e.key==='ArrowLeft')){
    e.preventDefault()
    const n=Number(page.split('-')[1])||0
    const len=(setup && resume ? resume : s).life.journal?.length??0
    if(len) click('scraps-'+((n+len+(e.key==='ArrowRight'?1:-1))%len))
    return
  }
  if(page==='album' && !state.classic && (e.key==='ArrowRight'||e.key==='ArrowLeft')){
    e.preventDefault()
    click('leaf-'+(state.index+(e.key==='ArrowRight'?1:-1)))
    return
  }`,
)
swap(
  'if (!dialog.open) dialog.showModal()',
  `if(!state.classic && !state.paper && !setup) fitPanel(dialog,page,s,o)
  if (!dialog.open) dialog.showModal()` +
    (release
      ? ''
      : `
  if(showInterviews){showInterviews=false;requestAnimationFrame(()=>dialog.querySelector('[data-go="candidates"]')?.click())}
  if(showLeads){showLeads=false;requestAnimationFrame(()=>{const el=dialog.querySelector('[data-lead="1"]');if(el){el.open=true;el.scrollIntoView({block:'center'})}})}
  if(showBudget){showBudget=false; requestAnimationFrame(()=>dialog.querySelector(view.has('scale')?'[data-study=rsi]':'[data-study=warmup]')?.scrollIntoView({block:'center'}))}`),
)
swap(
  '!.innerHTML = previewPlan(s, draft)',
  `!.innerHTML = previewPlan(s, draft)
  if(!state.classic && !state.paper) refreshForecast(dialog)`,
)
if (release) {
  swap(
    "const previewAlbum = new URLSearchParams(location.search).get('endings') === '1'",
    'const previewAlbum = false',
  )
  swap('track = 2,', 'track = 0,')
  swap('  track = 2\n', '  track = 0\n')
} else {
  swap('let practice = false', "let practice=view.has('practice')")
  swap(
    'track = 2,',
    "track = new URLSearchParams(location.search).has('scale') ? 9 : new URLSearchParams(location.search).has('safety') ? 8 : new URLSearchParams(location.search).has('corpus') ? 5 : state.paper ? 2 : 0,",
  )
  swap('  track = 2\n', '  track = state.paper ? 2 : 0\n')
}
const scroller =
  "(matchMedia('(max-width:760px)').matches && dialog.querySelector('.km-layout') || dialog.querySelector('.modal-body'))"
swap("dialog.querySelector('.modal-body')?.scrollTop", scroller + '?.scrollTop')
swap("const body = dialog.querySelector('.modal-body')", 'const body = ' + scroller)
const bundle = await build({
  stdin: { contents: entry, resolveDir: process.cwd() + '/src', loader: 'ts' },
  bundle: true,
  write: false,
  format: 'iife',
  minify: true,
  target: 'es2021',
  charset: 'utf8',
})
const css =
  (await readFile(dir + 'screen.css', 'utf8')) +
  (await readFile(dir + 'atelier.css', 'utf8')) +
  (await readFile(dir + 'quiet.css', 'utf8'))
const asset = async (name) =>
  (
    await sharp(dir + name + '.png')
      .resize({ width: name === 'objects' || name === 'vignettes' ? 672 : undefined })
      .webp({ quality: 96, alphaQuality: 100 })
      .toBuffer()
  ).toString('base64')
const paint = `.km-home .ks-dock .ks-item span::before{background-image:url(data:image/webp;base64,${await asset('vignettes')})}.km-art::before{background-image:url(data:image/webp;base64,${await asset('scenes')})}.ks-obj{background-image:url(data:image/webp;base64,${await asset('objects')})}.ks-desk{background-image:url(data:image/webp;base64,${await asset('table')})}.ks-shortcuts .ks-obj,.ks-heading .ks-obj{background-image:url(data:image/webp;base64,${(
  await sharp(dir + 'objects.png')
    .resize({ width: 288 })
    .webp({ quality: 97, alphaQuality: 100 })
    .toBuffer()
).toString('base64')})}`
const screen = html
  .replace(/<title>.*?<\/title>/, '<title>大模型物语 · 喵算手记</title>')
  .replace('</style>', () => paint + css + '</style>')
  .replace(/<script>[\s\S]*?<\/script>/, () => '<script>' + bundle.outputFiles[0].text + '</script>')
if (!ready(screen) || !screen.includes(release ? 'calibrate' : 'experiment-calibrate'))
  throw new Error('试玩版缺少实验入口')
if (release) await (await import('./web.mjs')).publishFiles(screen)
else await writeFile(dir + 'index.html', screen)
if (process.argv.includes('--serve')) {
  const port = 5178
  createServer(async (req, res) => {
    if (!['/', '/index.html'].includes(req.url.split('?')[0])) return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(await readFile(dir + 'index.html'))
  }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'))
}
