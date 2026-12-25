// Autocar 3D (gabarit type Irizar i6, 3 essieux) : carrosserie par anneaux empilés + livrée peinte
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import script from './tex/melillense.png';
import crestSrc from './tex/elche.png';
import { elcheSide, cabin } from './elche.js';

export const AXLES = [4.3, -3.3, -4.65], WHEEL_R = 0.52, AXLES_ELCHE = [3.9, -3.2], CUT = 0.9; // autocar du Elche : deux essieux, arrière plus court
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerpK = (k, y) => { if (y <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (y <= k[i][0]) { const [a, u] = k[i - 1], [b, v] = k[i]; return u + ((v - u) * (y - a)) / (b - a); } return k[k.length - 1][1]; };
const FRONT = [[0.3, 6.5], [0.45, 6.72], [0.7, 6.84], [1.1, 6.88], [1.45, 6.82], [1.9, 6.64], [2.4, 6.38], [2.9, 6.06], [3.2, 5.82], [3.36, 5.62], [3.48, 5.36], [3.56, 5.0], [3.6, 4.5]];
const REAR = [[0.3, -6.7], [0.5, -6.84], [1.2, -6.9], [2.2, -6.86], [3, -6.74], [3.3, -6.58], [3.48, -6.35], [3.56, -6.05], [3.6, -5.7]];
const INSET = [[0.3, 0.12], [0.36, 0.05], [0.48, 0.01], [0.7, 0], [1.9, 0], [2.5, 0.035], [2.95, 0.085], [3.12, 0.125], [3.26, 0.19], [3.38, 0.29], [3.47, 0.42], [3.54, 0.6], [3.58, 0.85], [3.6, 1.27]];
const LAYERS = [0.3, 0.36, 0.42, 0.5, 0.6, 0.75, 0.95, 1.15, 1.35, 1.6, 1.85, 2.1, 2.35, 2.6, 2.8, 2.95, 3.06, 3.15, 3.22, 3.29, 3.35, 3.41, 3.46, 3.5, 3.54, 3.57, 3.59, 3.6];
const NS = 64, NC = 10, NF = 14, NR = 6, NB = 8;

/** Un anneau horizontal de la carrosserie à la hauteur y. */
function ring(y, grow = 0, dx = 0) {
  const hw = Math.max(0.004, 1.275 - lerpK(INSET, y)) + grow, xf = lerpK(FRONT, y) + grow, xr = lerpK(REAR, y) - grow + dx, rf = Math.min(0.62, hw * 0.98), rr = Math.min(0.26, hw * 0.98), p = [];
  const bulge = (z) => 0.2 * (1 - (z / hw) ** 2) - 0.12;
  const side = (s) => { const a = xr + rr, b = xf - rf - 0.12; for (let i = 0; i < NS; i++) { const t = s > 0 ? i / NS : 1 - i / NS; p.push([a + (b - a) * t, s * hw]); } };
  side(1);
  const cf = [xf - rf - 0.12, hw - rf];
  for (let i = 0; i < NC; i++) { const a = (i / NC) * 1.5708; p.push([cf[0] + Math.sin(a) * rf + sm(0, 1, i / NC) * bulge(cf[1]) + 0.12 * sm(0, 1, i / NC), cf[1] + Math.cos(a) * rf]); }
  for (let i = 0; i < NF; i++) { const z = cf[1] * (1 - (2 * i) / NF); p.push([xf + bulge(z), z]); }
  for (let i = 0; i < NC; i++) { const a = (1 - i / NC) * 1.5708, k = sm(0, 1, 1 - i / NC); p.push([cf[0] + Math.sin(a) * rf + k * bulge(cf[1]) + 0.12 * k, -cf[1] - Math.cos(a) * rf]); }
  side(-1);
  const zr = hw - rr;
  for (let i = 0; i < NR; i++) { const a = (i / NR) * 1.5708; p.push([xr + rr - Math.sin(a) * rr, -zr - Math.cos(a) * rr]); }
  for (let i = 0; i < NB; i++) p.push([xr, -zr + (2 * zr * i) / NB]);
  for (let i = 0; i < NR; i++) { const a = (1 - i / NR) * 1.5708; p.push([xr + rr - Math.sin(a) * rr, zr + Math.cos(a) * rr]); }
  // bosse de pavillon vers l'avant, comme sur l'i6
  return p.map(([x, z]) => [x, y + 0.17 * sm(-1.5, 3.2, x) * (1 - sm(4.6, 6.4, x)) * sm(3.1, 3.5, y), z]);
}

function bodyParts(dx = 0) {
  const rings = LAYERS.map((y) => ring(y, 0, dx)), n = rings[0].length, pos = [], idx = [];
  rings.forEach((r) => r.forEach((v) => pos.push(...v)));
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n; idx.push(a, b, d, a, d, c); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g = g.toNonIndexed();
  const P = g.attributes.position.array, N = g.attributes.normal.array, out = { R: [[], [], []], L: [[], [], []], F: [[], [], []], B: [[], [], []] };
  for (let t = 0; t < P.length; t += 9) {
    const ax = P[t + 3] - P[t], ay = P[t + 4] - P[t + 1], az = P[t + 5] - P[t + 2], bx = P[t + 6] - P[t], by = P[t + 7] - P[t + 1], bz = P[t + 8] - P[t + 2];
    const nx = ay * bz - az * by, nz = ax * by - ay * bx, mx = (P[t] + P[t + 3] + P[t + 6]) / 3, mz = (P[t + 2] + P[t + 5] + P[t + 8]) / 3;
    const k = Math.abs(nz) >= Math.abs(nx) * 0.62 || Math.abs(mx) < 4.5 ? (mz > 0 ? 'R' : 'L') : nx > 0 ? 'F' : 'B', o = out[k];
    for (let v = 0; v < 9; v += 3) { const x = P[t + v], y = P[t + v + 1], z = P[t + v + 2]; o[0].push(x, y, z); o[1].push(N[t + v], N[t + v + 1], N[t + v + 2]); const q = y / 4; o[2].push(k === 'R' ? (x + 7) / 14 : k === 'L' ? (7 - x) / 14 : k === 'F' ? (1.35 - z) / 2.7 : (z + 1.35) / 2.7, q); }
  }
  for (const k in out) { const [p, m, u] = out[k]; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(m, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); out[k] = q; }
  return out;
}

// ---------- livrée : chaque face est dessinée deux fois (couleur, puis rugosité/métal)
const RED = '#d9241b', GREY = '#8b8d92';
function sideTex(left, img, mode) {
  const S = 220, W = 14 * S, H = 4 * S, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), col = mode === 0;
  // vert = rugosité, bleu = métal
  const K = { paint: col ? GREY : 'rgb(0,88,140)', glass: col ? '#4d555e' : 'rgb(0,16,235)', chrome: col ? '#e6e8ec' : 'rgb(0,26,255)', dark: col ? '#17181a' : 'rgb(0,170,20)', red: col ? RED : 'rgb(0,110,20)', seam: col ? 'rgba(20,21,24,.8)' : 'rgb(0,200,0)' };
  c.save(); if (left) { c.translate(W, 0); c.scale(-1, 1); } c.translate(7 * S, H); c.scale(S, -S);
  const poly = (pts, f) => { c.fillStyle = f; c.beginPath(); pts.forEach((p) => (p.length === 2 ? c.lineTo(...p) : p.length === 4 ? c.quadraticCurveTo(...p) : c.bezierCurveTo(...p))); c.closePath(); c.fill(); };
  const line = (x1, y1, x2, y2, w = 0.014, s = K.seam) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  c.fillStyle = K.paint; c.fillRect(-7, 0, 14, 4);
  if (col) { const g = c.createLinearGradient(0, 0.3, 0, 1.9); g.addColorStop(0, 'rgba(20,18,18,.45)'); g.addColorStop(0.35, 'rgba(20,18,18,0)'); g.addColorStop(1, 'rgba(255,255,255,.1)'); c.fillStyle = g; c.fillRect(-7, 0, 14, 2); }
  // vitrages arrière
  poly([[-6.62, 1.93], [2.25, 1.93], [2.5, 3.13], [-6.5, 3.13], [-6.62, 3.13, -6.62, 3]], K.glass);
  // grande baie avant plongeante
  poly([[2.62, 1.95], [3.3, 1.86, 4.1, 1.56, 5.0, 1.42], [5.0, 3.16], [3.0, 3.16], [2.8, 3.16, 2.78, 3.0]], K.glass);
  // porte / vitre conducteur
  poly([[5.06, 1.4], [5.5, 1.31, 6.0, 1.26, 6.24, 1.25], [6.1, 2.0, 5.86, 2.66], [5.68, 2.78, 5.06, 2.8]], K.glass); poly([[5.06, 2.86], [5.72, 2.84], [5.5, 3.14, 5.06, 3.16]], K.glass);
  if (col) { // sièges devinés derrière les vitres + reflets
    c.save(); c.globalAlpha = 0.3; for (let i = 0; i < 13; i++) { const x = -6.2 + i * 0.86; if (x > 4.7) break; poly([[x, 1.95], [x, 2.36], [x + 0.03, 2.55, x + 0.17, 2.55], [x + 0.3, 2.55, x + 0.31, 2.36], [x + 0.36, 1.95]], '#1d2126'); } c.restore();
    const g = c.createLinearGradient(-6, 3.1, -3, 1.9); g.addColorStop(0, 'rgba(255,214,170,.22)'); g.addColorStop(1, 'rgba(255,214,170,0)'); c.fillStyle = g; c.fillRect(-6.6, 1.95, 8.8, 1.16);
  }
  for (const x of [-4.75, -2.95, -1.1, 0.7]) line(x, 1.95, x + 0.05, 3.12, 0.03, col ? '#000' : 'rgb(0,60,0)'); line(4.98, 1.4, 4.98, 3.16, 0.05, K.dark);
  // montant et jonc chromés
  poly([[2.28, 1.93], [2.62, 1.93], [2.74, 2.7, 2.86, 3.24], [2.54, 3.24], [2.44, 2.6, 2.28, 1.93]], K.chrome);
  poly([[2.28, 1.97], [3.2, 1.9, 4.0, 1.56, 5.0, 1.42], [5.6, 1.33, 6.28, 1.25], [6.28, 1.17], [5.5, 1.22, 4.9, 1.3], [3.9, 1.42, 3.1, 1.82, 2.28, 1.86]], K.chrome);
  // joints de carrosserie, soutes, porte
  line(-6.8, 1.24, 4.9, 1.24, 0.012, col ? 'rgba(235,238,242,.75)' : K.chrome); line(-6.8, 1.225, 4.9, 1.225, 0.01);
  for (const x of [-5.6, -2.5, -1.72, 1.05, 3.45, 4.95]) line(x, 0.36, x, x === -2.5 || x === -1.72 ? 1.92 : 1.22); line(-2.5, 1.915, -1.72, 1.915);
  if (!left) { line(5.05, 0.4, 5.05, 2.84, 0.04, K.dark); line(6.27, 0.42, 6.22, 1.35, 0.035, K.dark); line(5.05, 0.42, 6.27, 0.42, 0.03, K.dark); }
  poly([[-6.62, 0.62], [-5.82, 0.62], [-5.82, 1.14], [-6.62, 1.14]], K.dark); if (col) for (let i = 0; i < 12; i++) line(-6.57 + i * 0.065, 0.64, -6.57 + i * 0.065, 1.12, 0.018, '#5d5f63');
  poly([[-6.9, 0.28], [6.9, 0.28], [6.9, 0.37], [-6.9, 0.37]], K.dark);
  for (const x of [-5.3, -1.2, 1.7, 3.4, 4.7]) poly([[x, 0.72], [x + 0.13, 0.72], [x + 0.13, 0.77], [x, 0.77]], col ? '#ff8a1f' : 'rgb(0,60,0)');
  // passages de roue
  for (const x of AXLES) { c.strokeStyle = col ? '#a5a7ab' : K.paint; c.lineWidth = 0.07; c.beginPath(); c.arc(x, WHEEL_R, 0.68, 0, Math.PI); c.stroke(); }
  c.restore();
  // emblème soleil + lettrage (jamais inversés)
  const X = (x) => (left ? (7 - x) * S : (x + 7) * S), Yy = (y) => (4 - y) * S;
  if (col) emblem(c, X(left ? 3.0 : -5.75), Yy(1.55), 0.31 * S);
  const w = 5.1 * S, h = w * (img.height / img.width), cx = X(left ? -0.6 : 0.0) - w / 2 - (left ? 0 : 0.15 * S), t = document.createElement('canvas'); t.width = w; t.height = h; const tc = t.getContext('2d'); tc.drawImage(img, 0, 0, w, h); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = K.red; tc.fillRect(0, 0, w, h); c.drawImage(t, cx, Yy(1.98));
  return tex(cv, col);
}
function emblem(c, x, y, r) {
  c.save(); c.beginPath(); c.ellipse(x, y, r * 0.86, r, 0, 0, 7); c.clip(); for (let i = 0; i < 14; i++) { c.fillStyle = '#f2c521'; c.fillRect(x - r, y - r + (i * r) / 7, r * 2, (r / 7) * (0.5 + i * 0.035)); } c.restore();
  c.fillStyle = RED; const u = r / 10; c.save(); c.translate(x - 6 * u, y - 3.5 * u); c.beginPath(); c.moveTo(1 * u, 0); c.lineTo(4 * u, 0); c.lineTo(4 * u, 4 * u); c.lineTo(6 * u, 4 * u); c.lineTo(6 * u, 1 * u); c.lineTo(12 * u, 1 * u); c.lineTo(12 * u, 7 * u); c.lineTo(10.4 * u, 7 * u); c.lineTo(10.4 * u, 3 * u); c.lineTo(9.6 * u, 3 * u); c.lineTo(9.6 * u, 7 * u); c.lineTo(8 * u, 7 * u); c.lineTo(8 * u, 3 * u); c.lineTo(7.2 * u, 3 * u); c.lineTo(7.2 * u, 7 * u); c.lineTo(0, 7 * u); c.fill(); c.restore();
}
function endTex(front, mode, label = 'MELILLENSE', el = false) {
  const S = 380, W = 2.7 * S, H = 4 * S, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), col = mode === 0;
  if (mode === 2) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }
  const M = (v) => (mode === 2 ? '#000' : v), paint = mode === 2 ? '#000' : el && col ? (front ? '#a4a7ac' : '#08702c') : col ? GREY : 'rgb(0,88,140)', glass = mode === 2 ? '#fff' : col ? '#4a525b' : el ? 'rgb(0,14,30)' : 'rgb(0,14,235)', dark = M(col ? '#141517' : 'rgb(0,150,20)'), chrome = M(col ? '#dfe2e6' : 'rgb(0,30,255)');
  c.fillStyle = paint; c.fillRect(0, 0, W, H); c.translate(W / 2, H); c.scale(S, -S); const shape = (f, d) => { c.fillStyle = f; c.beginPath(); d(); c.fill(); };
  if (front) {
    const ws = () => { c.moveTo(-1.13, 1.62); c.quadraticCurveTo(-0.6, 1.33, 0, 1.33); c.quadraticCurveTo(0.6, 1.33, 1.13, 1.62); c.lineTo(1.09, 3.1); c.quadraticCurveTo(0.5, 3.3, 0, 3.3); c.quadraticCurveTo(-0.5, 3.3, -1.09, 3.1); c.closePath(); };
    if (el && col) c.globalCompositeOperation = 'destination-out'; shape(glass, ws); c.globalCompositeOperation = 'source-over';
    if (el) { c.save(); c.beginPath(); ws(); c.clip(); c.strokeStyle = M(col ? '#08090a' : 'rgb(0,24,30)'); c.lineWidth = 0.14; c.beginPath(); ws(); c.stroke(); c.fillStyle = c.strokeStyle; c.fillRect(-1.2, 2.86, 2.4, 0.5); c.restore(); }
    if (col) { const g = c.createLinearGradient(-0.9, 3.2, 0.3, 1.5); if (!el) { g.addColorStop(0, 'rgba(255,220,180,.25)'); g.addColorStop(0.5, 'rgba(255,220,180,.03)'); c.fillStyle = g; c.fillRect(-1.05, 1.7, 2.1, 1.4); c.strokeStyle = '#33373c'; c.lineWidth = 0.05; c.beginPath(); c.arc(0.55, 1.62, 0.2, 0, 7); c.stroke(); } c.save(); c.scale(1, -1); c.fillStyle = '#fff1c4'; c.font = (label.length > 11 ? '600 .165px' : '600 .2px') + ' "Geist Mono",monospace'; c.textAlign = 'center'; c.fillText(label, 0, -2.93); c.restore(); }
    c.strokeStyle = dark; c.lineWidth = 0.035; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.12, 1.42); c.lineTo(s * 0.85, 1.72); c.stroke(); }
    if (el) { shape(dark, () => c.roundRect(-0.62, 0.72, 1.24, 0.09, 0.04)); if (col) { c.strokeStyle = 'rgba(20,22,26,.55)'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(-1.3, 0.86); c.quadraticCurveTo(0, 0.8, 1.3, 0.86); c.stroke(); } } else shape(dark, () => { c.moveTo(-0.75, 0.98); c.quadraticCurveTo(0, 0.78, 0.75, 0.98); c.lineTo(0.7, 0.86); c.quadraticCurveTo(0, 0.66, -0.7, 0.86); });
    shape(dark, () => { c.roundRect(-0.62, 0.44, 1.24, 0.17, 0.05); }); shape(M(col ? '#f4f4f2' : 'rgb(0,120,0)'), () => c.rect(-0.26, 0.5, 0.52, 0.11));
    if (el) for (const s of [-1, 1]) { shape(dark, () => { c.roundRect(s * 0.92 - 0.17, 0.5, 0.34, 0.15, 0.07); }); shape(chrome, () => { c.arc(s * 0.96, 0.575, 0.05, 0, 7); }); }
    else for (const s of [-1, 1]) { shape(dark, () => { c.moveTo(s * 0.68, 0.98); c.quadraticCurveTo(s * 1.0, 1.0, s * 1.24, 1.24); c.lineTo(s * 1.24, 0.98); c.quadraticCurveTo(s * 1.0, 0.8, s * 0.72, 0.84); }); shape(chrome, () => { c.arc(s * 1.02, 0.96, 0.085, 0, 7); }); shape(chrome, () => { c.arc(s * 0.98, 0.58, 0.05, 0, 7); }); }
    if (col) { c.save(); c.scale(1, -1); emblem(c, el ? -0.42 : -0.5, -1.17, el ? 0.14 : 0.12); c.restore(); }
  } else {
    shape(glass, () => { c.roundRect(-1.05, 2.05, 2.1, 1.0, 0.12); }); shape(dark, () => { c.roundRect(-0.85, 0.75, 1.7, 0.85, 0.06); });
    if (col) for (let i = 0; i < 10; i++) { c.strokeStyle = '#4a4c50'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(-0.8, 0.82 + i * 0.08); c.lineTo(0.8, 0.82 + i * 0.08); c.stroke(); }
    for (const s of [-1, 1]) shape(M(col ? '#c0170f' : 'rgb(0,50,0)'), () => c.roundRect(s * 1.08 - 0.07, 0.8, 0.14, 0.8, 0.06)); shape(dark, () => c.rect(-1.3, 0.3, 2.6, 0.2));
  }
  return tex(cv, col);
}
const tex = (cv, col) => { const t = new THREE.CanvasTexture(cv); if (col) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ---------- roue : pneu + jante alu à 10 écrous
function wheelGeos() {
  const lathe = (p, n = 40) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n).rotateX(Math.PI / 2);
  const tyre = lathe([[0.3, 0.1], [0.33, 0.145], [0.44, 0.155], [0.5, 0.13], [0.52, 0.09], [0.52, -0.13]]);
  const rim = [lathe([[0, 0.05], [0.1, 0.05], [0.11, 0.02], [0.15, 0.01], [0.23, 0.0], [0.27, 0.05], [0.295, 0.12], [0.33, 0.145]])], holes = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; rim.push(new THREE.CylinderGeometry(0.014, 0.018, 0.05, 6).rotateX(Math.PI / 2).translate(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.035)); holes.push(new THREE.CircleGeometry(0.026, 12).translate(Math.cos(a + 0.31) * 0.235, Math.sin(a + 0.31) * 0.235, 0.018)); }
  const m = (g) => mergeGeometries(g.map((q) => (q.index ? q.toNonIndexed() : q)));
  return { tyre, rim: m(rim), holes: m(holes) };
}

