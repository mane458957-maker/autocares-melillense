import Lenis from 'lenis';
import { createHero, stage } from './scene.js';
import { applyShapes } from './shapes.js';
import { wirePanel } from './draw.js';

const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- découpe des titres en lettres (le texte reste lisible par les lecteurs d'écran)
function split(el) {
  const text = el.innerText.replace(/\s+/g, ' ').trim(); let i = 0;
  const box = document.createElement('span'); box.setAttribute('aria-hidden', 'true');
  [...el.childNodes].forEach((n) => {
    if (n.nodeName === 'BR') return box.append(document.createElement('br'));
    n.textContent.split(/\s+/).filter(Boolean).forEach((w) => {
      const word = document.createElement('span'); word.className = 'w';
      for (const ch of w) { const c = document.createElement('span'); c.className = 'c'; c.style.setProperty('--i', i++); c.textContent = ch; word.append(c); }
      box.append(word, ' ');
    });
  });
  const sr = document.createElement('span'); sr.textContent = text; sr.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
  el.replaceChildren(sr, box);
}
$$('[data-type],.reveal,[data-scrub]').forEach(split);

// ---- équipements à bord et repères
const I = { wifi: 'M3 9a13 13 0 0 1 18 0M6 12.500a8.500 8.500 0 0 1 12 0M9 16a4 4 0 0 1 6 0M12 19.500v.01', seat: 'M7 3l2 10h7M9 13l-1 4h9M16 13v4M6 21h12', gps: 'M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z', fridge: 'M7 3h10v18H7zM7 10h10M10 6v1.500M10 13v3', light: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V15h7v-1.100A6 6 0 0 0 12 3z', glass: 'M4 5h13v13H4zM8 5V3h13v13h-4M7 12l4-4', belt: 'M6 3l12 18M18 3l-5 7M6 21l4-6M9.500 11h5v4h-5z', bag: 'M5 8h14v12H5zM9 8V4h6v4M9 12v4M15 12v4', radio: 'M4 10h16v10H4zM8 10l9-6M8 15h.01M12 14h5M12 17h5', lift: 'M10 5.500v.01M10 8v5h4l2 5M10 10h4M8.500 11.500a4.500 4.500 0 1 0 5.500 6M3 21.500h18' };
const ic = (k, t) => `<span class="ic"><svg viewBox="0 0 24 24">${`<path d="${I[k]}"/>`}</svg>${t}</span>`;
const EXTRAS = [['wifi', 'Wifi gratuito'], ['seat', 'Asientos reclinables'], ['gps', 'Sistema GPS'], ['fridge', 'Nevera'], ['light', 'Luz de lectura'], ['glass', 'Doble cristal'], ['belt', 'Cinturón en cada plaza'], ['bag', 'Gran maletero'], ['radio', 'Radioemisora'], ['lift', 'Plataforma PMR']].map((x) => ic(...x));
const STATS = [['1975', 'Empezamos a rodar'], ['1978', 'Transporte escolar'], ['+30', 'años con deportistas'], ['68', 'plazas como máximo'], ['2015', 'Medalla al Mérito']].map(([b, t]) => `<span class="stat"><b>${b}</b>${t}</span>`);
function wall(el, set) {
  const C = +el.dataset.cols, R = +el.dataset.rows, s = 'var(--s)'; let h = ''; el.style.setProperty('--c', C); el.style.setProperty('--r', R);
  for (let i = 0; i <= C; i++) h += `<i class="vl" style="left:calc(${s}*${i});transition-delay:${i * 50}ms"></i>`;
  for (let j = 0; j <= R; j++) h += `<i class="hl" style="top:calc(${s}*${j})"></i>`;
  for (let j = 0; j <= R; j++) for (let i = 0; i <= C; i++) if (C < 8 || (i * 7 + j * 5) % 3) h += `<i class="x" style="--i:${(i * 3 + j * 5) % 9};left:calc(${s}*${i});top:calc(${s}*${j})"></i>`;
  set.forEach((l, n) => { h += `<div class="cell" style="--i:${n};left:calc(${s}*${n % C});top:calc(${s}*${(n / C) | 0})">${l}</div>`; });
  el.innerHTML = h;
}
wall($('#wall1'), EXTRAS); wall($('#wall2'), STATS);

// ---- apparitions
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.25 });
$$('.reveal,.card,.grid-wall').forEach((e) => io.observe(e));

