// Geometry is in the paintings' 1881 × 836 space, so the same cutouts apply
// at every zoom level. The close edge of a desk belongs in front of its sitter.
let serial = 0
function block(content: string, holes: string, inside = false) {
  if (!holes) return content
  const id = 'desk-cut-' + ++serial
  return `<div class="depth-plane" style="clip-path:url(#${id})"><svg width="0" height="0" aria-hidden="true"><defs><clipPath id="${id}" clipPathUnits="objectBoundingBox">
    <path transform="scale(${1 / 1881} ${1 / 836})" clip-rule="evenodd" d="${inside ? '' : 'M0 0H1881V836H0Z'}${holes}"/>
  </clipPath></defs></svg>${content}</div>`
}

const ink = '#21182d'
const svg = (g: string) =>
  g
    ? `<svg aria-hidden="true" class="seat-fill" viewBox="0 0 1881 836" preserveAspectRatio="none" stroke-linejoin="round" stroke-linecap="round">${g}</svg>`
    : ''
// A bent leg, with a fixed knee and heel. Keep the far leg in the desk shadow.
function legs(x: number, y: number, w: number, h: number, flip = false) {
  return `<g transform="translate(${x} ${y}) scale(${((flip ? -1 : 1) * w) / 100} ${h / 100})">
    <ellipse cx="84" cy="96" rx="33" ry="4" fill="#27122c" opacity=".4"/>
    <path d="M32 7L91 4Q103 6 101 23L96 73L111 82Q116 87 110 90H76L74 28L34 31Z" fill="#211c32" stroke="#150f25" stroke-width="2.3"/>
    <path d="M85 74L81 81L80 87H110L108 83L97 79L95 74Z" fill="#765460"/>
    <path d="M62 73L85 73L89 82Q111 87 106 94L101 98L58 97Q54 88 62 73Z" fill="#ce9f7c" stroke="${ink}" stroke-width="2.2"/>
    <path d="M61 84L69 86L76 82L86 91L62 89Z" fill="#9b665f"/>
    <path d="M58 90Q79 94 106 91L104 96L60 96Z" fill="#f4cf9e" stroke="#633f50" stroke-width="1.4"/>
    <path d="M83 84L89 83M88 87L94 86" fill="none" stroke="#ffdfac" stroke-width="1.4"/>
    <path d="M0 5L33 1L77 3Q95 5 94 20L87 63L89 69L87 79Q77 83 57 79L57 72L60 68L57 63L61 31Q25 40 8 32Q-3 31 0 5Z" fill="#312942" stroke="#191429" stroke-width="2.3"/>
    <path fill="#50415e" d="M8 10L68 9Q82 9 84 19L79 48L79 66L62 63L67 28L30 30L16 25Z"/>
    <path d="M9 27Q42 26 69 21L79 24L68 26L72 33L63 30L24 33ZM60 63L80 71L64 69L73 75L59 73Z" fill="#211831" opacity=".72"/>
    <path d="M66 34L62 55M57 76L75 79M13 19L27 22L57 20" fill="none" stroke="#a16a72" stroke-width="1.6" opacity=".8"/>
    <path d="M2 5L79 4Q103 8 95 26L66 21L21 26L3 25Z" fill="#1c132f" opacity=".45"/>
  </g>`
}
function waist(x: number, y: number, width: number, height: number, hue = '#c18467') {
  return `<g transform="translate(${x} ${y}) scale(${width / 60} ${height / 50})">
  <path d="M1 0H54L56 22L58 30L55 34Q64 41 56 48Q28 52 3 47L0 32Z" fill="${hue}" stroke="${ink}" stroke-width="2"/>
  <path d="M1 0H54L55 20Q32 25 14 38L50 32L25 47L2 45Z" fill="#21182f" opacity=".48"/>
  <path d="M36 31Q49 24 55 25M45 38L58 37M49 40L51 47M54 40L55 46" stroke="#ffc389" opacity=".55" fill="none" stroke-width="1.4"/>
  </g>`
}
// The last desk at the bay window has no built-in monitor. Hinge the screen
// on the far side of the keyboard with its back and vent facing the viewer.
const laptopBase =
  svg(`<path d="M1630 452L1694 447L1723 466L1721 473L1667 479L1631 459Z" fill="#38223c" stroke="#261426" stroke-width="2"/>
  <path d="M1630 451L1696 447L1722 466L1668 474Z" fill="#967273" stroke="#261426" stroke-width="1.8"/>
  <path d="M1640 455L1692 451M1644 459L1697 455M1650 463L1703 459" stroke="#332437" stroke-width="3" stroke-dasharray="5 1"/>
  <path d="M1667 474L1719 467" stroke="#ffce84" stroke-width="1.7"/>
  <path d="M1694 472l4-.5m3-.6l4-.5" stroke="#120c16" stroke-width="1.6"/>`)
