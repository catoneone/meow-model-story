import { tickStaff } from './workroom.ts'
import { deskCoaster, windowSeat } from './window-seat.ts'
import { foundingSeat } from './seating.ts'
// The stage is always 1881 × 836. Every cel contains the entire pose, including hands or tail.
// Depth masks follow the edges of the furniture in the two painted backgrounds.
type Seat = {
  left: number
  floor: number
  scale: number
  // Each point can carry a second (x,y) for the night painting.
  edge?: number[][]
  reach?: Record<number, number>
  flip?: boolean
  depth?: number
}
const sheets = [
  {
    sheet: 'lin',
    foot: [328, 328, 328, 328, 332, 329, 330, 329, 332, 335, 334, 332],
    shift: [0, -2, -2, 6, 6, 0, 9, 5, 2, 5, 11, 11],
  },
  {
    sheet: 'xu',
    foot: [335, 331, 332, 331, 332, 334, 334, 334, 334, 334, 334, 334],
    shift: [0, 1, 1, 2, 2, -1, 0, 1, 3, 5, 6, 6],
  },
  {
    sheet: 'lead',
    foot: [326, 326, 326, 326, 326, 326, 325, 326, 327, 327, 326, 326],
    shift: [0, -2, -2, 13, -1, 3, 4, 3, 1, 7, 6, 1],
  },
  {
    sheet: 'chen-alpha',
    foot: [330, 330, 330, 330, 334, 333, 334, 334, 335, 339, 338, 339],
    shift: [0, 1, 0, 2, 5, -1, -1, -1, 4, 6, 5, 4],
  },
  {
    sheet: 'cat',
    foot: [231, 231, 231, 231, 233, 233, 231, 235, 244, 244, 244, 245, 253, 253, 254, 249],
    shift: [0, 0, 0, -1, -2, -3, -2, -5, -8, -9, -5, -8, -3, 1, 9, 0],
  },
]
const stages: Record<string, Seat[]> = {
  'hz-loft': [
    {
      left: 125,
      floor: 567,
      scale: 0.803,
      edge: [
        [98, 242],
        [415, 242],
        [415, 425],
        [376, 436],
        [375, 592],
        [311, 592],
        [310, 566],
        [277, 565],
        [268, 572],
        [265, 590],
        [257, 590],
        [257, 565],
        [234, 557],
        [175, 550],
        [98, 550],
      ],
    },
    {
      left: 715,
      floor: 391,
      scale: 0.59,
      reach: { '4': 9, '12': 7, '13': 4, '14': 2 },
      edge: [
        [665, 145],
        [1040, 145],
        [1040, 554],
        [791, 554],
        [791, 457],
        [811, 455],
        [824, 445],
        [816, 394],
        [813, 370],
        [809, 357],
        [798, 352],
        [751, 347],
        [731, 348],
        [722, 354],
        [723, 405],
        [665, 405],
      ],
    },
    {
      left: 855,
      floor: 688,
      scale: 1.017,
      edge: [
        [806, 278],
        [1250, 278],
        [1250, 487],
        [1161, 500],
        [1153, 506],
        [1153, 680],
        [1122, 685],
        [1117, 699],
        [1099, 700],
        [1094, 719],
        [987, 719],
        [987, 665],
        [976, 656],
        [928, 650],
        [893, 658],
        [806, 658],
      ],
    },
    {
      left: 1474,
      floor: 539,
      scale: 0.744,
      flip: true,
      edge: [
        [1420, 213],
        [1792, 213],
        [1792, 542],
        [1682, 542],
        [1645, 533],
        [1645, 568],
        [1530, 568],
        [1526, 420],
        [1420, 385],
      ],
    },
    { left: 590, floor: 790, scale: 0.663 },
  ],
  'sf-loft': [
    {
      left: 286,
      floor: 565,
      scale: 0.692,
      edge: [
        [265, 265],
        [569, 265],
        [569, 443],
        [488, 465],
        [481, 468],
        [481, 576],
        [382, 576],
        [382, 553],
        [345, 550],
        [300, 556],
        [265, 563],
      ],
    },
    {
      left: 658,
      floor: 422,
      scale: 0.595,
      edge: [
        [615, 208],
        [905, 208],
        [905, 461],
        [793, 461],
        [775, 386],
        [762, 377],
        [707, 370],
        [693, 371],
        [685, 381],
        [682, 451],
        [615, 451],
      ],
    },
    {
      left: 900,
      floor: 648,
      scale: 0.88,
      edge: [
        [861, 304],
        [1220, 304],
        [1220, 465],
        [1149, 477],
        [1139, 484],
        [1139, 624],
        [1162, 624],
        [1164, 632],
        [1151, 641],
        [1147, 670],
        [978, 670],
        [970, 626],
        [951, 619],
        [913, 613],
        [861, 621],
      ],
    },
    {
      left: 1382,
      floor: 518,
      scale: 0.792,
      flip: true,
      edge: [
        [1344, 212],
        [1695, 212],
        [1695, 526],
        [1610, 526],
        [1574, 510],
        [1574, 544],
        [1434, 544],
        [1426, 410],
        [1344, 388],
      ],
    },
    { left: 533, floor: 777, scale: 0.652 },
  ],
  'hz-lab': [
    {
      left: 677,
      floor: 586,
      scale: 0.677,
      flip: true,
      depth: 1,
      edge: [
        [635, 310],
        [921, 310],
        [921, 542],
        [864, 535],
        [844, 534],
        [834, 541],
        [832, 581],
        [803, 581],
        [803, 502],
        [800, 497],
        [635, 497],
      ],
    },
    {
      left: 756,
      floor: 410,
      scale: 0.54,
      flip: true,
      edge: [
        [714, 183],
        [945, 183],
        [945, 405],
        [866, 405],
        [866, 349],
        [861, 346],
        [714, 346],
      ],
    },
    {
      left: 1007,
      floor: 586,
      scale: 0.733,
      depth: 1,
      edge: [
        [951, 292],
        [1283, 292],
        [1283, 497],
        [1125, 497],
        [1120, 502],
        [1120, 580],
        [1103, 580],
        [1101, 547],
        [1072, 533],
        [1056, 534],
        [951, 540],
      ],
    },
    {
      left: 982,
      floor: 411,
      scale: 0.548,
      edge: [
        [934, 179],
        [1224, 179],
        [1224, 346],
        [1069, 346],
        [1065, 349],
        [1065, 407],
        [934, 407],
      ],
    },
    { left: 858, floor: 772, scale: 0.61, depth: 2 },
  ],
  'sf-lab': [
    {
      left: 299,
      floor: 567,
      scale: 0.673,
      edge: [
        [263, 302],
        [570, 302],
        [570, 441],
        [492, 453],
        [486, 458],
        [480, 565],
        [480, 583],
        [459, 583],
        [456, 561],
        [435, 558],
        [418, 561],
        [414, 596],
        [390, 594],
        [383, 563],
        [349, 557],
        [263, 577],
      ],
    },
    {
      left: 635,
      floor: 443,
      scale: 0.548,
      edge: [
        [609, 230],
        [845, 230],
        [845, 478],
        [801, 478],
        [797, 449],
        [738, 445],
        [718, 400],
        [707, 394],
        [672, 389],
        [658, 393],
        [656, 451],
        [609, 451],
      ],
    },
    {
      left: 1319,
      floor: 583,
      scale: 0.69,
      depth: 1,
      edge: [
        [1292, 311],
        [1620, 311],
        [1620, 457],
        [1517, 445],
        [1509, 450],
        [1508, 589],
        [1444, 589],
        [1428, 597],
        [1409, 600],
        [1381, 585],
        [1292, 585],
      ],
    },
    {
      left: 1235,
      floor: 468,
      scale: 0.565,
      flip: true,
      edge: [
        [1200, 238],
        [1493, 238],
        [1493, 479],
        [1295, 479],
        [1271, 462],
        [1263, 455],
        [1254, 399],
        [1200, 389],
      ],
    },
    { left: 1101, floor: 790, scale: 0.594, depth: 2 },
  ],
  'hz-hq': [
    {
      left: 214,
      floor: 608,
      scale: 0.641,
      edge: [
        [200, 340],
        [471, 340],
        [471, 494],
        [419, 490],
        [414, 495],
        [414, 615],
        [376, 615],
        [372, 604],
        [337, 599],
        [329, 603],
        [315, 614],
        [314, 597],
        [251, 590],
        [200, 599],
      ],
    },
    { left: 553, floor: 456, scale: 0.514 },
    {
      left: 820,
      floor: 671,
      scale: 0.838,
      edge: [
        [769, 352],
        [1148, 352],
        [1148, 531],
        [1046, 536],
        [1040, 540],
        [1040, 682],
        [991, 682],
        [990, 701],
        [924, 701],
        [922, 671],
        [769, 671],
      ],
    },
    {
      left: 1453,
      floor: 586,
      scale: 0.68,
      flip: true,
      edge: [
        [1388, 300],
        [1722, 300],
        [1722, 598],
        [1573, 598],
        [1531, 587],
        [1531, 474],
        [1527, 467],
        [1388, 504],
      ],
    },
    { left: 393, floor: 809, scale: 0.608 },
  ],
  'sf-hq': [
    {
      left: 289,
      floor: 537,
      scale: 0.655,
      edge: [
        [244, 283],
        [549, 283],
        [549, 429],
        [484, 418],
        [478, 423],
        [478, 553],
        [471, 553],
        [466, 531],
        [459, 525],
        [434, 524],
        [426, 533],
        [418, 535],
        [418, 560],
        [384, 558],
        [351, 539],
        [244, 534],
      ],
    },
    {
      left: 608,
      floor: 433,
      scale: 0.533,
      edge: [
        [575, 212],
        [831, 212],
        [831, 476],
        [730, 476],
        [716, 421],
        [706, 409],
        [662, 397],
        [653, 401],
        [650, 450],
        [575, 450],
      ],
    },
    {
      left: 812,
      floor: 680,
      scale: 0.872,
      edge: [
        [785, 335],
        [1190, 335],
        [1190, 506],
        [1060, 525],
        [1053, 532],
        [1053, 653],
        [1078, 653],
        [1079, 702],
        [904, 702],
        [904, 669],
        [857, 659],
        [785, 658],
      ],
    },
    {
      left: 1367,
      floor: 582,
      scale: 0.709,
      flip: true,
      edge: [
        [1332, 309],
        [1657, 309],
        [1657, 603],
        [1531, 603],
        [1490, 584],
        [1454, 584],
        [1454, 469],
        [1444, 464],
        [1332, 491],
      ],
    },
    { left: 566, floor: 786, scale: 0.63 },
  ],
}
const x = (v: number) => (100 * v) / 1881 + '%'
const y = (v: number) => (100 * v) / 836 + '%'
function pose(seat: Seat, index: number, frame: number) {
  const sheet = sheets[index]
  const left = seat.left + (seat.reach?.[frame] ?? 0)
  const cat = index === 4
  const first = cat ? 16 : 12
  if (frame >= first) {
    const k = frame - first
    const side = (cat ? 300 : [351, 343, 331, 337][index]) * seat.scale
    const row = cat ? Math.floor(k / 4) : index
    const foot = cat ? [263, 262, 261, 269][row] : [291, 294, 293, 299][row]
    const shift = cat ? [-3, -4, 1, 4, 1, 7, 8, 6, 4, 8, 10, 14, 12, 10, 8, 6][k] : [7, 13, 15, 12][index]
    const dx = seat.flip ? 362 * seat.scale - side - shift * seat.scale : shift * seat.scale
    return `width:${x(side)};height:${y(side)};left:${x(left + dx)};top:${y(seat.floor - (foot * side) / 313.5)};background-size:400% 400%;background-position:${((k % 4) * 100) / 3}% ${(row * 100) / 3}%`
  }
  const side = (cat ? 313.5 : 362) * seat.scale
  const dx = sheet.shift[frame] * seat.scale * (seat.flip ? -1 : 1)
  return `width:${x(side)};height:${y(side)};left:${x(left + dx)};top:${y(seat.floor - sheet.foot[frame] * seat.scale)};background-position:${((frame % 4) * 100) / 3}% ${(Math.floor(frame / 4) * 100) / (cat ? 3 : 2)}%`
}
const styles = Object.fromEntries(
  Object.entries(stages).map(([k, seats]) => [
    k,
    seats.map((seat, i) => Array.from({ length: i === 4 ? 32 : 16 }, (_, j) => pose(seat, i, j))),
  ]),
)
function seatMask(edge?: number[][]) {
  if (!edge) return ''
  const polygon = (night: boolean) =>
    'polygon(' + edge.map(([a, b, c = a, d = b]) => x(night ? c : a) + ' ' + y(night ? d : b)).join(',') + ')'
  return edge.some((point) => point.length > 2)
    ? '--day-edge:' + polygon(false) + ';--night-edge:' + polygon(true)
    : 'clip-path:' + polygon(false)
}

