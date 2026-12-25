// Livrée et habitacle de l'autocar du Elche CF (d'après la photo du vrai véhicule)
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const RED = '#c50d14', SILVER = '#a4a7ac', GREEN = '#08702c', LIME = '#93b81f';
const texOf = (cv, col) => { const t = new THREE.CanvasTexture(cv); if (col) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
/** mode 0 : couleur (vitres percées) ; 1 : rugosité/métal ; 2 : masque des vitres */
export function elcheSide(left, script, crest, mode) {
  const S = mode === 2 ? 130 : 250, W = 14 * S, H = 4 * S, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), col = mode === 0, k = (a, b) => (mode === 0 ? a : mode === 1 ? b : '#000');
  const SEAM = k('rgba(18,19,22,.85)', 'rgb(0,190,0)'), DARK = k('#0d0e10', 'rgb(0,60,30)');
  c.save(); if (left) { c.translate(W, 0); c.scale(-1, 1); } c.translate(7 * S, H); c.scale(S, -S);
  const trace = (pts) => { c.beginPath(); pts.forEach((p) => (p.length === 2 ? c.lineTo(...p) : p.length === 4 ? c.quadraticCurveTo(...p) : c.bezierCurveTo(...p))); c.closePath(); };
  const poly = (pts, f) => { c.fillStyle = f; trace(pts); c.fill(); }, line = (x1, y1, x2, y2, w = 0.014, s = SEAM) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  c.fillStyle = k(SILVER, 'rgb(0,78,150)'); c.fillRect(-7, 0, 14, 4);
  const PG = k(GREEN, 'rgb(0,70,60)');
  // vague verte arrière + filet vert du pavillon
  poly([[-6.4, 2.12], [-1.75, 2.12], [-2.5, 1.55, -3.3, 1.12], [-4.2, 0.74, -6.4, 0.72]], PG); poly([[-6.4, 3.12], [1.5, 3.12], [0.2, 3.36, -1.2, 3.75], [-6.4, 4]], PG);
  if (col) {
    const g = c.createLinearGradient(-6.3, 1.2, -4.3, 2.1); g.addColorStop(0, '#d8d53a'); g.addColorStop(0.5, LIME); g.addColorStop(1, 'rgba(70,165,60,.35)');
    c.save(); trace([[-6.4, 2.12], [-1.75, 2.12], [-2.5, 1.55, -3.3, 1.12], [-4.2, 0.74, -6.4, 0.72]]); c.clip(); poly([[-6.4, 1.0], [-5.3, 1.5, -4.75, 2.12], [-4.0, 2.12], [-4.9, 1.2, -6.4, 0.72]], g);
    for (let i = 0; i < 15; i++) for (let j = 0; j < 20; j++) { const x = -6.3 + i * 0.1, y = 0.85 + j * 0.065, r = 0.024 * (1 - i / 15); c.fillStyle = 'rgba(15,110,45,.55)'; c.beginPath(); c.arc(x + (j % 2) * 0.05, y, r, 0, 7); c.fill(); } c.restore();
    poly([[-6.4, 3.12], [-4.6, 3.12], [-5.0, 3.3, -5.4, 3.7], [-6.4, 4]], LIME);
    const d = c.createLinearGradient(0, 0.3, 0, 2.1); d.addColorStop(0, 'rgba(16,17,20,.5)'); d.addColorStop(0.3, 'rgba(16,17,20,.14)'); d.addColorStop(0.62, 'rgba(255,255,255,.12)'); d.addColorStop(1, 'rgba(16,17,20,.05)'); c.fillStyle = d; c.fillRect(-7, 0, 14, 2.12);
  }
  // vitrages : percés dans la couleur, cerclés de sérigraphie noire
  const REAR = [[-5.72, 2.16], [2.18, 2.16], [2.47, 3.14], [-5.6, 3.14], [-5.76, 3.12, -5.76, 2.9]], BAY = [[2.62, 2.14], [3.5, 2.06, 4.1, 1.76, 5.0, 1.63], [5.0, 3.16], [3.06, 3.16], [2.86, 3.16, 2.82, 3.0]], DOOR = [[5.08, 1.6], [5.5, 1.53, 6.0, 1.46, 6.2, 1.45], [6.08, 2.1, 5.84, 2.66], [5.66, 2.78, 5.08, 2.8]], TOP = [[5.08, 2.87], [5.72, 2.85], [5.5, 3.14, 5.08, 3.16]];
  for (const g of [REAR, BAY, DOOR, TOP]) {
    if (mode === 0) { c.globalCompositeOperation = 'destination-out'; poly(g, '#000'); c.globalCompositeOperation = 'source-over'; } else poly(g, mode === 1 ? 'rgb(0,14,30)' : '#fff');
    c.save(); trace(g); c.clip(); c.strokeStyle = k('#08090a', 'rgb(0,24,30)'); c.lineWidth = 0.13; trace(g); c.stroke(); c.restore();
  }
  for (const x of [-4.55, -2.9, -1.2, 0.5]) line(x, 2.16, x + 0.05, 3.13, 0.075, k('#08090a', 'rgb(0,24,30)')); line(5.04, 1.5, 5.04, 3.17, 0.07, k('#08090a', 'rgb(0,60,30)'));
  // montant argent galbé qui descend autour de la roue avant
  if (col) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(2.5, 3.2); c.bezierCurveTo(2.3, 2.4, 2.36, 1.9, 2.9, 1.52); c.bezierCurveTo(3.3, 1.28, 4.3, 1.42, 6.3, 1.2); c.stroke(); c.strokeStyle = 'rgba(20,22,26,.4)'; c.beginPath(); c.moveTo(2.47, 3.2); c.bezierCurveTo(2.27, 2.4, 2.32, 1.88, 2.88, 1.49); c.bezierCurveTo(3.3, 1.24, 4.3, 1.39, 6.3, 1.17); c.stroke(); }
  // soutes, portes, joints
  line(-2.4, 1.36, 2.35, 1.36, 0.012); for (const x of [-1.05, 0.65, 2.35]) line(x, 0.38, x, x === 2.35 ? 2.1 : 1.36); line(-1.95, 0.38, -1.95, 2.1); line(-1.05, 1.36, -1.05, 2.1); line(4.72, 0.4, 4.72, 1.6); line(-2.4, 0.38, -2.4, 0.95); line(-4.15, 0.38, -4.15, 0.8);
  if (!left) { line(5.05, 0.4, 5.05, 2.84, 0.035, DARK); line(6.27, 0.42, 6.22, 1.5, 0.03, DARK); line(5.05, 0.42, 6.27, 0.42, 0.03, DARK); }
  poly([[-5.95, 0.95], [-5.35, 0.95], [-5.35, 1.4], [-5.95, 1.4]], k('rgba(8,50,22,.9)', 'rgb(0,170,20)')); if (col) for (let i = 0; i < 8; i++) line(-5.93, 0.98 + i * 0.056, -5.37, 0.98 + i * 0.056, 0.016, '#1a9a48');
  poly([[-2.32, 1.02], [-2.02, 1.02], [-2.02, 1.2], [-2.32, 1.2]], DARK);
  poly([[-7, 0.27], [7, 0.27], [7, 0.36], [-7, 0.36]], DARK);
  for (const x of [-4.9, -0.2, 1.5, 4.85]) { c.fillStyle = k('#ff8a1f', 'rgb(0,50,0)'); c.beginPath(); c.roundRect(x, 0.86, 0.15, 0.06, 0.02); c.fill(); } c.fillStyle = k('#ff8a1f', 'rgb(0,50,0)'); c.beginPath(); c.arc(4.86, 1.42, 0.05, 0, 7); c.fill();
  for (const x of [-0.55, 1.05]) { c.fillStyle = DARK; c.beginPath(); c.roundRect(x, 0.6, 0.13, 0.05, 0.02); c.fill(); }
  c.restore();
  if (mode === 2) return texOf(cv, false);
  const X = (x) => (left ? (7 - x) * S : (x + 7) * S), Yy = (y) => (4 - y) * S;
  // lettrage peint, blason, « Elche c.f. »
  const w = 4.75 * S, h = w * (script.height / script.width), t = document.createElement('canvas'); t.width = w; t.height = h; const tc = t.getContext('2d'); tc.drawImage(script, 0, 0, w, h); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = k(RED, 'rgb(0,70,20)'); tc.fillRect(0, 0, w, h); c.drawImage(t, X(0.35) - w / 2, Yy(2.13));
  const ch = 1.24 * S, cw = ch * (crest.width / crest.height), cx = X(-4.55); if (col) c.drawImage(crest, cx - cw / 2, Yy(2.06), cw, ch);
  c.textAlign = 'center'; c.fillStyle = k('#15171a', 'rgb(0,90,10)'); c.font = `italic 700 ${0.27 * S}px "Inter Tight",Arial,sans-serif`; c.fillText('Elche c.f.', X(-4.85), Yy(0.47));
  c.font = `600 ${0.1 * S}px "Inter Tight",Arial,sans-serif`; c.fillStyle = k('#c9ced4', 'rgb(0,60,60)'); c.textAlign = 'left'; c.globalAlpha = 0.9; if (!left) c.fillText('IRIZAR', X(3.9), Yy(1.98)); return texOf(cv, col);
}