const laptopLid =
  svg(`<path d="M1630 454L1613 404Q1612 400 1617 401L1655 419Q1658 420 1659 423L1671 471Q1671 475 1667 475Z" fill="#584054" stroke="#24162a" stroke-width="2.8"/>
  <path d="M1616 405L1654 423L1667 470L1634 451Z" fill="#423248"/>
  <path d="M1616 405L1655 423L1659 441L1623 424Z" fill="#50384a"/>
  <path d="M1616 403L1655 421L1657 424L1669 471" stroke="#f0b875" fill="none" stroke-width="1.6"/>
  <path d="M1636 428L1640 432L1645 433L1647 431L1649 441Q1646 448 1639 439Z" fill="#f4ba66" stroke="#fff1c3" stroke-width="1.2"/>
  <path d="M1641 436l1 1m3 1l.6.8" stroke="#362034" stroke-width="1.5"/>`)

// The outline clips just the lower body. Hands stay on top of the keyboard.
function lap(body: string, cut: string) {
  return block(svg(body), cut, true)
}
export function foundingSeat(scene: string, i: number) {
  switch (scene) {
    case 'sf-loft':
      if (i === 0) return lap(legs(395, 617, 128, 125), 'M460 668L587 671V766H503L507 746L491 716L458 705Z')
      if (i === 1)
        return lap(
          legs(756, 459, 119, 104) + waist(734, 402, 78, 76),
          'M782 398H894V529H860V502L841 497L818 492L797 486L787 488V478L827 476L844 470L844 457L827 453L785 460Z',
        )
      if (i === 2)
        return lap(
          legs(967, 648, 164, 153) + waist(925, 612, 126, 70, '#a76344'),
          'M977 624L1080 601V619L970 659V681L1107 703L1166 783V810H1069L1052 793L1026 783L1014 777L979 746L976 693L946 690L948 647L978 647Z',
        )
      break
    case 'sf-lab':
      if (i === 0) return lap(legs(377, 573, 104, 111), 'M384 567L440 568L389 585L386 601V637H369Z')
      if (i === 1)
        return lap(
          legs(708, 457, 91, 104) + waist(690, 421, 62, 55),
          'M720 420L778 425L788 488L751 508L730 510L737 473L735 450Z',
        )
      if (i === 2)
        return lap(
          legs(1384, 600, 113, 111) + waist(1389, 554, 77, 56, '#995238'),
          'M1385 546H1453L1401 588V611L1420 621V634L1380 625L1385 603L1404 602L1400 588L1386 584Z',
        )
      if (i === 3)
        return lap(
          legs(1345, 477, 101, 100, true) + waist(1312, 443, 62, 54, '#4b5144'),
          'M1337 441H1372V466L1329 470V484L1341 485V500L1326 514L1270 506L1263 525L1249 519L1234 519L1228 478L1337 477Z',
        )
      break
    case 'hz-hq':
      if (i === 1)
        return svg(
          `<path d="M563 411Q555 394 576 392L615 400Q624 401 629 416L640 461L578 451Z" stroke="#2d1e34" stroke-width="4" fill="#453043"/><path d="M565 411Q562 394 578 395L614 402Q623 403 627 416" fill="none" stroke="#bb8d7f" stroke-width="3"/>`,
        )
      break
    case 'sf-hq':
      if (i === 1)
        return lap(
          legs(676, 454, 109, 100) + waist(669, 401, 76, 65),
          'M707 389L799 403V551H758L747 533L746 492L761 480L768 480L771 466L787 462L781 454L765 452L733 458L726 479L716 482L742 485L736 505L726 513L716 502L716 485L726 471L721 430Z',
        )
      break
  }
  return ''
}

