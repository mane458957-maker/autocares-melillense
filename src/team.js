// Cinq joueurs réalistes (corps MakeHuman, CC0) : squelette, marche procédurale, tenue d'Elche
import * as THREE from 'three';

const N = 5, GAP = 1.55, HIP = 0.58;
export const START = 5.2; // distance du premier joueur à la porte quand l'autocar s'arrête
// trajet en coordonnées de l'autocar : [distance restante, x, y, z] — de derrière la caméra jusqu'à l'allée centrale
const PATH = [[-14, -8.35, 1.32, 0], [-0.85, 4.8, 1.32, 0], [-0.3, 5.32, 1.32, 0.1], [0.12, 5.58, 1.32, 0.45], [0.55, 5.62, 0.98, 0.86], [0.88, 5.64, 0.68, 1.12], [1.4, 5.7, 0.15, 1.65], [4.75, 7.75, 0.15, 4.3], [5.9, 8.5, 0.15, 5.2], [6.3, 8.76, 0, 5.5], [24, 20.6, 0, 18.7]];
const ROWX = [4, 3, 2, 1, 0].map((r) => 4.3 - r * 0.86), SEAT = ROWX.map((x) => -0.85 - (4.8 - x)), OFF = [0, 0.34, -0.3, 0.3, -0.28], LAG = [0, 0.1, -0.05, 0.2, 0.1], SIT = 1.1;
export const BOARD = Math.max(...SEAT.map((s, i) => START + i * GAP + LAG[i] - s + SIT));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function at(i, u, o) {
  let j = 1; while (j < PATH.length - 1 && u > PATH[j][0]) j++; const a = PATH[j - 1], b = PATH[j], k = (u - a[0]) / (b[0] - a[0]), w = OFF[i] * ss(1.6, 4.2, u); return o.set(a[1] + (b[1] - a[1]) * k + w * 0.78, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k - w * 0.62);
}

const KIT = [{ n: 4 }, { n: 9 }, { n: 10 }, { n: 7 }, { n: 1, gk: true }];
const bytes = (b) => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
function geometry(buf, h) {
  const g = new THREE.BufferGeometry(), v = h.v; let o = h.o; const P = new Int16Array(buf, o, v * 3), pos = new Float32Array(v * 3); for (let i = 0; i < pos.length; i++) pos[i] = P[i] / 16000; o += v * 6;
  const uv = new Uint16Array(buf, o, v * 2); o += v * 4; const ix = new Uint16Array(buf, o, h.i); o += h.i * 2; if (o % 2) o++;
  const nr = new Int8Array(buf, o, v * 3); o += v * 3; const si = new Uint8Array(buf, o, v * 4); o += v * 4; const sw = new Uint8Array(buf, o, v * 4);
  const nf = new Float32Array(v * 3); for (let i = 0; i < nf.length; i++) nf[i] = nr[i] / 127;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nf, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const arm = new Float32Array(v); for (let i = 0; i < v; i++) for (let j = 0; j < 4; j++) if ([7, 8, 9, 10].includes(si[i * 4 + j])) arm[i] += sw[i * 4 + j] / 255; g.setAttribute('aArm', new THREE.BufferAttribute(arm, 1)); return g;
}
function numberTex(n, col) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = col; x.font = '700 236px "Inter Tight",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 128, 140, 236); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

