export const paths = {
  right: 'M4 12h16m-7-7 7 7-7 7',
  left: 'M20 12H4m7-7-7 7 7 7',
  upRight: 'M5 19 19 5M6 5h13v13',
  down: 'm6 9 6 6 6-6',
  x: 'm6 6 12 12M6 18 18 6',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5.5 1.7C13 12 12 12 12 14m0 3h.01',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z',
  dice: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM7 7h.3M12 12h.3M17 17h.3M17 7h.3M7 17h.3',
  ticket: 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4ZM15 5v2m0 4v2m0 4v2',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
  check: 'm4 12 5 5L20 6',
  calendar: 'M3 5h18v16H3ZM3 10h18M7 3v4m10-4v4m-8 8h5',
  book: 'M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  stack: 'm2 8 10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  receipt: 'M5 3h14v18l-3-2-4 2-4-2-3 2ZM9 8h6m-6 4h4',
  replay: 'M3 5v6h6M3 11A9 9 0 1 1 6 19',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  upload: 'M12 15V3m-5 5 5-5 5 5M4 16v5h16v-5',
  copy: 'M9 9h12v12H9ZM15 5V3H3v12h2',
  wallet: 'M20 7V3L4 6Q3 6 3 8v11q0 1 2 1h16V8H3m18 4h-6v4h6',
  route:
    'M7 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm14-12a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM7 18h10a3 3 0 1 0 0-6H7a3 3 0 0 1 0-6h10',
  robot: 'M3 8h18v12H3Zm9 0V4h-2m-2 9v2m8-2v2M1 12v4m22-4v4',
  star: 'm12 2 2.8 6.5L22 9.6l-5.2 5 .9 7.1L12 18.3l-6 3.4 1-7L2 9.6l7.1-1.1Z',
  flag: 'M5 22V4q4-3 8-1t7 0v11q-3 2-7 0t-8 1',
}
export const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]}"/></svg>`
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const money = (n) => (n < 0 ? '−' : '') + '¥' + Math.abs(n)
export const num = (n) => String(n).padStart(2, '0')
export const letter = (i) => 'ABC'[i]
export const codes = (path) => path.map(letter).join(' · ')
export const idArt = (id) =>
  ['cinema', 'studio', 'transit', 'market', 'festival'].includes(id) ? id : 'studio'
export function download(file, content, type = 'text/plain;charset=utf-8') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }))
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
export function get(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem('ob1.' + k)) ?? fallback
  } catch {
    return fallback
  }
}
export function save(k, value) {
  try {
    localStorage.setItem('ob1.' + k, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