// Off-axis desks expose a strip of the seat. These windows keep the cushion,
// chair arms, table legs and nearby objects in the correct depth order.
function staffSeat(scene: string, i: number) {
  if (scene === 'hz-lab') {
    if (i)
      return lap(
        waist(1635, 545, 91, 77, '#494560'),
        'M1635 547H1721L1707 590L1703 602Q1680 596 1666 604V613L1643 613Q1637 592 1665 581L1700 566H1635Z',
      )
    return lap(
      legs(204, 620, 121, 151) + waist(194, 541, 94, 102, '#807684'),
      'M211 545H297V565H218Q269 576 273 605Q278 630 299 642L279 647L215 644L222 609Z M272 654L296 644L321 658V790H269Z',
    )
  }
  if (scene === 'sf-lab') {
    const x = i ? 1076 : 754
    return lap(
      legs(x, 590, 87, 97),
      i ? 'M1066 609H1169V700L1150 698L1144 700H1066Z' : 'M748 609H841V700H748Z',
    )
  }
  if (scene === 'hz-hq') {
    if (i === 1 || i === 2)
      return lap(
        legs(i === 1 ? 777 : 1172, 323, 65, 68, i === 1),
        i === 1 ? 'M712 330H781V371H710Z' : 'M1179 326H1247V383H1179Z',
      )
    return ''
  }
  if (scene === 'sf-hq' && (i === 1 || i === 2)) {
    return i === 1
      ? lap(
          legs(1140, 364, 81, 70) +
            waist(1140, 345, 52, 34, '#434164') +
            '<path d="M1150 385L1204 381L1200 391L1151 396Z" fill="#271c31"/><path d="M1160 392L1185 387" stroke="#80515b" stroke-width="1.5"/>',
          'M1179 350H1219V370L1180 371V380L1190 380L1187 393L1157 397L1166 388L1174 384Z M1191 381L1209 378V389L1190 391Z M1211 381L1225 379V420L1207 422Z',
        )
      : lap(legs(1380, 404, 89, 62), 'M1427 394L1463 395V439L1439 434L1440 428L1462 423L1461 410L1429 414Z')
  }
  return ''
}
// Trace the chair backs and desk lips in the new full-size room plates.
const occluders: Record<string, string[]> = {
  'hz-lab': ['M126 466L189 484L211 542L222 597L202 649L134 634Z', 'M1726 496L1808 471V640H1710L1720 594Z'],
  'hz-hq': [
    'M421 381L471 387L491 427L523 418L533 430L468 463Z',
    'M733 334L762 329L780 297L817 294V375H734Z',
    'M1150 295L1190 297L1207 331L1234 338V371H1150Z',
    'M1290 404L1350 393L1357 473H1293Z',
  ],
  'sf-hq': ['', 'M1107 320L1161 316L1181 389H1110Z', 'M1350 363L1407 373L1433 438H1340Z', ''],
  hq: [
    'M436 628L453 621L477 625L493 641V678H435Z',
    '',
    'M1252 644L1300 635L1329 646V688H1252Z',
    'M1698 638Q1723 624 1737 637L1752 643V675H1700Z',
  ],
}
export function staffLayers(layout: string, i: number, pose: string) {
  if (layout === 'sf-hq' && i === 3) return laptopBase + pose + laptopLid
  return staffSeat(layout, i) + block(pose, occluders[layout]?.[i] || '')
}
