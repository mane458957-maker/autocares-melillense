// Encoches : polygones aux coins arrondis convertis en clip-path
export function rounded(pts) {
  const n = pts.length; let d = '';
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = pts[i], p = pts[(i + n - 1) % n], q = pts[(i + 1) % n];
    const to = (o) => { const l = Math.hypot(o[0] - x, o[1] - y) || 1, k = Math.min(r, l / 2) / l; return [x + (o[0] - x) * k, y + (o[1] - y) * k]; };
    const a = to(p), b = to(q); d += `${i ? 'L' : 'M'}${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${x} ${y} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
  }
  return d + 'Z';
}
const S = {
  hero: (w, h) => { const a = w * 0.158, s = 44; return [[0, 0], [a, 0, 26], [a + s, h - 1, 26], [w - a - s, h - 1, 26], [w - a, 0, 26], [w, 0], [w, h], [0, h]]; },
  footer: (w, h) => { const a = w * 0.15, s = 66; return [[0, 0], [a, 0, 24], [a + s, 30, 24], [w - a - s, 30, 24], [w - a, 0, 24], [w, 0], [w, h], [0, h]]; },
  quote: (w, h) => { const a = w * 0.158, s = 46, k = 40; return [[0, 0], [a, 0, 26], [a + s, k, 26], [w - a - s, k, 26], [w - a, 0, 26], [w, 0], [w, h], [w - a, h, 26], [w - a - s, h - k, 26], [a + s, h - k, 26], [a, h, 26], [0, h]]; },
  calc: (w, h) => { const m = h * 0.55, i = Math.min(30, w * 0.045); return [[0, 0, 8], [w * 0.47, 0, 16], [w * 0.53, 30, 16], [w * 0.88, 30, 16], [w * 0.93, 0, 16], [w, 0, 8], [w, h, 8], [0, h, 8], [0, m + 140, 16], [i, m + 118, 16], [i, m - 98, 16], [0, m - 120, 16]]; },
  panel: (w, h) => { const i = Math.min(30, w * 0.06); return [[0, 0, 10], [w, 0, 10], [w, h, 10], [0, h, 10], [0, h * 0.56, 22], [i, h * 0.5, 22], [i, h * 0.155, 22], [0, h * 0.095, 22]]; },
};
export function applyShapes() {
  document.querySelectorAll('[data-shape]').forEach((e) => { e.style.clipPath = `path("${rounded(S[e.dataset.shape](e.offsetWidth, e.offsetHeight))}")`; });
}
