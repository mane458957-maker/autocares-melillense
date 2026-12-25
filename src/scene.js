// Intro 3D pilotée par le scroll : route -> cour -> filaire -> tunnel -> rubans -> grille
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { busFactory, WHEEL_R } from './bus.js';
import { makeTeam, seatedTeam, BOARD, START } from './team.js';
import script from './tex/melillense.png';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => x * x * (3 - 2 * x);
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** Interpole des images clés [[p, valeur|tableau], …] */
function kf(p, k) {
  if (p <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (p > k[i][0]) continue;
    const [a, va] = k[i - 1], [b, vb] = k[i], t = smooth((p - a) / (b - a));
    return Array.isArray(va) ? va.map((v, j) => v + (vb[j] - v) * t) : va + (vb - va) * t;
  }
  return k[k.length - 1][1];
}

const shared = { uWave: { value: -10 }, uTime: { value: 0 }, uLine: { value: 1 }, uDpr: { value: 1 } };
const NOISE = `float h3(vec3 p){return fract(sin(dot(floor(p*8.),vec3(12.98,78.23,37.72)))*43758.54);}
float wd(vec3 p){return length(p.xz-vec2(3.,0.))+h3(p)*7.;}`;

function solidMat(color, o = {}) {
  const { phys, ...oo } = o, m = new THREE[phys ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ color, roughness: 0.62, metalness: 0.15, ...oo });
  m.customProgramCacheKey = () => `yard${m.userData.arch ? m.userData.arch.join() : 0}_${m.userData.door || 0}`;
  m.onBeforeCompile = (s) => {
    const dr = m.userData.door, inD = '(vLP.x>5.05&&vLP.y>.42&&vLP.y<2.82&&vLP.x<6.25-max(0.,vLP.y-1.3)*.37)', cut = dr === 1 ? `if${inD} discard;` : dr === 2 ? `if(!${inD}) discard;` : '';
    s.uniforms.uWave = shared.uWave; const arch = m.userData.arch ? m.userData.arch.map((x) => `if(length(vLP.xy-vec2(${x.toFixed(2)},${WHEEL_R}))<.645&&abs(vLP.z)>.8) discard;`).join('') : '';
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vLP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP=position;vec4 wp0=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp0=instanceMatrix*wp0;\n#endif\nvWP=(modelMatrix*wp0).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;varying vec3 vLP;uniform float uWave;${NOISE}`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float d=wd(vWP)-uWave; if(d<0.) discard; ${arch}${cut}
        gl_FragColor.rgb+=vec3(.45,.6,.9)*smoothstep(1.6,0.,d)*.5;`);
  };
  return m;
}
const lineMat = new THREE.ShaderMaterial({
  uniforms: shared, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 vWP;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec3 vWP;uniform float uWave,uLine,uTime;${NOISE}
    void main(){float a=smoothstep(6.,-2.,wd(vWP)-uWave);
    float s=.55+.45*sin(vWP.x*.9+vWP.y*2.+uTime*1.6);
    gl_FragColor=vec4(mix(vec3(.42,.55,.85),vec3(.9,.95,1.),s),a*uLine*(.35+.4*s));}`,
});
const pointMat = new THREE.ShaderMaterial({
  uniforms: shared, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `varying float vA;uniform float uWave,uTime,uDpr;${NOISE}
    void main(){vec4 w=modelMatrix*vec4(position,1.);float r=h3(position*9.);
    vA=smoothstep(9.,0.,wd(w.xyz)-uWave)*(.35+.65*abs(sin(uTime*(.6+r)+r*40.)));
    gl_Position=projectionMatrix*viewMatrix*w;gl_PointSize=uDpr*(1.+1.5*r);}`,
  fragmentShader: `varying float vA;uniform float uLine;void main(){float d=length(gl_PointCoord-.5);
    gl_FragColor=vec4(.78,.92,1.,smoothstep(.5,.2,d)*vA*uLine);}`,
});

const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