let base;
/** mat(color, options) : fabrique de matériaux dissolvables ; wires(positions) : calque filaire. */
export function busFactory(mat, wires, blobTex) {
  const img = new Image(), crest = new Image(), parts = bodyParts(), partsE = bodyParts(CUT), P = {};
  const m = (k) => { const o = mat(0xffffff, { roughness: 1, metalness: 1 }); P[k] = o; if (k === 'R' || k === 'L') o.userData.arch = AXLES; return o; };
  const mats = { R: m('R'), L: m('L'), F: m('F'), B: m('B') };
  // autocar principal : porte avant mobile et girouette changeante
  const paintM = (o = {}) => mat(0xffffff, { phys: true, roughness: 1, metalness: 1, alphaTest: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.06, ...o }), glassM = () => mat(0x1b2126, { phys: true, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.8, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5 });
  const E = { R: paintM(), L: paintM(), F: paintM(), B: paintM(), leaf: paintM({ side: THREE.DoubleSide }) }, V = { R: glassM(), L: glassM(), F: glassM(), leaf: glassM() }; let led = [];
  for (const m of [E.R, E.L, V.R]) m.userData.arch = AXLES_ELCHE; E.R.userData.door = V.R.userData.door = 1; E.leaf.userData.door = V.leaf.userData.door = 2; V.F.opacity = 0.58;
  const set = (m, f) => { m.map = f(0); m.roughnessMap = m.metalnessMap = f(1); m.needsUpdate = true; };
  const paint = () => {
    for (const k in mats) set(mats[k], k === 'R' || k === 'L' ? (q) => sideTex(k === 'L', img, q) : (q) => endTex(k === 'F', q));
    set(E.R, (q) => elcheSide(false, img, crest, q)); set(E.L, (q) => elcheSide(true, img, crest, q)); set(E.F, (q) => endTex(true, q, 'MELILLENSE', true)); set(E.B, (q) => endTex(false, q, '', true));
    E.leaf.map = E.R.map; E.leaf.roughnessMap = E.leaf.metalnessMap = E.R.roughnessMap; V.R.alphaMap = V.leaf.alphaMap = elcheSide(false, img, crest, 2); V.L.alphaMap = elcheSide(true, img, crest, 2); V.F.alphaMap = endTex(true, 2, '', true); led = [E.F.map, endTex(true, 0, 'ELCHE C.F.', true)];
    for (const m of [E.leaf, ...Object.values(V)]) m.needsUpdate = true; };
  const load = (im, src) => new Promise((ok) => { im.onload = im.onerror = ok; im.src = src; }), ready = Promise.all([load(img, script), load(crest, crestSrc), document.fonts.ready]).then(paint);
  const dark = mat(0x0c0c0d, { roughness: 0.9, metalness: 0 }), rubber = mat(0x1b1b1b, { roughness: 0.8, metalness: 0, side: THREE.DoubleSide }), alu = mat(0xf0f1f3, { roughness: 0.26, metalness: 0.7, side: THREE.DoubleSide }), grey = mat(0x85878c, { roughness: 0.32, metalness: 0.6 });
  const lampW = mat(0xffffff, { emissive: 0xfff0d2, emissiveIntensity: 2.4 }), lampR = mat(0x7a0d08, { emissive: 0xff2010, emissiveIntensity: 0.9 });
  const W = wheelGeos(), box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const under = mergeGeometries([box(12.6, 0.95, 1.5, -0.1, 0.82, 0), box(12.9, 0.12, 2.2, -0.1, 0.42, 0)]);
  // rétroviseurs « antennes » et bloc de climatisation
  const mir = []; for (const s of [-1, 1]) { const cu = new THREE.CatmullRomCurve3([[5.5, 3.3, 0.92], [6.1, 3.43, 1.16], [6.62, 3.35, 1.37], [6.86, 3.06, 1.44], [6.88, 2.74, 1.44]].map((v) => new THREE.Vector3(v[0], v[1], v[2] * s))), g = new THREE.TubeGeometry(cu, 26, 1, 10), a = g.attributes.position; for (let i = 0; i <= 26; i++) { const c = cu.getPointAt(i / 26), r = 0.05 + 0.055 * sm(0.4, 0.85, i / 26); for (let j = 0; j <= 10; j++) { const k = i * 11 + j; a.setXYZ(k, c.x + (a.getX(k) - c.x) * r, c.y + (a.getY(k) - c.y) * r, c.z + (a.getZ(k) - c.z) * r * 1.35); } } g.computeVertexNormals(); mir.push(g, new THREE.SphereGeometry(0.115, 16, 12).scale(0.75, 1.7, 1.3).translate(6.88, 2.68, 1.44 * s)); }
  const ac = new THREE.CapsuleGeometry(0.72, 2.0, 6, 20).rotateZ(Math.PI / 2).scale(1, 0.26, 1.05).translate(-1.6, 3.58, 0);
  const trim = mergeGeometries([...mir, ac]), lf = mergeGeometries([-1, 1].flatMap((s) => [-1, 1].map((q) => new THREE.SphereGeometry(0.07, 14, 10).scale(0.5, 1, 1.25).translate(0.07, 0, q * 0.12 * s).rotateY(-0.62 * s).translate(6.7, 1.0 + (q > 0 ? 0.03 : 0), 1.0 * s)))), lr = mergeGeometries([-1, 1].map((s) => box(0.03, 0.6, 0.1, -6.87, 1.22, 1.03 * s)));

  const housing = mergeGeometries([-1, 1].map((s) => new THREE.SphereGeometry(1, 18, 12).scale(0.075, 0.13, 0.36).rotateX(-0.12 * s).rotateY(-0.62 * s).translate(6.71, 1.01, 1.0 * s)));
  // calque filaire : contours, membrures, baies, sièges, roues
  const wireSet = (dx, ax) => {
  const wp = [], seg = (a, b) => wp.push(...a, ...b), loop = (r) => r.forEach((v, i) => seg(v, r[(i + 1) % r.length]));
  const all = LAYERS.map((y) => ring(y, 0.012, dx)); [0, 4, 7, 10, 15, 19, 23].forEach((i) => loop(all[i]));
  const n = all[0].length, ribs = []; for (let i = 0; i <= NS; i += 6) ribs.push(i); ribs.push(NS + NC, NS + NC + NF / 2, NS + NC + NF); const o2 = NS + 2 * NC + NF; for (let i = 0; i <= NS; i += 6) ribs.push(o2 + i); ribs.push(o2 + NS + NR, o2 + NS + NR + NB / 2);
  for (const i of ribs) for (let j = 0; j < all.length - 1; j++) seg(all[j][i % n], all[j + 1][i % n]);
  const poly3 = (pts, z) => pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; seg([p[0], p[1], z], [q[0], q[1], z]); });
  for (const z of [1.27, -1.27]) { poly3([[-6.5 + dx, 1.95], [2.25, 1.95], [2.45, 3.1], [-6.5 + dx, 3.1]], z); poly3([[2.6, 1.95], [5, 1.42], [5, 3.1], [2.85, 3.1]], z); poly3([[5.05, 0.42], [6.2, 0.42], [6.1, 1.8], [5.6, 2.8], [5.05, 2.8]], z); }
  for (const x of ax) for (const z of [1.2, -1.2]) for (const r of [0.52, 0.3, 0.12]) for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, b = ((i + 1) / 24) * 6.283; seg([x + Math.cos(a) * r, 0.52 + Math.sin(a) * r, z], [x + Math.cos(b) * r, 0.52 + Math.sin(b) * r, z]); }
  for (let r = 0; r < (dx ? 12 : 13); r++) for (const z of [-0.98, -0.5, 0.5, 0.98]) { const x = -6.1 + dx + r * 0.86, w = 0.2; poly3([[x, 1.35], [x + 0.42, 1.35], [x + 0.42, 1.5], [x + 0.1, 1.5], [x - 0.06, 2.35], [x - 0.16, 2.35]], z - w); poly3([[x, 1.35], [x + 0.42, 1.35], [x + 0.42, 1.5], [x + 0.1, 1.5], [x - 0.06, 2.35], [x - 0.16, 2.35]], z + w); seg([x - 0.16, 2.35, z - w], [x - 0.16, 2.35, z + w]); seg([x + 0.42, 1.5, z - w], [x + 0.42, 1.5, z + w]); }
  return wp; };
  const wpA = wireSet(0, AXLES), wpE = wireSet(CUT, AXLES_ELCHE);

  const inside = mat(0x8d7f70, { roughness: 0.9, metalness: 0, emissive: 0xffc98a, emissiveIntensity: 0.22, side: THREE.DoubleSide }), stepM = mat(0x3a3836, { roughness: 0.9, metalness: 0 }), edgeM = mat(0xf2c521, { emissive: 0xf2c521, emissiveIntensity: 0.5 });
  // pièces propres à l'autocar du Elche : rétroviseurs « oreilles », phares, passages de roue
  const ears = [], faces = []; for (const s of [-1, 1]) { const cu = new THREE.CatmullRomCurve3([[5.4, 3.26, 0.95], [5.85, 3.36, 1.16], [6.25, 3.32, 1.33], [6.5, 3.12, 1.43], [6.56, 2.82, 1.46], [6.53, 2.5, 1.46]].map((v) => new THREE.Vector3(v[0], v[1], v[2] * s))), g = new THREE.TubeGeometry(cu, 40, 1, 16), a = g.attributes.position; for (let i = 0; i <= 40; i++) { const t = i / 40, q = cu.getPointAt(t), w = (0.1 + 0.095 * sm(0.3, 0.7, t)) * Math.sqrt(Math.max(0.0, 1 - Math.pow(Math.max(0, (t - 0.86) / 0.14), 2))), h = w * (0.62 - 0.1 * sm(0.3, 0.7, t)); for (let j = 0; j <= 16; j++) { const n = i * 17 + j, dz = a.getZ(n) - q.z; a.setXYZ(n, q.x + (a.getX(n) - q.x) * h, q.y + (a.getY(n) - q.y) * h, q.z + dz * w); } } g.computeVertexNormals(); ears.push(g); faces.push(new THREE.SphereGeometry(1, 18, 12).scale(0.02, 0.25, 0.15).translate(6.455, 2.77, 1.46 * s)); }
  const flares = mergeGeometries(AXLES_ELCHE.flatMap((x) => [-1, 1].map((s) => new THREE.TorusGeometry(0.665, 0.03, 8, 40, Math.PI).scale(1, 1, 0.8).translate(x, WHEEL_R, 1.268 * s))));
  const lamp = (sx, sy, sz, o = 0) => mergeGeometries([-1, 1].map((s) => new THREE.SphereGeometry(1, 24, 16).scale(sx, sy, sz).rotateX(-0.3 * s).rotateY(-0.66 * s).translate(6.66 + o, 1.03, 1.03 * s))), bowl = lamp(0.06, 0.125, 0.36), lens = lamp(0.08, 0.145, 0.385), bulbs = mergeGeometries([-1, 1].flatMap((s) => [-1, 1].map((q) => new THREE.SphereGeometry(0.036, 14, 10).translate(0.022, q * -0.012, q * 0.115 * s).rotateY(-0.66 * s).translate(6.68, 1.03, 1.03 * s))));
  const silver = mat(0xc3c6ca, { phys: true, roughness: 0.32, metalness: 0.45, clearcoat: 0.6 }), bowlM = mat(0x878d94, { roughness: 0.18, metalness: 0.95 }), lensM = mat(0xdfe8f0, { phys: true, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, clearcoat: 1 }), mirror = mat(0x20242a, { roughness: 0.04, metalness: 1 }), underE = mergeGeometries([box(11.5, 0.94, 1.5, 0.35, 0.82, 0), box(11.8, 0.12, 2.2, 0.35, 0.42, 0)]);

  function make(main) {
    const g = new THREE.Group(), add = (geo, mt, p = g) => { const o = new THREE.Mesh(geo, mt); o.castShadow = o.receiveShadow = true; p.add(o); return o; }, see = (geo, mt, p) => { const o = add(geo, mt, p); o.castShadow = o.receiveShadow = false; o.renderOrder = 3; return o; };
    if (main) { for (const k in partsE) add(partsE[k], E[k]); for (const k of ['L', 'F', 'R']) see(partsE[k], V[k]); add(underE, dark); add(mergeGeometries(ears), silver); add(mergeGeometries(faces), mirror); add(flares, silver); add(bowl, bowlM); add(bulbs, lampW); see(lens, lensM); add(lr.clone().translate(CUT, 0, 0), lampR); cabin(mat, add); }
    else { for (const k in parts) add(parts[k], mats[k]); add(under, dark); add(trim, grey); add(housing, dark); add(lf, lampW); add(lr, lampR); }
    const wheels = []; for (const x of main ? AXLES_ELCHE : AXLES) for (const s of [1, -1]) { const w = new THREE.Group(); add(W.tyre, rubber, w); add(W.rim, alu, w); add(W.holes, dark, w); const h = new THREE.Group(); h.position.set(x, WHEEL_R, s * 1.08); if (s < 0) h.rotation.y = Math.PI; h.add(w); g.add(h); wheels.push([w, s]); }
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(main ? 14.6 : 15.6, 4.4).rotateX(-Math.PI / 2).translate(main ? 0.45 : 0, 0.015, 0), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.8 })); g.add(blob);
    g.add(wires(main ? wpE : wpA)); g.userData = { wheels, blob };
    if (main) { // marchepied + vantail coulissant
      add(new THREE.PlaneGeometry(0.5, 0.9).rotateY(Math.PI / 2).translate(5.06, 0.85, 1.0), inside); add(new THREE.PlaneGeometry(0.5, 0.9).rotateY(-Math.PI / 2).translate(6.2, 0.85, 1.0), inside);
      add(mergeGeometries([box(1.12, 0.32, 0.22, 5.62, 0.52, 1.09), box(1.12, 0.62, 0.22, 5.62, 0.67, 0.87)]), stepM); add(mergeGeometries([box(1.1, 0.03, 0.02, 5.62, 0.67, 1.2), box(1.1, 0.03, 0.02, 5.62, 0.97, 0.985), box(1.1, 0.03, 0.02, 5.62, 1.31, 0.765)]), edgeM);
      const leaf = add(partsE.R, E.leaf); see(partsE.R, V.leaf, leaf); g.userData.door = (o) => { const a = Math.min(1, o * 4), b = Math.max(0, (o - 0.12) / 0.88); leaf.position.set(-1.2 * b, 0, 0.13 * a); };
      g.userData.led = (i) => { if (led[i]) E.F.map = led[i]; }; g.userData.door(0);
    }
    return g;
  }
  return { make, ready };
}
