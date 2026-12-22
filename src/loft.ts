// Sprite positions use the 1881 × 836 canvas of both painted rooms.
const hotspot = (key: string, label: string, x: number, y: number, w: number, h: number) =>
  `<button class="spot prop prop-${key}" data-go="${key}" aria-label="${label}" style="left:${(100 * x) / 1881}%;top:${(100 * y) / 836}%;width:${(100 * w) / 1881}%;height:${(100 * h) / 836}%"></button>`

import { inspectEmployee } from './workroom.ts'
import { cast, startActors, react } from './actors.ts'

const hearts = `<g class="hearts" fill="#ff6b79" stroke="#651c3a" stroke-width="1.8">
  <path d="M661 626l-12 -12v-7l4 -4h5l4 4 4 -4h5l4 4v7l-14 12Z"/>
  <path fill="#ffd198" d="M685 618l-7 -7v-5l3 -2h4l2 2 2 -2h4l2 3v4l-10 7Z"/>
</g>`
import { climate, outside } from './weather.ts'
const skyline = `
<g class="lake">${Array.from({ length: 24 }, (_, i) => `<path stroke="${i % 2 ? '#ffdaa0' : '#f9adca'}" stroke-width="${i % 2 ? 1.6 : 2}" style="--offset:${-i * 0.47}s" d="M${i % 3 ? 1060 + i * 9 : 660 + ((i * 19) % 120)} ${230 + ((i * 37) % 55)}h${4 + ((i * 11) % 21)}"/>`).join('')}</g>
<g class="day-sky">
${[0, 1, 2, 3].map((n) => `<g class="bird" style="--delay:${-n * 0.19}s" transform="translate(${n * 34} ${[45, 58, 44, 31][n]})"><path d="M0 0Q6 -2 10 4Q14 -4 22 -5Q14 -2 10 7Q5 1 0 0" fill="#552951"/></g>`).join('')}
</g>
<g class="ferry">
  <path fill="#312443" d="M0 224L61 222L51 231H8Z"/>
  <path fill="#955060" d="M5 227H53L50 230H8Z"/>
  <path fill="#ffba70" d="M9 215H46L50 223H9Z"/>
  <path fill="#382448" d="M6 213H46L53 216H5ZM28 204H30V213H28ZM11 217H45L47 222H11Z"/>
  <path fill="#ffedaf" d="M28 203H31V206H28Z"/>
  <path stroke="#fff2ac" stroke-width="3" stroke-dasharray="4 3" d="M12 219H46"/>
  <path stroke="#ffdc93" stroke-width="1" d="M8 213H45M4 224L59 222"/>
  <path class="wake-line" stroke="#ffe4b4" stroke-width="1.3" stroke-dasharray="10 4 29 9" d="M-34 232H56M-16 235H31M10 238H55"/>
</g>
`
const indoors = `<path class="terminal" d="M908 280l34 4M908 288l21 2 M908 297l31 3 M908 305l15 2" stroke="#a4ffff" stroke-width="2.5"/>
<path class="terminal graph" stroke="#affff8" stroke-width="3" d="M990 304l9 -7 6 2 14 -19 4 2" fill="none"/>
<g class="sound-waves"><path fill="#75f9ec" stroke="#123c55" stroke-width="1.8" d="M916 403l19 -5v21a6 6 0 1 1 -3 -6v-9l-13 3v16a6 6 0 1 1 -3 -6Z"/></g>
<g class="brew" transform="translate(137 12)"><path d="M1427 281v17m10 -17v17" stroke="#c46923" stroke-width="3"/><path fill="#ffdfbc" stroke="#6c352d" stroke-width="2" d="M1440 296q15 -3 8 9l-9 1M1416 294h27l-4 16h-18z"/><ellipse fill="#854732" cx="1429" cy="295" rx="12" ry="2.6"/></g>
<g class="rubik" transform="translate(198 118) scale(.85)" stroke="#291b2f" stroke-width="2.5"><path fill="var(--tile1,#ffbc23)" d="M1502 682l16 5v22l-16 -5Z"/><path fill="var(--tile2,#46d7c6)" d="M1533 693l16 -6v22l-16 6Z"/><path fill="var(--tile3,#ffe5c2)" d="M1549 709l16 -6v20l-16 6Z"/></g>`
export function livingRoom(turn = 1) {
  const twinkles = [
    [25, 21],
    [27, 17],
    [30, 21],
    [78.8, 19],
    [84, 23],
  ]
  const lights = twinkles
    .map(
      ([x, y], i) =>
        `<path class="highrise" style="--i:${i}" fill="#fff2ac" d="M${x * 18.81} ${y * 8.36}h3v4h-3z m6 0h3v4h-3z"/>`,
    )
    .join('')
  return `<div class="sun-art"></div><div class="rain-art"></div>
  ${outside('hz-loft', turn, skyline + lights)}
  <div class="ambience" aria-hidden="true">
  ${[
    [26.1, 45.4],
    [49.1, 27.7],
    [68.2, 53.3],
  ]
    .map(([x, y], i) => `<i class="lamplight" style="left:${x}%;top:${y}%;--i:${i}"></i>`)
    .join('')}
  ${[
    [15.5, 68],
    [60.9, 82],
    [53, 42],
    [83, 36],
  ]
    .map(
      ([x, y], i) =>
        `<span class="mug ${i === 3 ? 'machine' : ''}" style="left:${x}%;top:${y}%;--i:${i}"><i></i><i></i></span>`,
    )
    .join('')}
  <svg viewBox="0 0 1881 836" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">${indoors}${hearts}</svg></div>${cast()}
  ${hotspot('whiteboard', '白板 · 科技树', 198, 149, 240, 180)}
  ${hotspot('brew', '咖啡机', 1514, 244, 110, 106)}
  ${hotspot('cube', '转动魔方', 1460, 688, 72, 67)}
  ${hotspot('playlist', '切换耳机音乐', 931, 477, 66, 78)}
  ${hotspot('screen', '查看训练曲线', 855, 259, 178, 76)}`
}
// The other five rooms have their own practical lights and clickable props.
const props: Record<string, [string, string, number, number, number, number][]> = {
  'sf-loft': [
    ['brew', '咖啡机', 330, 205, 125, 101],
    ['bike', '公路车', 3, 376, 237, 251],
    ['screen', '查看训练曲线', 847, 320, 175, 79],
  ],
  'hz-lab': [
    ['screen', '查看训练曲线', 36, 104, 239, 196],
    ['sakura', '窗外的樱花', 472, 117, 170, 168],
  ],
  'sf-lab': [
    ['arcade', '玩一局', 225, 295, 109, 110],
    ['bot', '送餐机器人', 929, 611, 145, 144],
    ['brew', '咖啡机', 1530, 293, 81, 79],
  ],
  'hz-hq': [
    ['holo', '全息投影', 866, 207, 188, 172],
    ['screen', '查看训练曲线', 714, 371, 117, 53],
  ],
  'sf-hq': [
    ['arm', '机械臂', 922, 261, 154, 176],
    ['screen', '查看训练曲线', 1578, 92, 239, 138],
  ],
}
export function branch(scene: string, turn = 1) {
  const extras = props[scene]
  const keyboard =
    scene === 'hz-hq'
      ? `<svg viewBox="0 0 1881 836" width="100%" height="100%" aria-hidden="true">
  <g transform="translate(932 675) matrix(.84 -.095 .22 .18 0 0)" stroke="#261831">
  <rect width="128" height="61" rx="5" y="9" fill="#262139" stroke-width="4"/>
  <rect width="128" height="61" rx="5" fill="#77566c" stroke-width="4"/>
  ${Array.from({ length: 4 }, (_, i) => `<path d="M6 ${10 + i * 13}h117" stroke-width="10" stroke-dasharray="9 3"/><path d="M6 ${6 + i * 13}h117" stroke="#ffc185" stroke-width="2" stroke-dasharray="9 3"/>`).join('')}
  <path d="M43 51h43" stroke-width="9"/>
  </g></svg>`
      : ''

  const glow = extras
    .map(
      ([key, , x, y, w, h]) =>
        `<i class="practical light-${key}" style="left:${(100 * (x + w * 0.5)) / 1881}%;top:${(100 * (y + h * 0.5)) / 836}%;width:${(100 * w * 1.45) / 1881}%"></i>`,
    )
    .join('')
  const petals =
    scene === 'hz-lab'
      ? Array.from(
          { length: 14 },
          (_, n) =>
            `<g transform="translate(${471 + n * 24} ${75 + (n % 5) * 8})"><path class="petal" fill="#ffc7e4" d="M-5 -2Q3 -4 5 2Q-3 4 -5 -2" style="animation-delay:-${n * 1.72}s"/></g>`,
        ).join('')
      : ''
  return `<div class="ambience" aria-hidden="true">${glow}${keyboard}</div>${outside(scene, turn, petals)}${cast(scene)}${extras.map((args) => hotspot(...args)).join('')}`
}
let period = ''
export function syncSky(region: number, turn: number, setup: boolean) {
  const key = setup ? 'title' : region + '-' + turn
  if (key === period) return
  period = key
  setSky(!setup && climate(region, turn).cloudy)
}
let manual = false
export function setSky(wet: boolean, override = false) {
  manual = override
  document.body.classList.toggle('wet', wet)
}
export function startSky() {
  enablePan()
  startActors()
  window.setInterval(() => {
    if (
      !manual &&
      !document.hidden &&
      !document.body.matches('.still,.new-game') &&
      document.querySelector('.living') &&
      !document.querySelector('dialog[open]')
    )
      setSky(!document.body.classList.contains('wet'))
  }, 42000)
}
const snippets: Record<string, string[]> = {
  bike: ['码农通勤，碳水驱动。', '骑到沙丘路见投资人。'],
  sakura: ['樱花掉进了散热孔。', '西湖的春天，免费。'],
  arcade: ['最高分被实习生刷了。', '又卡在第 4090 关。'],
  bot: ['送达三份黄焖鸡。', '正在绕开地上的网线。'],
  holo: ['做给投资人看的。', '关掉特效能省张卡吗？'],
  arm: ['夹到一块积木。', '领英写的是具身智能。'],
  brew: ['一杯浓缩，四人拼单。', '美式，去冰，去周会。', '今天的豆子跑通了。'],
  cube: ['还差一面。', '这一步能回滚吗？', '局部最优。'],
  playlist: ['♫  雨落西湖', '♫  跑完这轮就回家', '♫  Loss 在下降'],
}
const steps: Record<string, number> = {}
let patTimer: number | undefined
export function interact(id: string, target: Element) {
  if (id === 'sky' || id === 'weather') {
    setSky(!document.body.classList.contains('wet'), true)
    return true
  }
  const room = target.closest<HTMLElement>('.living')
  if (room && id === 'cat') {
    room.querySelector('.loft-reaction')?.remove()
    delete room.dataset.top
    room.dataset.touch = id
    react(room, 4)
    window.clearTimeout(patTimer)
    patTimer = window.setTimeout(() => {
      if (room.dataset.touch === id) delete room.dataset.touch
    }, 2450)
    return true
  }
  const staff = id.startsWith('staff-')
  const actor = staff || id.startsWith('actor-')
  if (!room || (!actor && !Object.hasOwn(snippets, id))) return false
  const button = target as HTMLButtonElement
  const i = steps[id] ?? 0
  const response = document.createElement(actor ? 'button' : 'span')
  response.className = 'loft-reaction'
  if (actor) {
    const n = Number(id.slice(6))
    response.classList.add('actor-message')
    response.dataset.go = button.dataset.link
    response.textContent = staff
      ? inspectEmployee(room, button)
      : (react(room, n) ?? button.dataset.task ?? '')
    const link = document.createElement('b')
    link.textContent = staff ? '档案 ›' : ['研发 ›', '订单 ›', '日程 ›', '算力 ›'][n]
    response.append(link)
    if (button.matches(':focus-visible')) requestAnimationFrame(() => response.focus({ preventScroll: true }))
  } else {
    steps[id] = (i + 1) % snippets[id].length
    response.textContent = snippets[id][i]
    response.setAttribute('role', 'status')
    if (id === 'playlist') {
      button.dataset.track = String(i)
      react(room, 2, true)
    }
  }
  room.querySelector('.loft-reaction')?.remove()
  room.append(response)
  const bounds = room.getBoundingClientRect()
  const frame = room.parentElement!.getBoundingClientRect()
  const x = button.offsetLeft + button.offsetWidth / 2
  const half = response.offsetWidth / 2 + 8
  response.style.left =
    Math.min(frame.right - bounds.left - half, Math.max(x, frame.left - bounds.left + half)) + 'px'
  const minTop = frame.top - bounds.top + response.offsetHeight + 10
  let top = button.offsetTop
  // Pull the bubble above any overlapping face in the back row.
  if (actor) {
    const center = parseFloat(response.style.left)
    for (const other of room.querySelectorAll<HTMLElement>('.person[data-link]')) {
      if (other === button || other.offsetTop >= button.offsetTop) continue
      const x = other.offsetLeft + other.offsetWidth / 2
      if (
        Math.abs(center - x) < half + other.offsetWidth * 0.38 &&
        other.offsetTop + other.offsetHeight * 0.67 > top - response.offsetHeight - 10
      )
        top = Math.min(top, other.offsetTop - 6)
    }
  }
  response.style.top = Math.max(minTop, top) + 'px'
  if (id === 'cube') {
    const palette = ['#f75c5e', '#36e3df', '#ffca35', '#98ea78', '#fdfbee']
    for (let n = 1; n <= 3; n++) room.style.setProperty('--tile' + n, palette[(n + i) % palette.length])
    room.classList.add('turned')
  }
  room.dataset.touch = id
  const tools = room.closest('.scene')?.querySelector('.scene-tools')
  if (actor && tools && tools.getBoundingClientRect().bottom > response.getBoundingClientRect().top)
    room.dataset.top = 'true'
  else delete room.dataset.top
  setTimeout(
    () => {
      if (response.isConnected) {
        response.remove()
        delete room.dataset.touch
        delete room.dataset.top
      }
    },
    actor ? 4100 : 2550,
  )
  return true
}