function edgePositions(geos, ang = 24) {
  const out = [];
  geos.forEach((g) => out.push(...new THREE.EdgesGeometry(g, ang).attributes.position.array));
  return out;
}
function wires(pos, density = 9) {
  const g = new THREE.Group(), pts = [];
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), lineMat));
  for (let i = 0; i < pos.length; i += 6) {
    const a = V(pos[i], pos[i + 1], pos[i + 2]), b = V(pos[i + 3], pos[i + 4], pos[i + 5]);
    const n = a.distanceTo(b) * density * 0.35;
    for (let j = 0; j < n; j++) { if (rnd() > n - j) continue; const q = a.clone().lerp(b, rnd()); const e = rnd() < 0.3 ? 0.5 : 0.04; pts.push(q.x + (rnd() - 0.5) * e, q.y + (rnd() - 0.5) * e, q.z + (rnd() - 0.5) * e); }
  }
  g.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), pointMat));
  g.traverse((o) => { o.frustumCulled = false; });
  return g;
}

let glowTex;
function glow() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 256; i++) { const t = i / 255, h = 10 + t * 54, g = x.createLinearGradient(0, 64 - h, 0, 64 + h), a = Math.pow(1 - t, 1.7) * Math.min(1, t * 12);
    g.addColorStop(0, 'rgba(255,205,140,0)'); g.addColorStop(0.5, `rgba(255,205,140,${a})`); g.addColorStop(1, 'rgba(255,205,140,0)'); x.fillStyle = g; x.fillRect(i, 0, 1, 128); }
  return (glowTex = new THREE.CanvasTexture(c));
}