/** Tissu : tout est peint dans l'espace de pose au repos (vLP), donc net et sans UV. */
function cloth(mat, H, k, crest, kind) {
  const c = (h) => ({ value: new THREE.Color(h) }), m = mat(0xffffff, { roughness: 0.82, metalness: 0, side: THREE.DoubleSide }), base = m.onBeforeCompile, a = H.sleeve['.L'], f = (x) => x.toFixed(4), ny = H.nk[1];
  const num = { value: numberTex(k.n, kind === 'shirt' ? '#ffffff' : k.gk ? '#141414' : '#0b6636') }, U = { uC: c(k.gk ? 0xf0701c : 0xf4f5f6), uG: c(k.gk ? 0xf0701c : 0x0a6a38), uB: c(0x101112), uCr: { value: crest }, uNum: num };
  const body = {
    shirt: `float s=smoothstep(.42,.5,vArm);vec3 k=uC;float y=vLP.y;float bt=${f(ny - 0.2)},bb=${f(ny - 0.4)};
      k=mix(k,uG,(1.-s)*step(bb,y)*step(y,bt));
      vec3 sa=vec3(${a[0].map(f)}),sd=vec3(${a[1].map((q, i) => f(q - a[0][i]))});vec3 q=vec3(abs(vLP.x),vLP.yz);float t=dot(q-sa,sd)/dot(sd,sd);k=mix(k,uB,s*step(.655,t));
      float col=length((vLP-vec3(0.,${f(ny + 0.02)},${f(H.nk[2] + 0.005)}))*vec3(1.,.55,1.));k=mix(k,uB,(1.-s)*step(col,.088)*step(${f(ny - 0.075)},y));
      k=mix(k,uG,(1.-s)*step(y,bb)*step(abs(vLP.z+.0),.011)*step(.1,abs(vLP.x)));
      vec2 cu=(vec2(vLP.x,y)-vec2(.088,${f(ny - 0.142)}))/vec2(.07,.086)+.5;if(vLP.z>.03&&cu.x>0.&&cu.x<1.&&cu.y>0.&&cu.y<1.){vec4 e=texture2D(uCr,cu);k=mix(k,e.rgb,e.a);}
      vec2 nu=(vec2(-vLP.x,y)-vec2(0.,${f(ny - 0.3)}))/vec2(.19)+.5;if(vLP.z<0.&&nu.x>0.&&nu.x<1.&&nu.y>0.&&nu.y<1.){vec4 e=texture2D(uNum,nu);k=mix(k,e.rgb,e.a);}`,
    shorts: `vec3 k=uC;float y=vLP.y;k=mix(k,uG,step(abs(vLP.z-.01),.012)*step(.12,abs(vLP.x)));
      vec2 cu=(vec2(vLP.x,y)-vec2(.135,${f(H.knee + 0.17)}))/vec2(.05,.0614)+.5;if(vLP.z>.02&&cu.x>0.&&cu.x<1.&&cu.y>0.&&cu.y<1.){vec4 e=texture2D(uCr,cu);k=mix(k,e.rgb,e.a);}
      vec2 nu=(vec2(vLP.x,y)-vec2(-.135,${f(H.knee + 0.17)}))/vec2(.085)+.5;if(vLP.z>.02&&nu.x>0.&&nu.x<1.&&nu.y>0.&&nu.y<1.){vec4 e=texture2D(uNum,nu);k=mix(k,e.rgb,e.a);}`,
    socks: `vec3 k=uC;float y=vLP.y;if(y>${f(H.sock)})discard;k=mix(k,uG,step(${f(H.sock - 0.05)},y)*step(y,${f(H.sock - 0.025)}));`,
  }[kind];
  m.onBeforeCompile = (s) => { base(s); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aArm;varying float vArm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvArm=aArm;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vArm;uniform vec3 uC,uG,uB;uniform sampler2D uCr,uNum;').replace('#include <color_fragment>', `#include <color_fragment>\n{${body}\ndiffuseColor.rgb=k;}`); };
  m.customProgramCacheKey = () => `${kind}${k.n}`; return m;
}

export function makeTeam(mat) {
  const g = new THREE.Group(); let men = [], last = 0, lt = 0; const amp = new Float32Array(N), A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3();
  const TL = new THREE.TextureLoader(), texs = {}, tex = (D, k) => (texs[k] ||= (() => { const t = TL.load(D.tex[k]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })());
  function build(D, H, i, make) {
    const r = new THREE.Group(), bones = H.bones.map((b) => { const o = new THREE.Bone(); o.name = b.n; return o; }), J = H.bones.map((b) => new THREE.Vector3(...b.j)); H.bones.forEach((b, j) => { if (b.p < 0) { bones[j].position.copy(J[j]); r.add(bones[j]); } else { bones[j].position.copy(J[j]).sub(J[b.p]); bones[b.p].add(bones[j]); } });
    r.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones), geos = (H.geos ||= (() => { const buf = bytes(H.bin), o = {}; for (const k in H.parts) o[k] = geometry(buf, H.parts[k]); H.bin = null; return o; })());
    for (const k in geos) { const m = make(k); if (!m) continue; const o = new THREE.SkinnedMesh(geos[k], m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.bind(sk, new THREE.Matrix4()); r.add(o); }
    const b = Object.fromEntries(H.bones.map((x, j) => [x.n, bones[j]])); return { r, b, H, i, thigh: J[H.bones.findIndex((x) => x.n === 'shin.L')].distanceTo(J[H.bones.findIndex((x) => x.n === 'thigh.L')]), shin: J[H.bones.findIndex((x) => x.n === 'foot.L')].distanceTo(J[H.bones.findIndex((x) => x.n === 'shin.L')]), ry: J[0].y };
  }
  function load(D) {
    const crest = tex(D, 'crest');
    men = D.men.map((H, i) => { const k = KIT[i], tint = i === 3 ? new THREE.Color(1.55, 1.42, 1.32) : i === 1 ? 0xffffff : 0xe2d3c8; const m = build(D, H, i, (p) => ({
      skin: () => mat(tint, { map: tex(D, H.tex.skin), roughness: 0.58, metalness: 0 }), eyes: () => mat(0xffffff, { map: tex(D, 'eye'), roughness: 0.12, metalness: 0 }),
      brow: () => mat(H.tex.hair ? 0x8a7466 : 0x33261f, { map: tex(D, H.tex.brow), transparent: true, depthWrite: false, roughness: 0.9, metalness: 0 }), hair: () => mat([0x9a7a5c, 0, 0xffffff, 0xffffff, 0xa08874][i], { map: tex(D, H.tex.hair), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.62, metalness: 0 }),
      shoes: () => mat(0xffffff, { map: tex(D, H.tex.shoes), roughness: 0.55, metalness: 0 }) }[p] || (() => cloth(mat, H, k, crest, p)))()); g.add(m.r); return m; });
  }
  /** Pose de marche ; ph : phase, a : amplitude 0..1, st : marche d'escalier 0..1. */
  function pose(m, ph, a, st, t) {
    const { b, i } = m, R = (n, x, y = 0, z = 0) => b[n].rotation.set(x, y, z), id = 1 - a, w = t * 0.9 + i * 2.1, leg = [];
    for (const s of ['.L', '.R']) {
      const sd = s === '.L' ? 1 : -1, q = ph + (sd > 0 ? 0 : Math.PI), sw = Math.pow(Math.max(0, Math.cos(q + 0.5)), 1.5);
      const th = -(0.4 * Math.sin(q) + 0.1) * a - sw * st * 0.75 * a - id * 0.02, kn = (0.1 + 0.95 * sw + 0.12 * Math.max(0, -Math.sin(q))) * a + sw * st * 0.75 * a + id * 0.05; const stance = 1 - ss(0.05, 0.5, sw);
      R('thigh' + s, th, 0, -sd * (0.075 + id * 0.02) + id * Math.sin(w * 0.6) * 0.012); R('shin' + s, kn); R('foot' + s, -(th + kn) * (0.25 + 0.75 * stance) + 0.22 * a * Math.max(0, -Math.sin(q)) * (1 - stance), 0, sd * 0.07); R('toe' + s, 0);
      leg.push(m.thigh * Math.cos(th) + m.shin * Math.cos(th + kn));
      const as = Math.sin(q); R('clav' + s, 0, 0, 0); R('uarm' + s, (0.36 * as + 0.02) * a + id * (0.03 + 0.02 * Math.sin(w)), 0, -sd * (0.05 + id * 0.025)); R('farm' + s, -(0.32 + 0.22 * Math.max(0, -as)) * a - id * 0.12, 0, 0); R('hand' + s, 0);
    }
    b.root.position.y = m.ry - (m.thigh + m.shin) + Math.max(...leg) + 0.002; R('root', 0.02 * a, -0.09 * Math.sin(ph) * a, 0.022 * Math.sin(ph) * a + id * 0.012 * Math.sin(w * 0.6)); R('spine', 0.04 * a, 0.07 * Math.sin(ph) * a); R('chest', id * 0.012 * Math.sin(t * 1.7 + i), 0.12 * Math.sin(ph) * a); R('neck', 0, -0.05 * Math.sin(ph) * a); R('head', -0.03 * a + id * 0.03 * Math.sin(w * 0.7), id * 0.32 * Math.sin(t * 0.45 + i * 2.3) * ss(0.2, 0.9, Math.abs(Math.sin(t * 0.21 + i))), 0);
  }
  function sit(m, k) { const { b } = m, R = (n, x, y = 0, z = 0) => { const r = b[n].rotation; r.set(r.x + (x - r.x) * k, r.y + (y - r.y) * k, r.z + (z - r.z) * k); }; for (const s of ['.L', '.R']) { const q = s === '.L' ? 1 : -1; R('thigh' + s, -1.45, 0, -q * 0.02); R('shin' + s, 1.4); R('foot' + s, 0); R('uarm' + s, -0.45, 0, q * 0.04); R('farm' + s, -0.8, 0, -q * 0.12); } R('spine', -0.1); b.root.position.y += (HIP - b.root.position.y) * k; }
  function update(S, t) {
    const dt = Math.max(0.004, Math.min(0.1, t - lt)), v = Math.abs(S - last) / dt; last = S; lt = t;
    men.forEach((m, i) => {
      const u = START + i * GAP + LAG[i] - S, w = Math.max(u, SEAT[i]), k = ss(0, 1, clamp((SEAT[i] - u) / SIT)); m.r.visible = u < 22; if (!m.r.visible) return;
      amp[i] += ((u > SEAT[i] ? Math.min(1, v / 0.7) : 0) - amp[i]) * 0.13; at(i, w, P); at(i, w - 0.4, A); at(i, w + 0.1, B); m.r.position.copy(P); m.r.position.z += 0.9 * k;
      const go = Math.atan2(A.x - B.x, A.z - B.z); m.r.rotation.y = go + (Math.PI / 2 - go) * k;
      pose(m, w * -4.35 + i * 2.2, amp[i], ss(1.7, 1.25, w) * ss(-0.05, 0.3, w), t); if (k > 0) sit(m, k);
    });
  }
  /** Le chauffeur, au volant. */
  function driver(D) { const M = { shirt: mat(0xe9ecef, { roughness: 0.85, metalness: 0, side: THREE.DoubleSide }), shorts: mat(0x1d222b, { roughness: 0.9, metalness: 0 }), socks: mat(0x1d222b, { roughness: 0.9, metalness: 0 }) }, H = D.men[2], m = build(D, H, 2, (k) => M[k] || (k === 'shoes' || k === 'brow' ? null : mat(0xe2d3c8, { map: tex(D, k === 'eyes' ? 'eye' : H.tex[k]), roughness: 0.6, metalness: 0, ...(k === 'hair' ? { alphaTest: 0.42, side: THREE.DoubleSide } : {}) })));
    pose(m, 0, 0, 0, 0); sit(m, 1); for (const s of ['.L', '.R']) { m.b['uarm' + s].rotation.x = -0.75; m.b['farm' + s].rotation.x = -0.65; } m.r.position.set(5.3, 1.32, -0.62); m.r.rotation.y = Math.PI / 2; return m.r; }
  return { g, update, load, build, pose, driver, men: () => men };
}

/** Les cinq joueurs assis, en hologramme, pour le couloir. */
export function seatedTeam(team, D, u) {
  const g = new THREE.Group(), sh = (c) => new THREE.ShaderMaterial({ uniforms: { ...u, uCol: { value: new THREE.Color(c) } }, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, blending: THREE.AdditiveBlending,
    vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 n,e,r;void main(){#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\nr=position;n=normalize(normalMatrix*objectNormal);vec4 m=modelViewMatrix*vec4(transformed,1.);e=-m.xyz;gl_Position=projectionMatrix*m;}`.replace('main(){#', 'main(){\n#'),
    fragmentShader: 'varying vec3 n,e,r;uniform float uA,uTime;uniform vec3 uCol;void main(){float d=length(e),f=1.-abs(dot(normalize(n),e/d));float l=.55+.45*sin(r.y*420.);float a=(pow(f,1.5)*1.9+.13)*mix(.6,1.,l)*smoothstep(.8,3.5,d)*exp(-d*.05);gl_FragColor=vec4(uCol,a*uA);}' });
  const M = { shirt: sh(0x35e08a), shorts: sh(0xcfe6ff), skin: sh(0xbfd6ff), socks: sh(0xdfeaff), hair: sh(0x7f9be0), shoes: sh(0x9fb8f0) };
  [[1.02, 6], [-1.02, 9], [1.95, 12], [-1.02, 15], [1.02, 18]].forEach(([x, row], i) => { const m = team.build(D, D.men[i], i, (k) => M[k]); team.pose(m, 0, 0, 0, i); const R = (n, a, y = 0, z = 0) => m.b[n].rotation.set(a, y, z);
    for (const s of ['.L', '.R']) { const sd = s === '.L' ? 1 : -1; R('thigh' + s, -1.5, 0, -sd * 0.02); R('shin' + s, 1.45); R('uarm' + s, -0.55, 0, sd * 0.08); R('farm' + s, -0.75, 0, -sd * 0.1); } R('head', 0.05, [0.5, -0.45, 0.1, 0.35, -0.2][i]); R('spine', -0.08); m.b.root.position.y = 0;
    m.r.scale.setScalar(1.95); m.r.rotation.y = Math.PI; m.r.position.set(x, -0.72, -row * 3 - 1.72); g.add(m.r); });
  // passe de profondeur : cache l'intérieur du corps, on ne voit que la silhouette
  const z = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), l = []; g.traverse((o) => { if (o.isSkinnedMesh) l.push(o); });
  l.forEach((o) => { o.castShadow = o.receiveShadow = false; o.renderOrder = 6; const d = new THREE.SkinnedMesh(o.geometry, z); d.bind(o.skeleton, o.bindMatrix); d.frustumCulled = false; d.renderOrder = 5; o.parent.add(d); }); return g;
}