// Keep hotspots and artwork on one coordinate system as the camera pans.
function enablePan() {
  let drag:
    | {
        room: HTMLElement
        pointer: number
        start: number
        offset: number
        min: number
        max: number
        moving: boolean
      }
    | undefined
  let ignoreClick = false
  document.addEventListener('pointerdown', (e) => {
    ignoreClick = false
    if (!e.isPrimary || e.button !== 0 || !(e.target instanceof Element)) return
    const room = e.target.closest<HTMLElement>('.living')
    if (!room) return
    const frame = room.parentElement!.getBoundingClientRect()
    const art = room.getBoundingClientRect()
    if (art.width - frame.width < 8) return
    const offset = parseFloat(room.style.getPropertyValue('--pan')) || 0
    drag = {
      room,
      pointer: e.pointerId,
      start: e.clientX,
      offset,
      min: frame.right - art.right + offset,
      max: frame.left - art.left + offset,
      moving: false,
    }
  })
  document.addEventListener('pointermove', (e) => {
    if (!drag || drag.pointer !== e.pointerId) return
    const change = e.clientX - drag.start
    if (!drag.moving) {
      if (Math.abs(change) < 7 || !drag.room.isConnected) return
      drag.moving = true
      drag.room.setPointerCapture(e.pointerId)
      drag.room.classList.add('grabbing')
    }
    drag.room.style.setProperty('--pan', Math.max(drag.min, Math.min(drag.max, drag.offset + change)) + 'px')
  })
  function stop(e: PointerEvent) {
    if (!drag || drag.pointer !== e.pointerId) return
    drag.room.classList.remove('grabbing')
    ignoreClick = drag.moving
    drag = undefined
  }
  document.addEventListener('pointerup', stop)
  document.addEventListener('pointercancel', stop)
  document.addEventListener(
    'click',
    (e) => {
      if (ignoreClick && e.detail > 0) {
        e.stopImmediatePropagation()
        e.preventDefault()
        ignoreClick = false
      }
    },
    true,
  )
  window.addEventListener('resize', () =>
    document.querySelectorAll<HTMLElement>('.living').forEach((el) => el.style.removeProperty('--pan')),
  )
}