export function cast(scene = 'hz-loft') {
  const seats = stages[scene],
    cat = seats[4]
  return `<div class="performers" aria-hidden="true">
    <i class="rug-shadow" style="left:${x(cat.left + 162 * cat.scale)};top:${y(cat.floor - 13 * cat.scale)};width:${x(286 * cat.scale)};height:${y(68 * cat.scale)}"></i>
    ${deskCoaster(scene)}
    ${seats
      .map((s, i) => {
        const windowDesk = scene === 'hz-loft' && i === 1
        return `${foundingSeat(scene, i)}<div class="seat${windowDesk ? ' window-desk' : ''}" style="z-index:${s.depth || 0};${seatMask(s.edge)}">${windowDesk ? windowSeat : ''}<div class="cel cast-${sheets[i].sheet}${s.flip ? ' mirror' : ''}" data-stage="${scene}" data-frame="0" style="${styles[scene][i][0]}"></div></div>`
      })
      .join('')}</div>`
}
// Use these same layers for lease thumbnails and story illustrations.
export function postcard(art: string) {
  const scene = art === 'office' ? 'hz-loft' : art
  return Object.hasOwn(stages, scene)
    ? `<div class="office-art postcard ${scene}" aria-hidden="true">${cast(scene)}</div>`
    : ''
}
export function spotFor(scene: string, i: number) {
  const seat = stages[scene][i]
  const h = i === 4 ? 176 : 307
  const w = i === 4 ? 275 : 253
  const cx = i === 4 ? 162 : 183
  return `style="left:${x(seat.left + (cx - w / 2) * seat.scale)};top:${y(seat.floor - h * seat.scale)};width:${x(w * seat.scale)};height:${y(h * seat.scale)};z-index:${seat.depth || 0}"`
}
type Clip = [frame: number, ms: number][]
// Hold the reading pose, then glance down, type a few words, and look up.
// A blink briefly closes the eyes. Extending its duration would look like sleep.
const working: Clip[] = [
  [
    [0, 5400],
    [1, 1600],
    [2, 130],
    [1, 800],
    [0, 4100],
    [1, 1200],
    [3, 460],
    [1, 1200],
    [0, 3000],
  ],
  [
    [0, 3400],
    [1, 1800],
    [2, 130],
    [1, 950],
    [0, 6400],
    [3, 520],
    [0, 3500],
  ],
  [
    [0, 7300],
    [1, 1300],
    [3, 480],
    [1, 1800],
    [2, 140],
    [1, 760],
    [0, 5700],
  ],
  [
    [0, 9200],
    [1, 1300],
    [2, 135],
    [1, 1100],
    [0, 4500],
    [3, 480],
    [0, 2000],
  ],
]
// Cells 12–15 are the four registered pickup poses for each character.
const breaks: Clip[] = [
  [
    [1, 680],
    [12, 280],
    [13, 195],
    [14, 170],
    [15, 320],
    [6, 1600],
    [7, 1220],
    [6, 1480],
    [15, 260],
    [14, 155],
    [13, 150],
    [12, 310],
    [1, 570],
  ],
  [
    [1, 650],
    [4, 300],
    [12, 240],
    [13, 230],
    [14, 210],
    [15, 290],
    [6, 780],
    [7, 1690],
    [6, 720],
    [15, 260],
    [14, 180],
    [13, 200],
    [12, 370],
    [4, 240],
    [1, 430],
  ],
  [
    [12, 550],
    [13, 235],
    [14, 280],
    [15, 970],
    [14, 290],
    [5, 1200],
    [6, 1100],
    [7, 2750],
    [6, 590],
    [5, 620],
    [13, 255],
    [12, 315],
    [1, 420],
  ],
  [
    [1, 660],
    [12, 280],
    [13, 230],
    [14, 195],
    [15, 380],
    [6, 590],
    [7, 1380],
    [5, 970],
    [14, 230],
    [13, 180],
    [12, 320],
    [1, 640],
  ],
]
const hello: Clip[] = [
  [
    [9, 610],
    [10, 1000],
    [11, 1400],
    [9, 530],
    [0, 840],
  ],
  [
    [9, 450],
    [10, 620],
    [11, 1140],
    [10, 480],
    [9, 750],
    [0, 540],
  ],
  [
    [9, 580],
    [10, 1250],
    [11, 1660],
    [10, 360],
    [9, 520],
    [0, 670],
  ],
  [
    [9, 540],
    [10, 720],
    [11, 1140],
    [10, 470],
    [9, 500],
    [0, 610],
  ],
]
const caughtLines = [
  ['我在测多指操作。', '等卡呢，顺便上个分。', '这把打完就提 PR。'],
  ['这杯我自己报销！', '全糖，和客户的需求一样。', '需求能三分糖吗？'],
  ['刚才那轮跑完了？', '闭眼做个长程规划。', '梦里已经跑通了。'],
  ['我没往机房带吃的！', '给自己补点算力。', '这叫本地缓存。'],
]
// The longer stretch travels through a second sheet in order from the first
// planted paw to the last lowering of the tail. Never jump directly to standing.
const wake: Clip = [
  [1, 340],
  [2, 625],
  [16, 360],
  [17, 280],
  [18, 230],
  [19, 390],
  [20, 750],
]
const wash: Clip = [
  [7, 620],
  [8, 450],
  [9, 470],
  [10, 360],
  [11, 560],
  [10, 350],
  [9, 420],
  [10, 360],
  [11, 670],
  [10, 420],
  [8, 350],
  [7, 620],
]
const stretch: Clip = [
  [20, 460],
  [21, 285],
  [22, 245],
  [23, 310],
  [24, 510],
  [25, 300],
  [26, 310],
  [27, 730],
  [28, 820],
  [29, 330],
  [30, 360],
  [31, 710],
  [1, 450],
  [0, 1200],
]
const nap: Clip = [
  [20, 320],
  [19, 260],
  [18, 195],
  [17, 220],
  [16, 340],
  [2, 520],
  [1, 420],
  [0, 1200],
]
const catClips: Clip[] = [
  [...wake, ...stretch],
  [...wake, ...wash, ...nap],
  [
    [1, 340],
    [2, 550],
    [3, 330],
    [4, 260],
    [5, 950],
    [4, 230],
    [3, 370],
    [2, 680],
    [1, 460],
    [0, 1600],
  ],
]
type Track = {
  next: number
  clip: Clip
  step: number
  mode: 'work' | 'break' | 'hello'
  which: number
  due: number
  clicks: number
}
const tracks: Track[] = sheets.map((_, i) => ({
  next: 0,
  clip: [],
  step: 0,
  mode: 'work',
  which: 0,
  due: [4100, 15600, 27000, 40400, 9300][i],
  clicks: 0,
}))
let time = 0
function showFrame(el: HTMLElement, index: number, frame: number) {
  if (el.dataset.frame === String(frame)) return
  el.dataset.frame = String(frame)
  el.classList.toggle(index === 4 ? 'cast-cat-inbetweens' : 'cast-pickups', frame >= (index === 4 ? 16 : 12))
  el.style.cssText = styles[el.dataset.stage!][index][frame]
}
function play(i: number, mode: Track['mode'], clip: Clip) {
  const t = tracks[i]
  t.mode = mode
  t.clip = clip
  t.next = time
  t.step = 0
}
const someoneResting = () => tracks.some((t, index) => index < 4 && t.mode === 'break')
function advance(el: HTMLElement, i: number, busy: boolean, staffResting = false) {
  const track = tracks[i]
  if (time < track.next) {
    // An open panel, a completed action or a change of view may have remounted the stage.
    if (track.step) showFrame(el, i, track.clip[track.step - 1][0])
    return
  }
  if (time >= track.due && track.mode === 'work' && (i === 4 || (!staffResting && !someoneResting()))) {
    const round = track.which++
    const clip = i === 4 ? catClips[round % 3] : i === 2 && round % 2 ? hello[2] : breaks[i]
    play(i, 'break', clip)
  } else if (track.step === track.clip.length) {
    if (track.mode !== 'work') track.due = time + (i === 4 ? 16400 : 40300 + i * 920) + Math.random() * 6500
    play(
      i,
      'work',
      i === 4
        ? [
            [0, 5200],
            [1, 390],
            [0, 4800],
          ]
        : working[i],
    )
  }
  const [frame, ms] = track.clip[track.step++]
  showFrame(el, i, frame)
  track.next = time + ms * (busy && track.mode === 'work' && i !== 4 && ms > 2000 ? 0.9 : 1)
}
export function startActors() {
  let last = performance.now()
  window.setInterval(() => {
    const now = performance.now(),
      dt = Math.min(now - last, 140)
    last = now
    if (document.hidden || document.body.classList.contains('still')) return
    const stage = document.querySelector('dialog[open]') || document
    const room = stage.querySelector('.living')
    if (!room) return
    const annex = room.classList.contains('annex')
    const resting = tickStaff(room, dt, !annex && someoneResting())
    if (annex) return
    time += dt
    const busy = room.classList.contains('busy')
    room.querySelectorAll<HTMLElement>('.cel').forEach((el, i) => advance(el, i, busy, resting))
  }, 55)
}
export function react(room: HTMLElement, i: number, music = false) {
  const el = room.querySelectorAll<HTMLElement>('.cel')[i]
  const t = tracks[i]
  const frame = Number(el.dataset.frame)
  const caught =
    !music &&
    t.mode === 'break' &&
    i !== 4 &&
    ((frame >= 5 && frame <= 7) || frame === 15 || (frame === 14 && i !== 2))
  t.clicks++
  let clip: Clip
  if (i === 4) {
    // A second pat continues from the current posture instead of snapping back to sleep.
    const current = Number(el.dataset.frame)
    const variant = t.which++ % 3
    if (current === 0 || current === 1 || current === 31) clip = catClips[variant]
    else if (current >= 21)
      clip = stretch.slice(
        Math.max(
          0,
          stretch.findIndex(([f]) => f === current),
        ),
      )
    else if (current >= 16)
      clip = [...wake.slice(wake.findIndex(([f]) => f === current) + 1), ...wash, ...nap]
    else if (current >= 7) clip = [[7, 420], ...stretch]
    else clip = [[3, 310], [17, 270], [18, 260], [19, 350], ...stretch]
  } else {
    const lower: Clip =
      i === 0
        ? [
            [14, 195],
            [13, 165],
            [12, 185],
          ]
        : i === 3
          ? [
              [14, 225],
              [13, 165],
              [12, 195],
            ]
          : []
    clip = caught ? [[8, 790], ...lower, ...hello[i]] : hello[i]
  }
  if (document.body.classList.contains('still')) {
    const f = i === 4 ? 7 : caught ? 8 : 10
    showFrame(el, i, f)
    const step = String(t.clicks) + '/' + t.which
    setTimeout(() => {
      if (step === String(t.clicks) + '/' + t.which) showFrame(el, i, 0)
    }, 2450)
  } else {
    play(i, 'hello', clip)
    advance(el, i, false)
  }
  return caught ? caughtLines[i][(t.clicks - 1) % caughtLines[i].length] : undefined
}
