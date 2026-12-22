// The window desk is the only station seen from behind. Its seat, armrest
// and the chair in front all sit between the viewer and the actor's lap.
// Draw the anchored part of her pose in stage coordinates, below the moving cel.
// SVG images keep their paint and clip IDs local to each room and lease thumbnail.
function layer(name: string, x: number, y: number, w: number, h: number, paint: string) {
  const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="none" stroke-linejoin="round" stroke-linecap="round">${paint}</svg>`
  return `<img class="window-layer ${name}" draggable="false" alt="" style="left:${(100 * x) / 1881}%;top:${(100 * y) / 836}%;width:${(100 * w) / 1881}%;height:${(100 * h) / 836}%" src="data:image/svg+xml,${encodeURIComponent(art)}">`
}

const seated = layer(
  'window-lap',
  800,
  333,
  142,
  201,
  `
<defs>
  <linearGradient id="wool" x1=".1" y1=".5" x2="1" y2=".76">
    <stop stop-color="#643847"/><stop offset=".52" stop-color="#a25f58"/>
    <stop offset=".86" stop-color="#d48d66"/><stop offset="1" stop-color="#ffc781"/>
  </linearGradient>
  <linearGradient id="denim" x2=".8" y2=".32">
    <stop stop-color="#17152d"/><stop offset=".43" stop-color="#393151"/>
    <stop offset=".68" stop-color="#4e476b"/><stop offset=".86" stop-color="#332a49"/>
    <stop offset="1" stop-color="#1d1933"/>
  </linearGradient>
  <linearGradient id="cuff" x2=".2" y2=".95">
    <stop stop-color="#251c36"/><stop offset=".6" stop-color="#484362"/><stop offset="1" stop-color="#372742"/>
  </linearGradient>
  <linearGradient id="canvas" x2=".8" y2=".45">
    <stop stop-color="#ffe6bb"/><stop offset=".52" stop-color="#c99883"/><stop offset="1" stop-color="#805566"/>
  </linearGradient>
  <radialGradient id="shade">
    <stop stop-color="#10091c" stop-opacity=".95"/><stop offset="1" stop-color="#200f28" stop-opacity="0"/>
  </radialGradient>
  <clipPath id="desk">
    <path clip-rule="evenodd" d="M802 336H864L863 398L930 406V447Q898 448 895 467L900 500L902 518H883L881 509L877 505L831 491V460L812 448Z
    M840 411L847 408L878 403L895 405Q901 405 900 414L899 418L874 422L867 460L852 463L859 426L846 427Q837 427 840 411Z"/>
  </clipPath>
</defs>
<g clip-path="url(#desk)">
  <ellipse cx="883" cy="507" rx="39" ry="9" fill="url(#shade)"/>
  <ellipse cx="845" cy="441" rx="43" ry="9" fill="url(#shade)"/>
  <!-- The far knee is under the desk and the near foot rests just behind the caster. -->
  <path fill="#221932" stroke="#140f23" stroke-width="2" d="M844 395L906 392Q924 403 918 432L911 482L891 484L889 424L852 430Z"/>
  <path fill="#473452" d="M897 430L907 425L902 474L895 477Z"/>
  <path fill="url(#canvas)" stroke="#241729" stroke-width="2.2" d="M869 479L890 480L895 491L915 496Q923 499 917 506Q891 511 865 504Q861 497 869 479Z"/>
  <path fill="#f1c89c" stroke="#3a2033" stroke-width="1.2" d="M865 497Q886 504 918 501L917 506Q889 511 865 504Z"/>
  <path d="M866 496L869 488L877 487L885 500Z" fill="#eac2a8"/>
  <path d="M865 494L872 496L877 490Q882 488 888 500L869 498Z" fill="#c98766"/>
  <path d="M866 493L872 494L877 490L881 491M889 491L896 490M892 494L899 493M894 497L902 496" fill="none" stroke="#ffecd2" stroke-width="1.35"/>
  <path d="M866 502Q879 507 905 506" fill="none" stroke="#986874" stroke-width="1.35"/>
  <path d="M865 496L869 485L880 486" fill="none" stroke="#ffbb73" stroke-width="1.5"/>
  <!-- Soft trouser folds under the thigh, with a narrow band of reflected lamplight. -->
  <path fill="url(#denim)" stroke="#171120" stroke-width="2.4" d="M811 396L843 391L856 406L889 404Q910 404 905 426L895 473L897 481L893 487Q878 491 864 483L866 475L863 471L868 440Q844 446 819 437Z"/>
  <path fill="url(#cuff)" d="M867 441L875 432L894 425L886 463L890 474L880 471L892 480L884 484L866 480L870 465Z"/>
  <path fill="#241a34" d="M834 433L862 428L880 437L870 453L869 441L838 442ZM866 467L888 476L870 473L878 479L865 474Z"/>
  <path fill="none" stroke="#76607b" stroke-width="1.5" d="M842 432L865 428L879 433M877 441L871 462L875 468M867 476L876 481L890 483"/>
  <path fill="none" stroke="#c08077" stroke-width="1.4" d="M868 446L865 468M865 482L875 486"/>
  <path fill="#161026" opacity=".6" d="M834 402L853 391L906 401L910 420L880 428L857 434L841 427Z"/>
  <!-- Ribbed sweater wraps behind the backrest and meets both sleeves above the lap. -->
  <path fill="url(#wool)" stroke="#432134" stroke-width="2" d="M808 347L848 351L854 372L854 383L857 393L856 398Q861 402 858 407L859 413Q852 422 815 420Z"/>
  <path fill="#704153" opacity=".57" d="M816 354L854 361V383L843 385L832 396L851 391L830 404L846 405L843 419H815Z"/>
  <path fill="#f7bc85" opacity=".43" d="M840 387Q846 383 854 383L855 390L849 388L838 393Z"/>
  <g stroke="#713f44" stroke-width=".85" fill="none" opacity=".58">
    <path d="M836 380L837 391M840 381L842 389M846 383L847 387M850 381L852 387M842 396L843 404M846 394L848 403M851 393L853 400"/>
    <path d="M834 407Q850 405 857 401M836 408L837 418M841 408L842 417M846 407L847 416M851 406L852 414M855 404L856 411"/>
  </g>
  <path d="M855 384L856 391M857 399L858 405" stroke="#ffe9ac" stroke-width="1.5"/>
  <path d="M836 397Q850 390 855 391L842 394ZM830 410Q849 404 858 404L859 411Q849 418 831 416Z" fill="#22142c" opacity=".26"/>
  <path d="M837 394Q847 390 850 391M842 402Q852 401 856 399M848 405L850 413M838 409L840 417" fill="none" stroke="#ffcb87" stroke-width="1.1" opacity=".63"/>
</g>`,
)

// The resting drink is part of both original desk paintings. While the actor
// holds it, reveal the monitor bezel, wood and coaster behind that spot.
const coaster = layer(
  'window-coaster',
  936,
  319,
  45,
  78,
  `
<defs>
  <linearGradient id="wood" x1="0" y1="0" x2=".15" y2="1">
    <stop stop-color="#883a23"/><stop offset=".45" stop-color="#d8732e"/>
    <stop offset=".73" stop-color="#f69c3d"/><stop offset="1" stop-color="#ffca52"/>
  </linearGradient>
  <linearGradient id="screen" x2=".8" y2=".1">
    <stop stop-color="#14101c"/><stop offset=".5" stop-color="#314572"/><stop offset="1" stop-color="#1a3260"/>
  </linearGradient>
  <linearGradient id="edge" x2=".95" y2=".05">
    <stop stop-color="#2b1723"/><stop offset=".51" stop-color="#895245"/><stop offset="1" stop-color="#321c28"/>
  </linearGradient>
</defs>
<path fill="#583753" d="M939 344L953 337L955 322H964L968 337L978 343V365H942Z"/>
<path d="M941 346L978 352V355L941 349Z" fill="#482f49"/>
<path fill="url(#wood)" d="M940 348L979 358L980 391L975 395L945 392L942 364Z"/>
<path d="M940 349L978 357" stroke="#602826" stroke-width="1.75"/>
<path d="M941 357L978 364" stroke="#ffb647" stroke-width="1" opacity=".78"/>
<path fill="url(#screen)" d="M954 322H965V335L977 340L978 346L949 340Z"/>
<path d="M960 322V334M964 322L969 324M963 326L969 328M962 331L970 333" stroke="#0dbcc5" stroke-width="1.55" opacity=".8"/>
<path fill="#392331" stroke="#140f21" stroke-width="1.2" d="M948 328L953 329V341L946 340Z"/>
<path d="M952 335L978 340L980 349L952 343Z" fill="url(#edge)" stroke="#180f21" stroke-width="2"/>
<path d="M955 336L979 341" stroke="#795257"/>
<path d="M955 365L965 362L980 363V374L956 370Z" fill="#1e1123"/>
<path d="M956 365L966 363L980 365V370Z" fill="#56344b"/>
<path d="M959 365L980 367" stroke="#ab7178"/>
<path d="M937 363L946 365V374L937 378Z" fill="#291723" stroke="#1c1120"/>
<path d="M937 365L945 365L937 369Z" fill="#f5b877"/>
<path d="M949 374L958 373M970 377H978" stroke="#ffde84" opacity=".55"/>
<ellipse cx="961" cy="386.5" rx="20" ry="6.5" fill="#893f24" opacity=".83"/>
<ellipse cx="959" cy="385" rx="18" ry="5.8" fill="#61303b" stroke="#381725" stroke-width="1.6"/>
<ellipse cx="959" cy="383" rx="17" ry="5.3" fill="#b1613a" stroke="#fda74c" stroke-width="1"/>
<ellipse cx="959" cy="383.3" rx="12.7" ry="3.4" fill="#8a4732" stroke="#e5934a" stroke-width=".8"/>
<path d="M947 383Q958 379 968 382" stroke="#ffdf8d" stroke-width=".9" fill="none" opacity=".66"/>
`,
)

export const windowSeat = seated + coaster

// These rooms also have a drink in the background painting. During a sip the
// exposed screen, monitor stand and coaster sit outside the actor's chair mask.
function cupMat(x: number, y: number, scale: number) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse rx="18" ry="5.6" cy="1.6" fill="#2a1222" opacity=".72"/>
    <ellipse rx="17" ry="5.2" cy="0" fill="#6f3840" stroke="#311b27" stroke-width="1.7"/>
    <ellipse rx="16.6" ry="5" cy="-2" fill="#9c553b" stroke="#ffb04e" stroke-width="1.2"/>
    <ellipse rx="12.9" ry="3.6" cy="-2" fill="#753832" stroke="#ce7543"/>
    <path d="M-10-4Q-4-6 5-5" fill="none" stroke="#ffd08c"/>
  </g>`
}
// The headquarters desks use a separate drink layer so the sip leaves a bare coaster.
function drink(x: number, y: number) {
  return (
    layer('window-coaster', x - 19, y - 6, 38, 16, cupMat(x, y, 0.9)) +
    layer(
      'window-drink',
      x - 20,
      y - 54,
      40,
      63,
      `<g transform="translate(${x} ${y})">
${cupMat(0, 0, 0.9)}
<path d="M-3 -32L-7 -51" stroke="#412532" stroke-width="4"/>
<path d="M-13 -33H13L10 -4Q0 0 -10 -4Z" fill="#e1ab78" stroke="#5e383a" stroke-width="2"/>
<path d="M-8 -27L-6 -10" stroke="#ffe3bb" stroke-width="2"/>
<path d="M-6 -8H7M-4 -13H5" stroke="#794334" stroke-width="4" stroke-linecap="round" stroke-dasharray=".2 6"/>
<ellipse rx="14" ry="4" cy="-33" fill="#f5ddb8" stroke="#75433a" stroke-width="2"/>
</g>`,
    )
  )
}
const lifted: Record<string, string> = {
  'sf-loft': layer(
    'window-coaster',
    854,
    363,
    50,
    84,
    `
    <g transform="translate(830 340)">
    <defs><linearGradient id="wood" x2=".2" y2="1"><stop stop-color="#c2904f"/><stop offset=".5" stop-color="#d99949"/><stop offset="1" stop-color="#ffd577"/></linearGradient></defs>
    <path d="M28 47L37 43L71 49V66L66 83L35 79L33 66L28 62Z" fill="#977373"/>
    <path d="M28 57L70 55L68 85L64 100L38 100L34 92L33 70L28 68Z" fill="url(#wood)"/>
    <path d="M33 77L68 80L65 94L36 93Z" fill="#ffda78" opacity=".28"/>
    <path d="M41 41L56 44L54 59L69 61L69 70L58 72L36 67L34 63L39 60Z" fill="#24323a" stroke="#18212d" stroke-width="1.8"/>
    <path d="M43 45L52 46L51 63L41 61Z" fill="#444046"/>
    <path d="M37 63L54 66L68 65" stroke="#95786a" stroke-width="1.4" fill="none"/>
    <path d="M45 27L55 28V46L45 45Z" fill="#2a637d"/>
    <path d="M43 28L59 30M45 35L56 37" stroke="#21c7cf" stroke-width="1.8"/>
    <path d="M36 37L61 41V50L36 46Z" fill="#273642"/>
    <path d="M36 39L62 43" stroke="#485461" stroke-width="2.5"/>
    ${cupMat(51, 95, 1.02)}</g>`,
  ),
  'sf-hq': drink(834, 440),
  'hz-hq': drink(778, 466),
}
export const deskCoaster = (scene: string) => lifted[scene] ?? ''