// ---- menu
const MENU = [
  [['Transporte escolar', 'Rutas a medida entre casa y el colegio. Lo hacemos desde 1978.', ['Ver servicios#platform', 'Pedir presupuesto#contact']], ['Servicio discrecional', 'Excursiones, circuitos, transfers y visitas por España y Europa.', ['Ver servicios#platform', 'Pedir presupuesto#contact']], ['Universitario', 'Ruta desde la Vega Baja hasta la Universidad de Alicante.', ['Ver servicios#platform']], ['Congresos y bodas', 'Planificamos y coordinamos cada traslado de tu evento.', ['Ver servicios#platform', 'Pedir presupuesto#contact']], ['Equipos deportivos', 'Partidos, torneos y concentraciones, con autocares VIP.', ['El equipo de Elche#equipo', 'Pedir presupuesto#contact']]],
  [['Microbuses', 'De 28 a 40 plazas, para grupos pequeños.', ['Ver la flota#flota', '¿Cuál necesito?#calculator']], ['Autocares estándar', 'De 54 a 59 plazas.', ['Ver la flota#flota', '¿Cuál necesito?#calculator']], ['Autocares de 68 plazas', 'La mayor capacidad en un solo vehículo.', ['Ver la flota#flota', '¿Cuál necesito?#calculator']], ['Autocares VIP', 'Mesas de juego, cafetera, televisión y WC.', ['Pedir presupuesto#contact']], ['Adaptados PMR', 'Con plataforma elevadora para sillas de ruedas.', ['Pedir presupuesto#contact']]],
  [['Seguridad a bordo', 'ABS, ASR, ESP, limitador de velocidad y arcos de seguridad.', ['Ver más#why', 'Preguntas frecuentes#faq']], ['Buenas prácticas', 'Qué conviene comprobar antes de contratar un autocar.', ['Preguntas frecuentes#faq']], ['Calidad y medio ambiente', 'Un sistema integrado de gestión, orientado a la mejora continua.', ['Leer la política|https://autocaresmelillense.com/politica-de-calidad-medio-ambiente-y-calidad-turistica/']]],
];
const drop = $('#drop'), dl = $('.drop-l'), dr = $('.drop-r'), burger = $('.burger'), navB = $$('[data-menu]'); let closeT;
const side = (m, i) => { $$('button', dl).forEach((b, j) => b.classList.toggle('on', i === j)); const [t, d, l] = m[i]; dr.innerHTML = `<h4>${t}</h4><p>${d}</p>` + l.map((x, j) => { const [n, u] = x.includes('|') ? x.split('|') : [x.split('#')[0], '#' + x.split('#')[1]]; return `<a href="${u}" style="animation-delay:${60 + j * 50}ms">${n}</a>`; }).join(''); };
function openMenu(i) {
  clearTimeout(closeT); const m = i < 0 ? MENU.flat() : MENU[i]; navB.forEach((b, j) => { b.classList.toggle('on', i === j); b.setAttribute('aria-expanded', i === j); });
  dl.innerHTML = m.map((x) => `<button>${x[0]}<svg><use href="#chev"/></svg></button>`).join(''); $$('button', dl).forEach((b, j) => { b.onmouseenter = b.onfocus = b.onclick = () => side(m, j); }); side(m, 0); drop.classList.add('open');
}
const closeMenu = () => { drop.classList.remove('open'); navB.forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-expanded', false); }); burger.setAttribute('aria-expanded', false); };
navB.forEach((b, i) => { b.onmouseenter = () => openMenu(i); b.onclick = () => openMenu(i); });
$('.header').onmouseleave = () => { if (innerWidth > 860) closeT = setTimeout(closeMenu, 180); }; $('.header').onmouseenter = () => clearTimeout(closeT);
burger.onclick = () => { if (drop.classList.contains('open')) closeMenu(); else { openMenu(-1); burger.setAttribute('aria-expanded', true); } };
addEventListener('keydown', (e) => e.key === 'Escape' && closeMenu());

// ---- défilement
const lenis = new Lenis({ lerp: calm ? 1 : 0.1 }); lenis.stop();
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); closeMenu(); lenis.scrollTo(a.getAttribute('href') === '#top' ? 0 : $(a.getAttribute('href')), { offset: a.getAttribute('href') === '#top' ? 0 : -90, duration: 1.6 }); });