function blobShadow() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.filter = 'blur(12px)'; x.fillStyle = '#000'; x.fillRect(22, 24, 212, 48); return new THREE.CanvasTexture(c);
}
/** Ciel, soleil bas et bandes lumineuses : sert uniquement aux reflets. */
function envMap(R) {
  const s = new THREE.Scene(), g = new THREE.PMREMGenerator(R);
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=y<0.?mix(vec3(.10,.07,.05),vec3(.025,.02,.02),min(1.,-y*2.5)):mix(vec3(1.25,1.02,.82),vec3(.50,.58,.72),smoothstep(0.,.42,y));
      c+=vec3(5.,2.7,1.1)*pow(max(dot(n,normalize(vec3(.75,.12,.5))),0.),26.);c+=vec3(.8,.85,1.)*smoothstep(.06,.0,abs(y-.62))*.8;gl_FragColor=vec4(c,1.);}` })));
  return g.fromScene(s, 0.01).texture;
}
function asphalt() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#b9b5b0'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) { const v = (rnd() * 46 + 150) | 0; x.fillStyle = `rgba(${v},${v - 3},${v - 7},.5)`; x.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
  x.globalAlpha = 0.05; for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#fff' : '#000'; x.beginPath(); x.ellipse(rnd() * 512, rnd() * 512, 30 + rnd() * 60, 14 + rnd() * 30, rnd() * 3, 0, 7); x.filter = 'blur(14px)'; x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(150, 150); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Palmier dattier (Elche) : stipe courbe + palmes à folioles. */
function palm(h, lean, trunk, leaf) {
  const T = new THREE.CatmullRomCurve3([V(0, 0, 0), V(lean * 0.25, h * 0.5, 0), V(lean, h, 0)]), tg = new THREE.TubeGeometry(T, 14, 0.2, 8), a = tg.attributes.position;
  for (let i = 0; i <= 14; i++) { const c = T.getPointAt(i / 14), k = 1.25 - 0.45 * (i / 14) + (i % 2) * 0.14 + (i > 12 ? 0.5 : 0); for (let j = 0; j <= 8; j++) { const q = i * 9 + j; a.setXYZ(q, c.x + (a.getX(q) - c.x) * k, a.getY(q), c.z + (a.getZ(q) - c.z) * k); } }
  trunk.push(tg.toNonIndexed());
  const v = [];
  for (let f = 0; f < 34; f++) {
    const az = f * 2.4 + rnd(), up = 1.15 - (f / 34) * 1.75, L = 2.3 + rnd() * 0.7, pt = (t) => { const r = L * t * Math.cos(up * (1 - t * 0.25)); return V(lean + Math.cos(az) * r, h + L * t * Math.sin(up) - 1.5 * t * t * L * 0.42, Math.sin(az) * r); };
    for (let i = 1; i < 17; i++) { const t = i / 17, p = pt(t), q = pt(t + 0.05), d = q.clone().sub(p).normalize(), side = V(-Math.sin(az), 0, Math.cos(az)), l = 0.62 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.18)); for (const s of [-1, 1]) { const e = p.clone().addScaledVector(side, s * l).addScaledVector(d, l * 0.7); e.y -= 0.16 + rnd() * 0.12; const w = p.clone().addScaledVector(d, 0.085); v.push(p.x, p.y, p.z, w.x, w.y, w.z, e.x, e.y, e.z); } }
    for (let i = 0; i < 8; i++) { const p = pt(i / 8), q = pt((i + 1) / 8); v.push(p.x, p.y, p.z - 0.02, q.x, q.y, q.z, p.x, p.y - 0.05, p.z + 0.03); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); leaf.push(g);
}
function signTex(img) { // enseigne du dépôt
  const c = document.createElement('canvas'); c.width = 1024; c.height = 300; const x = c.getContext('2d'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const i = new Image(); i.onload = () => { x.drawImage(i, 0, 0, 1024, 300); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#c9211a'; x.fillRect(0, 0, 1024, 300); t.needsUpdate = true; }; i.src = img; return t;
}

function buildYard(R) {
  const s = new THREE.Scene(); s.environment = envMap(R);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uDusk: { value: 0 }, uDim: { value: 1 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform float uDusk,uDim;void main(){float y=clamp(d.y/.19,0.,1.);
      vec3 a=mix(vec3(.93,.70,.42),vec3(.87,.75,.63),smoothstep(.2,.6,y));a=mix(a,vec3(.82,.80,.84),smoothstep(.5,.95,y));
      float sun=length((normalize(d)-normalize(vec3(.30,.035,-1.)))*vec3(1.,1.,1.));a+=vec3(1.,.72,.38)*(exp(-sun*9.)*.42);a=mix(a,vec3(1.,.95,.82),smoothstep(.034,.030,sun));
      vec3 b=mix(vec3(.90,.68,.50),vec3(.42,.50,.63),smoothstep(0.,1.,y));gl_FragColor=vec4(mix(a,b,uDusk)*uDim,1.);}`,
  }));
  s.add(sky);
  const gm = new THREE.MeshLambertMaterial({ color: 0x77675a, map: asphalt() });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), gm); ground.receiveShadow = true; s.add(ground);

  const groups = {}, wp = [], put = (key, geo, wire) => { (groups[key] ||= []).push(geo.index ? geo.toNonIndexed() : geo); if (wire) wp.push(...edgePositions([geo])); };
  // dépôt : bâtiment blanc, bandeau, portails et bureaux vitrés
  put('wall', box(46, 8.6, 16, 27, 4.3, -36), true); put('band', box(46.3, 1.2, 16.3, 27, 8.2, -36), true); put('wall', box(13, 10.4, 17.4, 9, 5.2, -36), true);
  for (let i = 0; i < 4; i++) { const x = 21 + i * 7.6; put('gate', box(5.4, 5.2, 0.2, x, 2.6, -27.95), true); for (let j = 1; j < 9; j++) put('gateline', box(5.4, 0.04, 0.06, x, j * 0.6, -27.82)); }
  for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) put('pane', box(2.3, 2.1, 0.12, 4.6 + i * 2.9, 2.2 + f * 3.9, -27.25), true);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.5).translate(9, 9.0, -27.24), new THREE.MeshBasicMaterial({ map: signTex(script), transparent: true, color: 0xffffff })); s.add(sign);
  // clôture, muret, lampadaires, marquage au sol
  for (let x = -110; x < -3; x += 3) put('metal', box(0.07, 2.2, 0.07, x, 1.5, -15)); for (const y of [2.55, 1.6]) put('metal', box(107, 0.05, 0.05, -56.5, y, -15)); put('kerb', box(107, 0.55, 0.35, -56.5, 0.27, -15), true);
  for (const [x, z] of [[-96, -13.4], [-66, -13.4], [-36, -13.4], [-8, -14], [25, -10.5], [44, -12]]) { put('metal', new THREE.CylinderGeometry(0.07, 0.12, 8.4, 8).translate(x, 4.2, z), true); put('metal', box(1.7, 0.1, 0.32, x + 0.7, 8.4, z), true); }
  put('quay', box(24, 0.13, 3.4, 11, 0.065, 3.65), true); put('kerb', box(24, 0.15, 0.16, 11, 0.075, 5.4)); put('kerb', box(0.16, 0.15, 3.5, -1, 0.075, 3.7)); // quai d'embarquement
  for (let i = 0; i < 9; i++) put('paint', new THREE.BoxGeometry(0.14, 0.02, 15).rotateY(0.86).translate(1 + i * 6.1, 0.02, -15.5));
  for (let i = 0; i < 26; i++) put('paint', box(2.6, 0.02, 0.14, -148 + i * 8, 0.02, 3.4)); put('paint', box(250, 0.02, 0.14, -30, 0.02, -4.4));
  // palmeraie
  const trunks = [], leaves = [], P = (x, z, h) => { const t = [], l = []; palm(h, (rnd() - 0.5) * 1.6, t, l); const ry = rnd() * 6; for (const g of [...t, ...l]) g.rotateY(ry).translate(x, 0, z); trunks.push(...t); leaves.push(...l); const top = h; for (let f = 0; f < 9; f++) { const a = f * 0.7, r = 2.2; wp.push(x, top, z, x + Math.cos(a) * r * 0.6, top + 0.8, z + Math.sin(a) * r * 0.6, x + Math.cos(a) * r * 0.6, top + 0.8, z + Math.sin(a) * r * 0.6, x + Math.cos(a) * r, top - 0.3, z + Math.sin(a) * r); } wp.push(x, 0, z, x, top, z); };
  for (let i = 0; i < 26; i++) P(-104 + i * 4.1 + rnd() * 1.6, -18.5 - rnd() * 13, 6 + rnd() * 5.5);
  for (const [x, z, h] of [[-92, 13, 5.4], [-70, 14, 6.2], [-49, 13, 5], [-30, 14.5, 6], [-15, 15.5, 4.6], [-11.5, 17.5, 5.6], [26, 13.5, 5.2], [30, 16, 6.2], [50, -21, 8]]) P(x, z, h);
  const lf = []; for (let i = 0; i < 19000; i++) { const q = i % 2, a = rnd() * 6.283, e = Math.acos(rnd()), k = 0.82 + rnd() * 0.22, m = (rnd() * 6) | 0, cx = (q ? -13.5 : 28) + (m - 2.5) * 1.45, cz = (q ? 16 : 14.5) + ((m * 7) % 3 - 1) * 0.5, R0 = 0.95 + ((m * 5) % 4) * 0.13; const p = V(cx + Math.cos(a) * Math.sin(e) * R0 * k, Math.cos(e) * R0 * k * 1.05, cz + Math.sin(a) * Math.sin(e) * R0 * k), d = V(rnd() - 0.5, rnd() - 0.1, rnd() - 0.5).normalize().multiplyScalar(0.07 + rnd() * 0.05), n = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(d).normalize().multiplyScalar(0.026); lf.push(p.x - n.x, p.y - n.y, p.z - n.z, p.x + n.x, p.y + n.y, p.z + n.z, p.x + d.x, p.y + d.y, p.z + d.z); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lf, 3)); lg.computeVertexNormals(); put('bush', lg);
  groups.trunk = trunks; groups.leaf = leaves;
  const mats = { wall: solidMat(0xd9d2c8, { roughness: 0.9, metalness: 0 }), band: solidMat(0x7a2a20, { roughness: 0.8, metalness: 0 }), gate: solidMat(0x5b5f64, { roughness: 0.6 }), gateline: solidMat(0x34373b), pane: solidMat(0x11161c, { roughness: 0.08, metalness: 0.9 }), metal: solidMat(0x6d6a66), quay: solidMat(0x6a625b, { roughness: 1, metalness: 0 }), kerb: solidMat(0xb0a89d, { roughness: 1, metalness: 0 }), trunk: solidMat(0x6b5240, { roughness: 1, metalness: 0 }), leaf: solidMat(0x5d6b3a, { side: THREE.DoubleSide, roughness: 0.75, metalness: 0 }), bush: solidMat(0x68733f, { side: THREE.DoubleSide, roughness: 0.9, metalness: 0 }), paint: new THREE.MeshStandardMaterial({ color: 0xcfc6ba, transparent: true, opacity: 0.55, roughness: 1 }) };
  for (const k in groups) { const m = new THREE.Mesh(mergeGeometries(groups[k].map((g) => { g.deleteAttribute('uv'); return g; })), mats[k]); m.castShadow = k !== 'paint'; m.receiveShadow = true; s.add(m); }
  for (let i = 0; i < 1500; i++) { const x = (rnd() - 0.5) * 110, z = (rnd() - 0.5) * 80, y = 0.05 + rnd() * rnd() * 5; wp.push(x, y, z, x + 0.01, y, z); }
  s.add(wires(wp, 2.4));
  const dust = []; for (let i = 0; i < 2600; i++) dust.push((rnd() - 0.5) * 120, rnd() * rnd() * 7, (rnd() - 0.5) * 80);
  const dp = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(dust, 3)), pointMat); dp.frustumCulled = false; s.add(dp);

  const F = busFactory(solidMat, (pos) => wires(pos, 2.6), blobShadow()), beams = [];
  const bus = (x, z, ry, main) => { const b = F.make(main); b.position.set(x, 0, z); b.rotation.y = ry; const beam = new THREE.Mesh(new THREE.PlaneGeometry(13, 8).rotateX(-Math.PI / 2).translate(13.1, 0.05, 0), new THREE.MeshBasicMaterial({ map: glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); b.add(beam); beams.push(beam); s.add(b); return b; };
  const team = makeTeam(solidMat); s.add(team.g);
  const truck = bus(0, 0, 0, true), parked = [bus(7.5, -15, Math.PI + 0.72), bus(19.5, -14, Math.PI + 0.72), bus(31.5, -13, Math.PI + 0.72)];

  const hemi = new THREE.HemisphereLight(0xd3d9e4, 0x2a1c14, 0.2), sun = new THREE.DirectionalLight(0xffe0bd, 3), rim = new THREE.PointLight(0xffd9a0, 0, 26, 1.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 38, bottom: -38, near: 1, far: 200 }); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.1;
  s.add(hemi, sun, sun.target, rim);
  return { s, sky, gm, team, truck, parked, beams, sign, hemi, sun, rim, ready: F.ready };
}

