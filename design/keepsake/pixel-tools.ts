// Small silhouettes leave the room as the main illustration.
const glyphs: Record<string, [string, string, string]> = {
  calendar: [
    '#fff0ce',
    'M2 3h14v13H2z',
    '<path fill="#f1907c" d="M2 3h14v4H2z"/><path fill="#9eaec9" d="M5 1h2v4H5zm6 0h2v4h-2z"/><path fill="#816681" d="M4 9h2v2H4zm4 0h2v2H8zm4 0h2v2h-2zM4 12h2v2H4zm4 0h2v2H8z"/><path fill="#ee846f" d="M12 12h2v2h-2z"/>',
  ],
  rd: [
    '#80e0ce',
    'M6 1h6v2h-1v4l5 7v2h-1v1H3v-1H2v-2l5-7V3H6z',
    '<path fill="#253144" d="M8 3h2v5l2 3H6l2-3z"/><path fill="#e1fff6" d="M6 1h6v1H6zM5 12h2v2H5zM9 14h1v1H9zM14 4h2v2h-2zM3 6h1v1H3z"/>',
  ],
  train: [
    '#b3baff',
    'M3 5h1V4h3V2h4v2h3v1h1v3h2v5h-2v2h-2v1H5v-1H3v-2H1V8h2z',
    '<path fill="#292947" d="M5 7h8v1h1v4h-1v1H5v-1H4V8h1z"/><path fill="#f5edff" d="M7 1h4v2H7zM6 9h2v2H6zm4 0h2v2h-2zM4 5h4v1H4z"/>',
  ],
  rent: [
    '#8bccf2',
    'M3 2h12v1h1v5H2V3h1zM2 10h14v5h-1v1H3v-1H2z',
    '<path fill="#294365" d="M4 4h6v2H4zm0 8h6v2H4z"/><path fill="#edffdb" d="M12 4h2v2h-2zm0 8h2v2h-2zM3 2h10v1H3z"/>',
  ],
  orders: [
    '#f8cb82',
    'M1 4h16v11H1z',
    '<path fill="#ab6345" d="M1 5h2v1h2v1h2v1h4V7h2V6h2V5h2v2h-2v1h-2v1h-2v1H7V9H5V8H3V7H1z"/><path fill="#fff2c7" d="M1 4h16v1H1zM3 6h2v1H3zm2 1h2v1H5z"/><path fill="#e27860" d="M7 9h4v3H7z"/>',
  ],
  hire: [
    '#ffa68b',
    'M4 3h4v1h1v4H8v1H4V8H3V4h1zM3 10h6v1h1v1h1v4H1v-4h1v-1h1z',
    '<path fill="#fcdc9a" d="M11 4h3v1h1v3h-1v1h-3V8h-1V5h1zM11 10h4v1h1v1h1v4h-5v-5h-1z"/><path fill="#ffe5c7" d="M4 3h3v1H4zM2 12h1v2H2z"/>',
  ],
  api: [
    '#87dcb3',
    'M2 11h3v5H2zM7 8h3v8H7zM12 5h3v11h-3z',
    '<path fill="#fff0b8" d="M11 1h5v4h-1V3h-2v1h-2v1H9v1H7v1H5v1H2V6h3V5h2V4h2V3h2z"/><path fill="#d6ffe3" d="M2 11h3v1H2zm5-3h3v1H7zm5-3h3v1h-3z"/>',
  ],
}
export function pixelTool(key: string) {
  const [fill, d, marks] = glyphs[key]
  return `<svg aria-hidden="true" viewBox="0 0 18 18" width="36" height="36" shape-rendering="crispEdges"><path fill="${fill}" d="${d}"/>${marks}</svg>`
}
