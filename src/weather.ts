import { monthOf } from './history.ts'

// Coordinates are measured on the original 1881 × 836 paintings. Each outline
// stops at the sill, framing, pendant lights and objects on the far desks.
const lakePanes = `
 M183 3H200V145H196V108H183Z M240 3H261V145H240Z M285 3H401V145H285Z
 M420 3H998V231L965 205Q966 195 961 196Q961 176 946 177L938 184Q928 183 924 201Q904 207 897 226Q890 237 953 246Q964 246 960 217L997 246V263L953 259L842 253L834 258V295H638Q629 288 615 287Q632 272 647 281Q637 257 606 267L621 247Q598 242 588 261Q577 241 548 249L568 270Q544 260 529 285Q541 280 551 284L544 295H443V150L438 145H420Z
 M1016 3H1379V295H1048V271L1016 266V253Q1024 246 1016 236Z
 M1397 3H1689V118Q1673 118 1672 133V295H1622V251L1614 247L1551 244L1520 249L1514 253V282H1527V295H1397Z
 M1705 3H1800V51Q1799 60 1788 60H1766Q1730 65 1729 116H1705Z
 M1832 3H1855V75L1845 86H1793Q1765 87 1760 116H1756Q1755 85 1777 85H1799Q1832 78 1832 48Z`
type Glass = { panes: string; bars?: string; horizon: number; water?: number; hit: number[] }
const vertical = (xs: number[], y: number, b: number, half = 4) =>
  xs.map((x) => `M${x - half} ${y}H${x + half}V${b}H${x - half}Z`).join('')
const wingLoft: Glass = {
  panes: 'M295 81H1656V289H1596V327H1550V360H295Z M1660 81H1699V211H1660Z',
  bars: vertical([412, 636, 943, 1405, 1619], 80, 365, 6),
  horizon: 282,
  water: 321,
  hit: [395, 85, 1130, 190],
}
const wingLab: Glass = {
  panes:
    'M395 73H745V92L840 119L869 159L894 118L1003 116L1027 165L1067 118L1131 87V74H1420V119H1580V213L1524 229L1504 268V316H1386L1374 285H1281V287H1177V314H985V287H876V315H620V287H517V313H396V249L511 171L546 104H395Z',
  bars: vertical([557, 650, 1011, 1350, 1483], 65, 323, 5),
  horizon: 259,
  water: 285,
  hit: [550, 113, 915, 159],
}
const wingHQ: Glass = {
  panes:
    'M180 59L197 62V101H222V58H248V113H288V78Q640 93 780 91V101H818V92H916V113H957V91H997V106H1035V92Q1350 91 1584 64L1605 59V114H1643V52H1668V101H1695V342H1661L1643 289L1612 306H1602L1597 288H1481L1463 324H1304L1293 281L1250 307H1220V292H1110V319H853V292H728V305H649L618 281H570L565 318H485V295H370V315H284L250 285L180 320Z',
  bars: vertical([212, 288, 489, 686, 844, 1034, 1194, 1394, 1591, 1675], 50, 345, 5),
  horizon: 252,
  water: 279,
  hit: [383, 105, 1090, 171],
}
const windows: Record<string, Glass> = {
  'hz-loft': { panes: lakePanes, horizon: 209, hit: [461, 22, 960, 177] },
  'sf-loft': {
    panes:
      'M492 144H546L545 132L531 117H527V104H522V96L554 78V281H518V303H492Z M493 122Q498 110 516 100V104H510V117L493 128Z M562 76L607 64L618 77V339H606V305H562Z M650 87Q699 13 844 6Q1000 2 1045 85V343H1037V326L1011 319L1016 299Q1020 282 1002 285L968 258L957 251Q954 235 937 241L928 259Q905 262 904 284Q914 296 964 298Q973 297 966 272L998 297L993 317L850 292L844 296V339H650Z M1075 83Q1126 5 1287 4Q1433 7 1497 85V346H1075Z',
    bars:
      vertical([715, 772, 837, 904, 967, 1147, 1206, 1272, 1334, 1395, 1456], 1, 80, 3.5) +
      vertical([715, 773, 1395, 1456], 77, 360, 3.5) +
      'M644 72H1050V81H644Z M1074 70H1502V79H1074Z M490 130H773V138H490Z M490 194H773V201H490Z M490 263H773V270H490Z M1390 128H1505V136H1390Z M1390 194H1505V202H1390Z M1390 264H1505V270H1390Z',
    horizon: 221,
    water: 238,
    hit: [666, 50, 828, 194],
  },
  'hz-lab': {
    panes:
      'M474 35L814 52L814 81Q967 123 1129 80V54L1474 52V120H1570V285L1530 325L1492 328V358H1346V369H1206L1176 315L1137 306L1116 348L1155 374H752L783 342L759 308L729 314L696 366H569L526 356H474Z',
    bars: vertical([640, 764, 1029, 1355, 1485], 24, 390, 7) + 'M472 314H1585V321H472Z',
    horizon: 247,
    water: 291,
    hit: [665, 108, 785, 174],
  },
  'sf-lab': {
    panes:
      'M510 77H594V109H710V75H851V348H662V323L510 174Z M893 76H1295V112H1407V78H1449V363H1259L1225 331H1196L1170 361H930L894 332Z',
    bars:
      vertical([587, 646, 704, 751, 798, 939, 1000, 1047, 1094, 1185, 1240, 1290, 1343, 1398], 65, 168, 2) +
      vertical([646, 1185, 1344], 168, 367, 5) +
      'M505 158H1455V168H505Z M505 341H1455V347H505Z',
    horizon: 290,
    water: 324,
    hit: [660, 111, 728, 204],
  },
  'hz-hq': {
    panes:
      'M214 0H225V53H246V0H284V73H318V0H336V105H360V16Q675 70 904 68V75H989V67Q1265 60 1503 43V286H1430L1410 253H1204L1187 267H1160L1125 219L1083 226L1060 243L986 210L866 269L826 219L790 246H630L570 283H445L417 260H369V291H285V227Q338 176 275 149Q208 143 228 219L245 234L232 303H214Z',
    bars: vertical([276, 361, 544, 710, 954, 1109, 1308], 25, 280, 6),
    horizon: 201,
    water: 236,
    hit: [408, 82, 1034, 131],
  },
  'sf-hq': {
    panes:
      'M361 193L387 137L474 72L590 54L698 0H786L781 61Q947 105 1132 61V0H1527V292H1317V280H1205V290H1090L1041 258L994 266L961 294H361Z',
    bars: 'M540 0H553L481 301H466Z M690 0H705L635 301H621Z M878 0H893L856 301H840Z M1027 0H1041L1099 301H1085Z M1132 0H1147L1224 301H1209Z M1337 0H1353L1425 301H1410Z',
    horizon: 217,
    hit: [506, 84, 925, 168],
  },
  'wing-hz-loft': wingLoft,
  'wing-sf-loft': wingLoft,
  'wing-hz-lab': wingLab,
  'wing-sf-lab': wingLab,
  'wing-hz-hq': wingHQ,
  'wing-sf-hq': wingHQ,
}

