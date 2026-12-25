// Panneau filaire 2D
let s = 1; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const TAU = Math.PI * 2;

// ---------- panneau filaire vu du dessus (repère 700 x 830)
export function wirePanel(cv) {
  const c = cv.getContext('2d'); let W, H, k, ox, oy; s = 55;
  const dust = Array.from({ length: 170 }, () => [rnd(), rnd(), rnd()]);
  const size = () => { const d = Math.min(devicePixelRatio, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); k = Math.max(W / 700, H / 830) * (W / H > 1.1 ? 0.75 : 1); ox = (W - 700 * k) / 2; oy = (H - 830 * k) / 2; };
  size();
  const L = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  const lbl = (t, x, y, col, reveal = 1, sz = 11) => { c.font = `600 ${sz}px "Geist Mono", monospace`; c.letterSpacing = '1.6px'; c.fillStyle = col; c.fillText(t.slice(0, Math.ceil(t.length * Math.max(0, Math.min(1, reveal)))), x, y); };
  /** Autocar vu du dessus ; x,y = essieu arrière, a = cap. */
  function truck(x, y, a, _b, z = 1, al = 1) {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(z, z); c.globalAlpha *= al; c.lineWidth = 0.9 / z;
    c.strokeStyle = '#a9bdf0'; c.beginPath(); c.moveTo(-292, -39); c.lineTo(96, -39); c.quadraticCurveTo(134, -36, 139, 0); c.quadraticCurveTo(134, 36, 96, 39); c.lineTo(-292, 39); c.quadraticCurveTo(-300, 39, -300, 30); c.lineTo(-300, -30); c.quadraticCurveTo(-300, -39, -292, -39); c.stroke();
    c.strokeStyle = 'rgba(150,175,235,.55)'; c.strokeRect(-288, -33, 378, 66); c.strokeRect(-150, -20, 92, 40); L(-288, 0, -150, 0); L(-58, 0, 90, 0);
    c.strokeStyle = '#dbe4ff'; c.beginPath(); c.moveTo(98, -34); c.quadraticCurveTo(116, 0, 98, 34); c.stroke(); for (const q of [-1, 1]) { c.beginPath(); c.moveTo(100, q * 34); c.quadraticCurveTo(140, q * 44, 150, q * 50); c.lineTo(152, q * 42); c.stroke(); }
    c.strokeStyle = 'rgba(225,235,255,.6)'; for (const w of [-240, -204, 52]) for (const q of [-43, 35]) c.strokeRect(w, q, 30, 8);
    c.strokeStyle = 'rgba(170,190,240,.7)'; for (let i = 0; i < 13; i++) for (const q of [-30, -16, 6, 20]) c.strokeRect(-280 + i * 28, q, 13, 10);
    c.restore();
  }
  const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const scenes = [
    (p) => { // portique
      const x = -150 + ease(p * 1.15) * 690, o = ease((p - 0.35) * 5);
      c.strokeStyle = '#8ea4dc'; for (let i = 0; i < 3; i++) c.strokeRect(150 + i * 5, 365 + i * 5, 165 - i * 26, 95 - i * 10); c.strokeRect(235, 372, 60, 80);
      c.save(); c.translate(238, 365); c.rotate(-o * 1.35); c.strokeRect(-5, -290, 10, 290); for (let i = 0; i < 7; i++) L(-5, -20 - i * 40, 5, -40 - i * 40); c.restore();
      c.save(); c.translate(238, 590); c.rotate(o * 1.35); c.strokeRect(-5, 0, 10, 290); for (let i = 0; i < 7; i++) L(-5, 20 + i * 40, 5, 40 + i * 40); c.restore();
      truck(x, 535, 0, 0); const r = (p - 0.42) * 7;
      c.strokeStyle = 'rgba(242,197,33,.5)'; if (p > 0.25 && p < 0.65) { const sx = 235 + Math.sin(p * 60) * 70; L(sx, 490, sx, 580); }
      lbl('▪ SALIDA 07:40', x + 10, 486, '#ff5a4d', r, 10); lbl('▪ MELILLENSE', x - 190, 610, '#f2c521', r - 0.6, 12); lbl('▪ ABS · ASR · ESP', x - 330, 632, '#ff5a4d', r - 1, 10);
    },
    (p) => { // quais
      c.strokeStyle = 'rgba(150,175,235,.7)'; c.strokeRect(20, 10, 660, 38); for (let i = 0; i < 9; i++) c.strokeRect(34 + i * 76, 20, 46, 28);
      for (let i = 0; i < 9; i++) { const x = 20 + i * 82; L(x, 60, x, 318); if (i < 8) { c.globalAlpha *= 0.55; lbl(String(7 + i), x + 28, 200, '#d5def5', 1, 24); c.globalAlpha /= 0.55; } }
      truck(225, 270, Math.PI / 2, Math.PI / 2, 0.8); truck(553, 270, Math.PI / 2, Math.PI / 2, 0.8);
      c.setLineDash([12, 10]); c.strokeStyle = '#8b95b5'; L(20, 466, 680, 466); c.setLineDash([]);
      const e = ease(p * 1.2); truck(389, 690 - e * 400, Math.PI / 2, Math.PI / 2, 0.8);
      c.fillStyle = `rgba(242,197,33,${0.1 * ease(p * 4) * (0.6 + 0.4 * Math.sin(p * 50))})`; c.fillRect(350, 60, 78, 258);
      c.fillStyle = 'rgba(255,255,255,.09)'; c.beginPath(); c.roundRect(200, 108, 380, 56, 6); c.fill(); lbl(p > 0.8 ? 'RUTA ESCOLAR LISTA ✓' : 'ASIGNADO A PLAZA 11', 268, 141, '#f2c521', p * 9, 14);
    },
    (p) => { // trajectoire
      const f = (t) => [60 + t * 560, 640 - Math.pow(t, 1.7) * 470]; const t = 0.16 + ease(p) * 0.72, [x, y] = f(t), q = f(t + 0.02), b = f(t - 0.18);
      c.strokeStyle = '#f2c521'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i <= 60; i++) { const u = t + (i / 60) * (1.15 - t), v = f(u); i ? c.lineTo(...v) : c.moveTo(...v); } c.stroke(); c.lineWidth = 0.9;
      truck(x, y, Math.atan2(q[1] - y, q[0] - x), Math.atan2(y - b[1], x - b[0]), 0.85);
      for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(150,175,235,.7)'; c.strokeRect(300 + i * 68, 690, 46, 190); for (let j = 0; j < 6; j++) L(300 + i * 68, 710 + j * 26, 346 + i * 68, 714 + j * 26); }
      lbl('▪ MELILLENSE', x - 40, y + 70, '#f2c521', p * 5, 12); lbl('▪ ELCHE', x - 210, y + 88, '#ff5a4d', p * 5 - 0.6, 10);
      c.fillStyle = 'rgba(255,255,255,.09)'; c.beginPath(); c.roundRect(170, 30, 360, 54, 6); c.fill(); lbl(p > 0.7 ? 'DESTINO: EUROPA ✓' : 'CIRCUITO EN MARCHA', 262, 62, '#f2c521', p * 9, 14);
    },
    (p) => { // plan des places
      const x = 235, y = 96, w = 230, h = 700; c.strokeStyle = '#a9bdf0'; c.beginPath(); c.roundRect(x, y, w, h, [74, 74, 18, 18]); c.stroke(); c.strokeStyle = 'rgba(150,175,235,.4)'; c.beginPath(); c.roundRect(x + 9, y + 9, w - 18, h - 18, [66, 66, 12, 12]); c.stroke();
      const n = Math.round(ease(p * 1.35) * 68); let k = 0;
      for (let r = 0; r < 17; r++) for (const q of [18, 63, 131, 176]) { const on = k++ < n; c.fillStyle = on ? (k <= 4 ? '#ff5a4d' : '#f2c521') : 'transparent'; c.strokeStyle = 'rgba(190,205,245,.75)'; c.beginPath(); c.roundRect(x + q, y + 92 + r * 34.5, 36, 25, 6); if (on) c.fill(); c.stroke(); }
      lbl(`▪ ${n} PLAZAS`, 500, 150, '#f2c521', 1, 15); const g = (p - 0.18) * 7; c.strokeStyle = '#ff5a4d'; if (g > 0) { c.strokeRect(465, 184, 44 * Math.min(1, g), 40); lbl('▪ PLATAFORMA PMR', 520, 208, '#ff5a4d', g, 11); }
    },
  ];
  return { size, draw(pos, time) {
    const i = Math.min(3, Math.max(0, Math.floor(pos))), p = Math.min(1, Math.max(0, pos - i));
    c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); const g = c.createRadialGradient(W * 0.95, H * 0.1, 0, W * 0.95, H * 0.1, W * 1.1); g.addColorStop(0, '#2b2b2b'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const d of dust) { c.fillStyle = `rgba(200,220,255,${0.2 + 0.6 * Math.abs(Math.sin(time * 0.7 + d[2] * 30))})`; c.fillRect(((d[0] + time * 0.002 * d[2]) % 1) * W, d[1] * H, 1.3, 1.3); }
    c.save(); c.translate(ox, oy); c.scale(k, k); c.lineWidth = 0.9;
    c.globalAlpha = Math.min(1, i ? p * 10 : 1, i < 3 ? (1 - p) * 10 : 1); scenes[i](p); c.restore();
  } };
}