function buildTunnel() {
  const s = new THREE.Scene(), g = new THREE.Group(), u = { uA: { value: 0 }, uTime: shared.uTime, uDpr: shared.uDpr }, pos = [];
  s.add(g);
  const arc = (z, k = 0) => { const p = [[-2.5 - k, -2.6], [-2.5 - k, 1.5], [-2.2 - k, 2.5], [-1.5, 3 + k], [1.5, 3 + k], [2.2 + k, 2.5], [2.5 + k, 1.5], [2.5 + k, -2.6]]; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; pos.push(a[0], a[1], z, b[0], b[1], z); }); };
  const seat = (x, z) => { const w = 0.42, prof = [[0, -2.6], [0, -1.35], [0.95, -1.35], [0.95, -1.0], [0.2, -1.0], [-0.28, 0.85], [-0.62, 0.85], [-0.3, -1.35]]; for (const s of [-w, w]) prof.forEach((a, i) => { const b = prof[(i + 1) % prof.length]; pos.push(x + s, a[1], z - a[0], x + s, b[1], z - b[0]); }); for (const q of [2, 3, 4, 5, 6]) pos.push(x - w, prof[q][1], z - prof[q][0], x + w, prof[q][1], z - prof[q][0]); pos.push(x - w, 0.35, z + 0.15, x + w, 0.35, z + 0.15); };
  for (let i = 0; i < 46; i++) { const z = -i * 3; for (const o of [0, 0.012, 0.024]) arc(z, o); for (const x of [-1.95, -1.02, 1.02, 1.95]) seat(x, z - 1.5); }
  // racks, bandeaux lumineux, allée et bas de vitres
  for (const s of [-1, 1]) for (const [x, y] of [[1.35, 1.75], [2.3, 1.75], [1.35, 2.1], [2.5, -0.6], [0.5, -2.6], [2.5, -2.6]]) for (const o of [0, 0.014]) for (let z = 4; z > -138; z -= 2) pos.push(s * (x + o), y, z, s * (x + o), y, z - 2);
  const lg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.add(new THREE.LineSegments(lg, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float vD;varying vec3 p;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying float vD;varying vec3 p;uniform float uA,uTime;void main(){float f=smoothstep(.5,5.,vD)*exp(-vD*.045);
      float s=pow(.5+.5*sin(p.x*1.3+p.y*1.1+p.z*.4+uTime),3.);gl_FragColor=vec4(mix(vec3(.3,.42,.7),vec3(.95,.86,.76),s),f*uA*(.55+.9*s));}` })));
  const bp = []; for (let i = 0; i < 900; i++) bp.push((rnd() - 0.5) * 11, (rnd() - 0.5) * 8, -rnd() * 130);
  g.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float vB;uniform float uDpr;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float d=-m.z;vB=clamp(abs(d-9.)/9.,0.,1.);if(d>9.)vB*=.25;gl_PointSize=uDpr*min(60.,(2.+vB*26.)*9./max(d,1.)*.5+1.);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying float vB;uniform float uA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.66,.82,.95,smoothstep(.5,mix(.1,.42,vB),d)*mix(.8,.09,vB)*uA);}' })));
  g.traverse((o) => { o.frustumCulled = false; });

  return { s, g, u };
}

function buildGrid() {
  const s = new THREE.Scene(), u = { uA: { value: 0 }, uTime: shared.uTime, uRes: { value: new THREE.Vector2() } };
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform float uA,uTime;uniform vec2 uRes;void main(){vec2 p=(gl_FragCoord.xy/uRes.y*900.-vec2(uRes.x/uRes.y*450.,0.));vec2 c=mod(p,93.)-46.5;vec2 a=abs(c);
      float hx=(1.-smoothstep(.4,1.5,a.y))*smoothstep(18.,16.,abs(a.x-0.)*.0+max(0.,18.-abs(46.5-a.x)));
      float hy=(1.-smoothstep(.4,1.5,a.x))*smoothstep(18.,16.,max(0.,18.-abs(46.5-a.y)));
      hx=(1.-smoothstep(.4,1.5,a.y))*smoothstep(14.,17.,a.x);hy=(1.-smoothstep(.4,1.5,a.x))*smoothstep(14.,17.,a.y);
      float dotc=1.-smoothstep(1.,2.,length(c));
      float w=.5+.5*sin(p.x*.0042+uTime*.5+sin(p.y*.004-uTime*.3)*1.6);w=smoothstep(.35,.95,w);
      float v=(hx+hy)*w*.26+dotc*.28;gl_FragColor=vec4(vec3(v)*uA,uA);}` })));
  return { s, u };
}