// ---- asistente: qué autocar necesita cada grupo
const f = $('.calc-l'), shown = { cap: 0, free: 0, drv: 0 }; let goal = { ...shown }, summary = '';
const FLEET = [[40, 'microbús', 'microbuses', 'de 28 a 40 plazas'], [59, 'autocar estándar', 'autocares estándar', 'de 54 a 59 plazas'], [68, 'autocar', 'autocares', 'de 68 plazas']];
function compute() {
  const v = (n) => +f.elements[n].value || 0, pax = clamp(Math.round(v('pax')), 1, 680), n = Math.ceil(pax / 68), each = Math.ceil(pax / n), [cap, one, many, size] = FLEET.find(([c]) => c >= each), name = `${n} ${n > 1 ? many : one} ${size}`;
  const vip = f.elements.level.value === 'vip', pmr = v('pmr') > 0, hours = v('hours');
  goal = { cap: cap * n, free: cap * n - pax, drv: n * (hours > 9 ? 2 : 1) };
  $('#o-name').textContent = name; $('#o-note').textContent = [vip ? 'Acabado VIP' : 'Equipamiento estándar', pmr && 'con plataforma PMR'].filter(Boolean).join(', ');
  const r = f.elements.hours; r.style.setProperty('--v', ((hours - 1) / 13) * 100 + '%'); $('#o-hours').textContent = hours + ' h'; $$('.ticks span').forEach((s, i) => s.classList.toggle('on', i === (hours < 5 ? 0 : hours <= 9 ? 1 : 2)));
  summary = `Hola, necesito presupuesto para un viaje:\n\n- Personas: ${pax}\n- Con movilidad reducida: ${v('pmr')}\n- Salida: ${f.elements.from.value || '(por definir)'}\n- Destino: ${f.elements.to.value || '(por definir)'}\n- Nivel: ${vip ? 'VIP' : 'Estándar'}\n- Conducción por día: ${hours} h\n- Propuesta orientativa: ${name}\n`;
}
f.addEventListener('input', compute); compute(); let calcSeen = false;
new IntersectionObserver((e) => { if (e[0].isIntersecting) calcSeen = true; }, { threshold: 0.2 }).observe($('.calc-r'));
const outs = Object.fromEntries(Object.keys(shown).map((k) => [k, $('#o-' + k)]));