export function climate(region: number, turn: number) {
  const { month, year } = monthOf(turn)
  const season = ['winter', 'spring', 'summer', 'autumn'][Math.floor((month % 12) / 3)]
  const weather = region
    ? month >= 5 && month <= 9
      ? 'fog'
      : month === 4 || month === 10
        ? 'breeze'
        : 'rain'
    : month === 1 || (month === 2 && year % 2 === 0)
      ? 'snow'
      : season === 'autumn' && month !== 9
        ? 'leaves'
        : 'rain'
  // Keep the first view clear. Different years begin the same month differently.
  const cloudy =
    turn > 1 &&
    (year * 7 + month * 13 + region * 23) % 11 < (weather === 'fog' || month === 6 || month === 1 ? 8 : 4)
  return { season, weather, cloudy }
}
let serial = 0
const repeat = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')
export function outside(scene: string, turn = 1, scenery = '') {
  const glass = windows[scene]
  if (!glass) return ''
  const sf = scene.includes('sf-'),
    night = scene.endsWith('hq') && scene !== 'sf-hq'
  const { season, weather } = climate(+sf, turn)
  const {
    panes,
    bars,
    horizon: y,
    water,
    hit: [x, top, w, h],
  } = glass
  const id = 'glass-' + ++serial
  const petals = !sf && season === 'spring',
    amber = season === 'autumn'
  const rain = weather === 'rain',
    snow = weather === 'snow'
  const air = weather === 'fog' || weather === 'breeze'
  const particles = (kind: string, n: number) =>
    repeat(n, (i) => {
      const fast = kind === 'rain',
        leaf = kind === 'leaf' || kind === 'blossom'
      const dx = fast ? (sf ? -95 : -36) : leaf ? 154 : -58
      const dur = fast ? 1.13 + (i % 7) * 0.12 : 6 + (i % 6) * 1.28
      const size = fast ? 11 + (i % 5) * 4 : 2 + (i % 3)
      const shape = fast
        ? `<path d="M0 0l${(-dx * size) / 453} -${size}" stroke="#e2f6ff" stroke-width="2.1"/>`
        : leaf
          ? `<path d="M-7 0Q-3 -7 7 -2Q3 6 -7 0" fill="${kind === 'blossom' ? '#ffcfdf' : i % 2 ? '#ffbb55' : '#df7d43'}"/>`
          : `<circle r="${size}" fill="#fcffff"/>`
      return `<g transform="translate(${274 + ((i * 283) % 1410)} -34)"><g class="wx-fall ${kind}" style="--dx:${dx}px;animation-duration:${dur}s;animation-delay:-${(dur * ((i * 41 + 3) % 97)) / 97}s;opacity:${fast ? 0.31 + (i % 3) * 0.1 : 0.82}">${shape}</g></g>`
    })
  const fog = repeat(
    5,
    (i) =>
      `<ellipse class="wx-mist" cx="${303 + i * 341}" cy="${y - 50 + (i % 3) * 32}" rx="${360 + (i % 2) * 220}" ry="${air ? 120 : 65}" fill="url(#${id}-mist)" style="animation-delay:-${i * 7}s"/>`,
  )
  // The right-hand houses in the bay painting sit in front of the water.
  const bay = scene === 'sf-loft'
  const shimmer = water
    ? repeat(
        15,
        (i) =>
          `<path class="wx-glint" d="M${608 + ((i * 173) % (bay ? 554 : 785))} ${water - 9 + ((i * 7) % 23)}h${8 + (i % 5) * 5}" stroke="#ffeeb0" stroke-width="2" style="animation-delay:-${i * 0.43}s"/>`,
      )
    : ''
  const boat = water
    ? `<g transform="translate(0 ${water})"><g class="wx-boat${bay ? ' bay-boat' : ''}">
 <path d="M-38 4H39M-5 8H22" stroke="#fff1b3" stroke-width="1.6" opacity=".72"/>
 <path d="M0 -5H48L38 2H6Z" fill="#392f51"/>
 ${sf ? '<path fill="#fff5cf" d="M21 -38V-8H6ZM24 -33L41 -8H24Z"/>' : '<path d="M7 -6V-16H35V-6Z" fill="#55304d"/><path d="M10 -11H33" stroke="#ffdb89" stroke-width="5" stroke-dasharray="5 2"/><path d="M2 -15L12 -20H34L41 -15Z" fill="#302740"/>'}
 </g></g>`
    : ''
  const birds =
    !night && scene !== 'hz-loft'
      ? `<g transform="translate(0 ${y - 92})"><g class="wx-flock">${repeat(3, (i) => `<g transform="translate(${i * 32} ${-i * 9 + (i % 2) * 19})"><path class="wx-wing" d="M-13 -4Q-5 -5 0 2Q7 -5 14 -3Q4 -2 0 6Q-6 -2 -13 -4" fill="${sf ? '#fff8de' : '#4f3d60'}" style="animation-delay:-${i * 0.23}s"/></g>`)}</g></g>`
      : ''
  return `<svg class="weather-view wx-${weather} season-${season}" viewBox="0 0 1881 836" preserveAspectRatio="none" aria-hidden="true">
 <defs><clipPath id="${id}"><path d="${panes}"/></clipPath>
 ${bars ? `<mask id="${id}-bars" maskUnits="userSpaceOnUse" x="0" y="0" width="1881" height="420"><path fill="white" d="M0 0H1881V420H0Z"/><path fill="black" d="${bars}"/></mask>` : ''}
 <linearGradient id="${id}-edge" x2="0" y2="1"><stop stop-color="white"/><stop offset=".58" stop-color="white"/><stop offset=".83" stop-color="white" stop-opacity=".6"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
 <mask id="${id}-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="1881" height="430"><rect width="1881" height="${scene.endsWith('hq') ? (scene.startsWith('wing') ? 330 : 276) : scene.includes('lab') ? (scene.startsWith('wing') ? 310 : 365) : scene.endsWith('loft') && !scene.startsWith('wing') ? 248 : 354}" fill="url(#${id}-edge)"/></mask>
 <radialGradient id="${id}-mist"><stop stop-color="#edf7ff" stop-opacity="${air ? 0.68 : night ? 0.22 : 0.32}"/><stop offset="1" stop-color="#b6d5f1" stop-opacity="0"/></radialGradient>
 <linearGradient id="${id}-wash" x2="0" y2="1"><stop stop-color="${snow ? '#b7cce6' : air ? '#7294b7' : '#17234e'}"/><stop offset="1" stop-color="${snow ? '#eef7ff' : air ? '#ddeaf1' : '#435788'}" stop-opacity=".48"/></linearGradient></defs>
 <g clip-path="url(#${id})" ${bars ? `mask="url(#${id}-bars)"` : ''}>
 <path mask="url(#${id}-fade)" d="M0 0H1881V400H0Z" fill="${({ spring: '#ffbbb9', summer: '#68dfff', autumn: '#ffa441', winter: '#958dfa' } as Record<string, string>)[season]}" opacity=".09"/>
 <g class="wx-clear">${birds}${petals ? particles('blossom', 14) : amber ? particles('leaf', 7) : ''}</g>
 <g class="wx-cloud" mask="url(#${id}-fade)">${weather === 'leaves' ? '' : `<path d="M0 0H1881V400H0Z" fill="url(#${id}-wash)" opacity="${scene.endsWith('hz-loft') && rain ? 0.09 : night ? 0.32 : air ? 0.46 : 0.62}"/>${fog}`}</g>
 ${scenery}${boat}${shimmer}
 <g class="wx-cloud">${air ? '' : particles(rain ? 'rain' : snow ? 'snow' : 'leaf', rain ? 72 : snow ? 51 : 24)}</g>
 </g></svg>
 <button class="spot prop prop-sky" data-go="sky" aria-label="切换窗外天气" style="left:${x / 18.81}%;top:${top / 8.36}%;width:${w / 18.81}%;height:${h / 8.36}%"></button>`
}