const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), flat = (l) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)));
export const ROW = (r) => 4.3 - r * 0.86, FLOOR = 1.3;
/** Habitacle : plancher, pavillon, porte-bagages, sièges, poste de conduite. */
export function cabin(mat, add) {
  const lining = mat(0x9a9da2, { roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), floor = mat(0x34373c, { roughness: 0.85, metalness: 0 }), fabric = mat(0x27303f, { roughness: 0.95, metalness: 0 }), cloth = mat(0xe4e6e8, { roughness: 0.9, metalness: 0 }), led = mat(0xffffff, { emissive: 0xffe9c8, emissiveIntensity: 2.6 }), black = mat(0x17181b, { roughness: 0.6, metalness: 0.1 });
  add(flat([box(11.5, 0.04, 1.9, 0.1, FLOOR, -0.19), box(10.7, 0.04, 0.44, -0.33, FLOOR, 0.98)]), floor);
  add(flat([box(11.1, 0.03, 1.9, 0, 3.27, 0), box(10.7, 0.86, 0.02, -0.33, 1.72, 1.19), box(11.5, 0.86, 0.02, 0.05, 1.72, -1.19), box(0.03, 1.9, 2.3, -5.7, 2.25, 0), box(9.8, 0.13, 0.4, -0.6, 3.04, 0.86), box(10.2, 0.13, 0.4, -0.4, 3.04, -0.86), box(0.04, 1.45, 0.78, 5.0, 1.32, 0.8)]), lining);
  add(flat([box(9.8, 0.02, 0.05, -0.6, 2.965, 0.68), box(9.8, 0.02, 0.05, -0.6, 2.965, -0.68)]), led);
  const s = [], h = []; const seat = (x, z) => { s.push(new RoundedBoxGeometry(0.48, 0.15, 0.42, 2, 0.05).translate(x + 0.02, 1.71, z), new RoundedBoxGeometry(0.14, 0.82, 0.42, 2, 0.06).rotateZ(0.16).translate(x - 0.27, 2.1, z), box(0.3, 0.36, 0.3, x, 1.48, z)); h.push(new RoundedBoxGeometry(0.155, 0.24, 0.3, 2, 0.05).rotateZ(0.16).translate(x - 0.325, 2.42, z)); };
  for (let r = 0; r < 12; r++) for (const z of [-0.94, -0.5, 0.5, 0.94]) seat(ROW(r), z); seat(5.3, -0.62); add(flat(s), fabric); add(flat(h), cloth);
  add(flat([new RoundedBoxGeometry(0.62, 0.42, 1.75, 2, 0.1).translate(6.12, 1.55, -0.32), new THREE.TorusGeometry(0.23, 0.02, 8, 28).rotateY(Math.PI / 2).rotateZ(-0.95).translate(5.78, 1.98, -0.62), box(0.3, 0.05, 0.05, 5.88, 1.86, -0.62)]), black);
}