/** Défilement -> chronologie de base (p) + embarquement (b, 0..1) inséré à p = HALT. */
const HALT = 0.255, LEN = 0.4;
export const stage = (q) => { const a = HALT * (1 - LEN); return q < a ? { p: q / (1 - LEN), b: 0 } : q < a + LEN ? { p: HALT, b: (q - a) / LEN } : { p: (q - LEN) / (1 - LEN), b: 1 }; };

export function createHero(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.3; R.autoClear = false; R.setClearColor(0);
  const cam = new THREE.PerspectiveCamera(22, 1.6, 0.5, 1000), cam2 = new THREE.PerspectiveCamera(62, 1.6, 0.05, 200), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const Y = buildYard(R), T = buildTunnel(), G = buildGrid();
  const black = new THREE.Color(0), brown = new THREE.Color(0xaaa19a);
  let far = 1;
  const resize = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, d = Math.min(devicePixelRatio, 1.75);
    R.setPixelRatio(d); R.setSize(w, h, false); shared.uDpr.value = d * 1.3; G.u.uRes.value.set(w * d, h * d);
    cam.aspect = cam2.aspect = w / h; cam.updateProjectionMatrix(); cam2.updateProjectionMatrix(); far = Math.max(1, 1.6 / cam.aspect);
  };
  resize();
  let S = -9, gate = 0, tl = 0, on = false;
  /** Les joueurs arrivent de dos et montent d'une traite : le scroll les fait avancer, et ils continuent seuls quand il s'arrête. */
  function board(p, b, tx, t) {
    const dt = clamp(t - tl, 0.001, 0.1); tl = t; const g = Y.team.g, vis = p > 0.12 && p < 0.62; g.visible = vis; g.position.x = p < HALT ? -4 : tx;
    const open = p > HALT - 0.004 && b < 0.9 ? 1 : 0; gate += clamp(open - gate, -dt * 1.1, dt * 1.1); if (p < 0.2 || p > 0.36) gate = 0; Y.truck.userData.door(smooth(gate));
    if (!vis) { S = -9; on = false; if (p > 0.5) S = BOARD; } else {
      const goal = b > 0 ? kf(b, [[0, 0], [0.02, 0]]) + clamp((b - 0.02) / 0.8) * BOARD : kf(p, [[0.12, -9], [HALT, 0]]), stop = gate > 0.85 ? BOARD : START - 1.5;
      if (!on) { S = goal; on = true; } else if (p < HALT - 0.03) S += clamp(goal - S, -14 * dt, 14 * dt); else { const v = Math.max(1.3, (goal - S) * 3); S = Math.min(Math.max(S, Math.min(stop, S + Math.min(v, 9) * dt)), BOARD); }
      if (b > 0.88) S = BOARD; }
    if (vis) Y.team.update(S, t); Y.truck.userData.led(p > 0.12 ? 1 : 0);
  }
  function render(q, t) {
    const { p, b } = stage(q);
    shared.uTime.value = t; R.clear();
    if (p < 0.7) {
      const tx = kf(p, [[0, -120], [0.24, -4], [0.27, -4], [0.44, 0], [0.7, 3]]);
      Y.truck.position.x = tx; for (const [w, sd] of Y.truck.userData.wheels) w.rotation.z = (-tx / WHEEL_R) * sd;
      const c = kf(p, [[0, [0.2, 0.62, 33]], [0.09, [0.2, 0.8, 33]], [0.24, [3.5, 3.1, 33]], [0.44, [14, 15, 27]], [0.58, [10, 16, 28]], [0.7, [3, 6, 12]]]);
      const l = kf(p, [[0, [0.2, 1.75, 0]], [0.09, [0.2, 1.9, 0]], [0.24, [0, 2.7, 0]], [0.44, [2.6, 0.6, -4]], [0.58, [3, 0.6, -4]], [0.7, [3, 2, 0]]]);
      const e = kf(b, [[0, 0], [0.16, 1], [0.86, 1], [1, 0]]), zb = 1 + (far - 1) * 0.42;
      board(p, b, tx, t);
      const k = kf(p, [[0.24, 1], [0.44, 0]]), z = 1 + (far - 1) * 0.6;
      cam.fov = kf(p, [[0, 17], [0.24, 24], [0.44, 36], [0.7, 40]]); cam.updateProjectionMatrix();
      const L = V(l[0] + tx * k, l[1], l[2]), C = V(c[0] + tx * k, c[1], c[2] * z), Lb = V(tx + 6.1, 1.45, 1.2), drift = (b - 0.5) * 1.2, Cb = V(4.2 + drift, 0.55, 9.3 - drift).multiplyScalar(zb).add(Lb);
      cam.fov += (36 - cam.fov) * e; cam.updateProjectionMatrix(); cam.position.copy(C.lerp(Cb, e)); cam.lookAt(L.lerp(Lb, e));
      shared.uWave.value = kf(p, [[0.3, -10], [0.43, 8], [0.56, 105]]);
      shared.uLine.value = kf(p, [[0, 0], [0.28, 0], [0.36, 1], [0.6, 1], [0.69, 0]]);
      Y.sky.position.copy(cam.position); Y.sky.material.uniforms.uDusk.value = kf(p, [[0.06, 0], [0.22, 1]]); Y.sky.material.uniforms.uDim.value = kf(p, [[0.3, 1], [0.5, 0]]);
      Y.gm.color.copy(black).lerp(brown, kf(p, [[0.03, 0], [0.2, 0.8], [0.4, 1], [0.56, 0.04], [0.63, 0]]));
      const sp = kf(p, [[0, [10, 9, -60]], [0.2, [-45, 24, 20]], [0.44, [-48, 22, 12]]]);
      Y.sun.position.set(sp[0] + tx * k, sp[1], sp[2]); Y.sun.target.position.set(tx * k, 0, -4);
      Y.sun.intensity = kf(p, [[0, 1.2], [0.2, 2.6], [0.44, 3], [0.58, 0.1]]); Y.hemi.intensity = kf(p, [[0, 0.32], [0.2, 0.9], [0.44, 0.5], [0.6, 0.05]]);
      Y.rim.position.set(tx + 9.5, 2.6, 5); Y.rim.intensity = kf(p, [[0, 26], [0.2, 8], [0.44, 8], [0.6, 0]]);
      Y.s.environmentIntensity = kf(p, [[0, 0.42], [0.2, 0.75], [0.44, 0.6], [0.58, 0.1]]); Y.sign.material.opacity = kf(p, [[0.4, 1], [0.5, 0]]);
            const bo = kf(p, [[0, 0.6], [0.44, 0.35], [0.56, 0]]); Y.beams.forEach((b, i) => (b.material.opacity = i ? bo * 0.4 : bo)); [Y.truck, ...Y.parked].forEach((b) => (b.userData.blob.material.opacity = kf(p, [[0.4, 0.75], [0.5, 0]])));
      R.render(Y.s, cam);
    }
    if (p > 0.58) {
      T.u.uA.value = kf(p, [[0.58, 0], [0.67, 1], [0.84, 1], [0.93, 0]]);
      cam2.position.set(Math.sin(t * 0.3) * 0.15, 0.2, kf(p, [[0.56, 8], [0.93, -80]])); cam2.rotation.z = Math.sin(t * 0.2) * 0.02;
      R.clearDepth(); R.render(T.s, cam2);
    }
    if (p > 0.86) { G.u.uA.value = kf(p, [[0.86, 0], [0.95, 1]]); R.render(G.s, flat); }
  }
  const players = (D) => { Y.team.load(D); Y.truck.add(Y.team.driver(D)); const h = seatedTeam(Y.team, D, T.u); T.g.add(h); Y.truck.visible && R.compile(Y.s, cam); R.compile(T.s, cam2); };
  return { render, resize, ready: Y.ready, players };
}