// ---- correo: los formularios abren un mensaje ya redactado
const mail = (subject, body) => { const a = document.createElement('a'); a.href = `mailto:info@autocaresmelillense.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; document.body.append(a); a.click(); a.remove(); };
$('#ask').onclick = () => mail('Solicitud de presupuesto', summary);
$('#team-cta').addEventListener('click', () => { $('.cform').elements.servicio.value = 'Equipos deportivos'; });
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { e[0].target.classList.add('in'); o.disconnect(); } }, { threshold: 0.3 }).observe($('.team'));
$('.cform').addEventListener('submit', (e) => { e.preventDefault(); const d = new FormData(e.target); mail(`Consulta web: ${d.get('servicio')}`, `Nombre: ${d.get('nombre')}\nTeléfono: ${d.get('telefono') || '-'}\nEmail: ${d.get('email')}\nCliente: ${d.get('cliente')}\nServicio: ${d.get('servicio')}\n\n${d.get('mensaje')}`); const b = $('.submit', e.target); b.textContent = 'Revisa y envía el correo'; setTimeout(() => (b.textContent = 'Preparar correo'), 4000); });

// ---- carrousel
const slides = $$('.slide'), pt = $$('#ptabs button'), track = $('.track'); let cur = 0;
function go(i) {
  cur = clamp(i, 0, slides.length - 1); slides.forEach((s, j) => s.classList.toggle('on', j === cur)); pt.forEach((s, j) => s.classList.toggle('on', j === cur)); $('#prev').disabled = !cur; $('#next').disabled = cur === slides.length - 1;
  const closed = Math.min(520, innerWidth * 0.8); track.style.transform = `translateX(${-cur * (closed + 20)}px)`;
}
slides.forEach((s, i) => (s.onclick = () => i !== cur && go(i))); pt.forEach((s, i) => (s.onclick = () => go(i))); $('#prev').onclick = () => go(cur - 1); $('#next').onclick = () => go(cur + 1); go(0);
let sx = null; track.addEventListener('pointerdown', (e) => (sx = e.clientX)); addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 60) go(cur + (e.clientX < sx ? 1 : -1)); sx = null; });

// ---- FAQ
const FAQ = [
  [['¿Qué debo indicar para pedir presupuesto?', 'El número de plazas, las horas y los lugares de salida y regreso, el itinerario, las paradas y el tiempo que necesitas el autocar cada día.'], ['¿Qué debe aclarar el precio?', 'Si incluye las dietas del conductor, los peajes y el IVA. Pídenos siempre el presupuesto por escrito.'], ['¿Cómo se confirma el servicio?', 'Cuando el presupuesto te convenza, lo formalizamos con un contrato de transporte discrecional.'], ['¿Qué documentos puedo solicitar?', 'El certificado de estar al corriente con la Seguridad Social y Hacienda, los seguros en vigor, la tarjeta de ITV y la autorización de transporte.']],
  [['¿Cuándo hace falta un segundo conductor?', 'Cuando el viaje supera las 9 horas de conducción. Además, el conductor debe descansar 11 horas entre jornadas, reducibles a 9 dos veces por semana.'], ['¿Todos los asientos llevan cinturón?', 'Sí. Todas las plazas de todos los vehículos tienen cinturón homologado y su uso es obligatorio.'], ['¿Qué sistemas de seguridad llevan los autocares?', 'Frenos ABS, control de tracción ASR, control de estabilidad ESP, limitador de velocidad y arcos de seguridad.'], ['¿Cómo se forman los conductores?', 'Con cursos iniciales y continuos: primeros auxilios, conducción en situaciones extremas y certificado de aptitud profesional.']],
  [['¿Hay wifi?', 'Sí, el wifi a bordo es gratuito.'], ['¿Qué añade un autocar VIP?', 'Apoyabrazos, reposapiés, mesas de juego, cafetera, televisión, DVD y WC, entre otras comodidades.'], ['¿Puede viajar una persona en silla de ruedas?', 'Sí. Disponemos de vehículos con plataforma elevadora y de personal especializado para ayudar. Indícalo al pedir presupuesto.']],
  [['¿De dónde sale la ruta universitaria?', 'De San Fulgencio, Rojales, Benijófar, Formentera, Heredades, Almoradí, Dolores y Catral, con destino a la Universidad de Alicante.'], ['¿Dónde consulto bonos y horarios?', 'Los gestiona la Asociación de Estudiantes Universitarios de la Vega Baja. Su teléfono figura en la <a href="https://autocaresmelillense.com/servicios/transporte-universitario/" style="text-decoration:underline">página del servicio</a>.'], ['¿Organizáis viajes de fin de curso?', 'Sí. Pídenos presupuesto sin compromiso.']],
];
const acc = $('#acc'), ft = $$('#ftabs button');
function faq(i) { ft.forEach((b, j) => b.classList.toggle('on', i === j)); acc.innerHTML = FAQ[i].map(([q, a], j) => `<div class="qa" style="animation:up .6s ${j * 60}ms cubic-bezier(.22,1,.36,1) both"><button aria-expanded="false">${q}<i></i></button><div><p>${a}</p></div></div>`).join(''); }
ft.forEach((b, i) => (b.onclick = () => faq(i))); faq(0);
acc.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const q = b.parentNode, o = !q.classList.contains('open'); $$('.qa', acc).forEach((x) => { x.classList.remove('open'); $('button', x).setAttribute('aria-expanded', false); }); q.classList.toggle('open', o); b.setAttribute('aria-expanded', o); };

// ---- circuits du pied de page
const PATHS = ['M-10 120H60Q145 120 145 200V430Q145 520 95 440L-10 290', 'M0 610H300Q400 610 360 700L200 920Q170 960 170 1085', 'M1450 395H1360Q1296 395 1296 330V220Q1296 160 1230 160H1190', 'M940 1085V680Q940 610 1010 610H1270Q1310 610 1340 660L1450 800', 'M575 0V60Q575 120 640 120H820Q880 120 880 60V0'];
$('.circuit').innerHTML = PATHS.map((d, i) => `<path d="${d}" stroke="#fff" stroke-opacity=".09"/><path class="run" d="${d}" stroke="#ffb0a8" stroke-width="1.6" stroke-linecap="round" style="filter:drop-shadow(0 0 6px #dc281e)" pathLength="1000" stroke-dasharray="26 974" data-o="${i * 230}"/>`).join('');
const runs = $$('.run');

// ---- boucle principale
const hero = $('.hero'), typed = $$('[data-type]'), RANGE = [[0.05, 0.25], null, [0.44, 0.8], [0.87, 9]], hint = $('.scroll-hint');
const scrub = $$('[data-scrub]').map((el) => ({ el, cs: $$('.c', el), lime: el.dataset.scrub === 'lime', n: -1 }));
const steps = $('.steps'), stepEls = $$('.step'), num = $('.step-n'), wire = wirePanel($('#wire')), quote = $('.quote'), still = $('.quote img'), foot = $('.footer');
let gl = null; try { gl = createHero($('#gl')); } catch (e) { console.warn('WebGL indisponible', e); }
let vh = innerHeight, smoothP = 0;
const onScreen = (r) => r.bottom > 0 && r.top < vh;
function resize() { vh = innerHeight; applyShapes(); gl?.resize(); wire.size(); go(cur); }
addEventListener('resize', resize); new ResizeObserver(applyShapes).observe(document.body); document.fonts.ready.then(applyShapes); applyShapes();

function frame(ms) {
  requestAnimationFrame(frame); lenis.raf(ms); const t = calm ? 0 : ms / 1000;
  const hr = hero.getBoundingClientRect(), raw = clamp(-hr.top / (hr.height - vh)), { p, b } = stage(raw);
  if (hr.bottom > 0) { smoothP += (raw - smoothP) * (calm ? 1 : 0.14); gl?.render(smoothP, t); const ready = document.documentElement.classList.contains('ready'); typed.forEach((e, i) => e.classList.toggle('in', ready && (RANGE[i] ? p >= RANGE[i][0] && p < RANGE[i][1] && (i || !b) : b > 0.08 && p < 0.33))); hint.style.opacity = p < 0.03 ? 1 : 0; }
  for (const s of scrub) { const r = s.el.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) continue; const span = s.lime ? vh * 0.5 : vh * 0.22 + r.height * 0.6, n = Math.round(clamp((vh * (s.lime ? 0.85 : 0.72) - r.top) / span) * (s.cs.length + (s.lime ? 14 : 0))); if (n === s.n) continue; s.n = n; s.cs.forEach((c, i) => { const a = i < n - (s.lime ? 14 : 0); c.classList.toggle('a', a); if (s.lime) c.classList.toggle('l', !a && i < n); }); }
  const sr = steps.getBoundingClientRect();
  if (onScreen(sr)) { const mid = vh * 0.5; let pos = 0; stepEls.forEach((e, i) => { const r = e.getBoundingClientRect(); if (r.top < mid) pos = i + clamp((mid - r.top) / r.height, 0, 0.999); }); wire.draw(pos, t); num.style.setProperty('--n', Math.floor(pos)); num.style.setProperty('--y', clamp(mid - sr.top, 200, sr.height - 200) + 'px'); }
  const qr = quote.getBoundingClientRect(); if (onScreen(qr)) still.style.transform = `translateY(${(qr.top / vh) * 7}%)`;
  if (onScreen(foot.getBoundingClientRect())) runs.forEach((r) => r.setAttribute('stroke-dashoffset', -((t * 130 + +r.dataset.o) % 1000)));
  if (calcSeen) for (const k in shown) { const d = goal[k] - shown[k]; if (!d) continue; shown[k] = Math.abs(d) < 0.6 ? goal[k] : shown[k] + d * 0.09; outs[k].textContent = Math.round(shown[k]).toLocaleString('es-ES'); }
}
requestAnimationFrame(frame);

// ---- chargement
if (gl) { window.__joueurs = (D) => gl.players(D); const s = document.createElement('script'); s.src = 'assets/players.js'; document.body.append(s); }
const count = $('.count'); let assets = !gl; gl?.ready.then(() => { assets = true; }); const t0 = performance.now(), dur = calm ? 50 : 1300;
const tick = setInterval(() => { const k = Math.min(assets ? 1 : 0.9, clamp((performance.now() - t0) / dur)); count.textContent = String(Math.round(k * 100)).padStart(3, '0'); if (k < 1) return; clearInterval(tick); document.documentElement.classList.add('ready'); lenis.start(); setTimeout(() => document.documentElement.classList.add('done'), 1400); }, 30);
