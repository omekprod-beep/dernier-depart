/* Dernier Départ V21 : explosions, fumées, barils et caisses qui cassent, grenades. Tout le monde passe par un seul dessin de particules. */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import * as K from './combat.js';
import {parts, toon, FB, uNt, rnd} from './kit.js';
import {objetF} from './perso.js';
const {scene, H, U, sm} = W, C = K.C, V3 = (x, y, z) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a);

/* ---------- particules : feu qui refroidit et fumée éclairée par le ciel ---------- */
const N = 620, L = [], g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, aP = A('aP', 4), aC = A('aC', 4), aT = A('aT', 4);
const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: {uNt, uCiel: {value: new THREE.Color()}, uSol: {value: new THREE.Color()}},
  vertexShader: 'attribute vec4 aP,aC,aT;varying vec2 v;varying vec4 c,t;void main(){v=uv;c=aC;t=aT;vec4 p=viewMatrix*vec4(aP.xyz,1.);float a=aT.x*6.28+aT.y*aT.z*.5,s=sin(a),k=cos(a);p.xy+=mat2(k,s,-s,k)*position.xy*aP.w;gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec2 v;varying vec4 c,t;uniform vec3 uCiel,uSol;${FB}
void main(){vec2 p=v-.5;float r=length(p)*2.;vec2 o=vec2(t.x*17.,t.x*9.);float n=fb(p*7.+o+t.z*.25)*.62+fb(p*17.+o*2.-t.z*.4)*.38;float d=smoothstep(1.,.25,r+(n-.5)*1.1);if(d<.01)discard;
if(t.w>.5){float h=clamp(1.25-t.y*1.5+(n-.5)*1.5-r*.35,0.,1.);vec3 f=mix(vec3(.9,.10,.012),vec3(2.6,.85,.13),smoothstep(.15,.6,h));f=mix(f,vec3(5.,2.9,1.),smoothstep(.6,1.,h));vec3 s=(uCiel*.5+uSol*.12)*.09;float a=d*c.a;gl_FragColor=vec4(mix(s*a,f*a*1.1,smoothstep(.03,.3,h)),a*mix(.9,.35,h));}
else{vec3 n3=normalize(vec3(p*2.+(n-.5)*1.4,.55));float l=.45+.55*clamp(n3.y*.7+.3,0.,1.);vec3 s=c.rgb*(uCiel*l+uSol*.55*pow(clamp(n3.y*.6+n3.x*.3+.2,0.,1.),1.5))*(.65+.7*n);float a=d*d*c.a;gl_FragColor=vec4(s*a,a);}}`});
const nuage = new THREE.Mesh(g, mat); nuage.frustumCulled = false; nuage.renderOrder = 5; g.instanceCount = 0; scene.add(nuage);
/* une bouffée : place, vitesse, taille de départ et de fin, durée, couleur, feu ou fumée */
export function bouffee(x, y, z, o) { if (L.length >= N) L.shift(); L.push({x, y, z, vx: 0, vy: 0, vz: 0, s0: 1, s1: 3, d: 2, c: [.3, .3, .3], a: .6, feu: 0, fr: 1.2, m: 0, r: Math.random(), t: 0, ...o}); }

/* ---------- morceaux qui volent et rebondissent ---------- */
const MN = 90, morc = [], mM = toon({color: 0x5d5148, roughness: .8, metalness: .2, userData: {rust: .8, key: 'morceau'}}), mI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mM, MN), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(); mI.count = 0; mI.frustumCulled = false; mI.castShadow = true; scene.add(mI);
function morceau(x, y, z, f, s) { if (morc.length >= MN) morc.shift(); const a = R(0, 6.28), v = R(.3, 1) * f; morc.push({x, y, z, vx: Math.cos(a) * v, vy: R(.5, 1.2) * f, vz: Math.sin(a) * v, r: [R(0, 6), R(0, 6), R(0, 6)], w: [R(-9, 9), R(-9, 9), R(-9, 9)], s: [R(.4, 1.4) * s, R(.1, .5) * s, R(.3, 1) * s], t: R(5, 9)}); }

let G = null, eclair = 0, eT = 0, lampe = null; const eP = V3(0, 0, 0), retard = [];
/* ---------- explosion ---------- */
export function boum(x, y, z, r = 5, dmg = 5, par = 'moi') {
  const P = W.player.position, d = Math.hypot(x - P.x, z - P.z), k = r / 5; S.explosion(d); C.shake = Math.max(C.shake, 1.25 * (1 - d / 45) * k); eclair = 420 * k; eT = 0; eP.set(x, y + 1.4, z);
  for (let i = 0; i < 20; i++) { const a = R(0, 6.28), e = R(-.2, 1), v = R(2, 9) * k; bouffee(x + Math.cos(a) * .4, y + .5 + e * .5, z + Math.sin(a) * .4, {vx: Math.cos(a) * v, vy: 1 + e * v, vz: Math.sin(a) * v, s0: R(.6, 1.2) * k, s1: R(2.4, 4.4) * k, d: R(.45, .95), feu: 1, a: .95, fr: 5}); }
  for (let i = 0; i < 16; i++) { const a = R(0, 6.28), v = R(.5, 3.5) * k; bouffee(x + Math.cos(a) * k, y + R(.3, 1.6), z + Math.sin(a) * k, {vx: Math.cos(a) * v, vy: R(1.4, 4.2), vz: Math.sin(a) * v, s0: R(1, 1.8) * k, s1: R(4, 7.5) * k, d: R(3, 5.6), c: [.16, .14, .13], a: .85, fr: 1.4, m: .1}); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; bouffee(x + Math.cos(a), y + .25, z + Math.sin(a), {vx: Math.cos(a) * 11 * k, vz: Math.sin(a) * 11 * k, s0: .8, s1: 4 * k, d: R(.8, 1.4), c: [.62, .5, .38], a: .4, fr: 4}); }
  for (let i = 0; i < 12; i++) morceau(x, y + .6, z, 8 * k, .3); W.burst(V3(x, y + .8, z), 60); K.ring(x, z, r * 1.15, [1.5, .7, .22]);
  const force = q => Math.max(0, 1 - Math.max(0, q - r * .25) / (r * .85));
  for (const f of K.foes) if (f.live && !f.dying) { const q = Math.hypot(f.x - x, f.z - z) - K.KIND[f.kind].k * .4, w = force(q); if (w > .05) par === 'moi' ? K.hit(f, dmg * w, 12 * w, .9, {balle: 1}) : K.blesse(f, dmg * w, par); }
  const w = force(d) * (Math.abs(P.y - y) < 4 ? 1 : 0); if (w > .05) K.souffle(.62 * w * (par === 'moi' ? .55 : 1), x, z);
  for (const c of casses) if (c.on && Math.hypot(c.x - x, c.z - z) < r * .85) { if (c.k === 'baril') retard.push({c, t: R(.12, .3), par}); else brise(c, par); }
  G?.bruit?.(x, z, 60);
}

/* ---------- barils rouges et caisses ---------- */
export const casses = []; const MO = {}; const zero = new THREE.Matrix4().makeScale(0, 0, 0);
export const pret = (async () => {
  await W.ready; const P = {baril: await parts('objets', 'barrel'), caisse: await parts('objets', 'crate')}, bb = new THREE.Box3();
  const L = {baril: [], caisse: []}, centres = [...W.LIEUX.map(l => [l.x, l.z, 30, 9, 9]), [W.SPOTS[0].x, W.SPOTS[0].z, 16, 3, 3], [W.SPOTS[1].x, W.SPOTS[1].z, 20, 5, 4], [W.GROVE.x, W.GROVE.z, 14, 3, 2], [0, 8, 26, 7, 7], [0, -40, 30, 7, 7], [W.LX, W.LZ + 14, 24, 5, 8]];
  for (const [x, z, r, nb, nc] of centres) for (const [k, n] of [['baril', nb], ['caisse', nc]]) for (let i = 0, e = 0; i < n && e < 260; e++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()) * r, u = x + Math.cos(a) * q, v = z + Math.sin(a) * q; if (H(u, v) < .8 || Math.hypot(u - W.LX, v - W.LZ) < 14 || Math.hypot(u - W.START.x, v - W.START.z) < 5 || !W.libre(u, v, .85) || W.pres(u, v, 3).length < (e < 160 ? 1 : 0)) continue; const c = {k, x: u, z: v, r: k === 'baril' ? .42 : .55, h: 1, top: k === 'baril' ? 1.15 : 1.1, on: true, ry: rnd() * 6.28, casse: true, pv: k === 'baril' ? 1.4 : 1}; W.colliders.push(c); casses.push(c); L[k].push(c); i++; }
  for (const k in P) { bb.makeEmpty(); for (const p of P[k]) { p.g.computeBoundingBox(); bb.union(p.g.boundingBox); } const s = (k === 'baril' ? 1.12 : 1.05) / (bb.max.y - bb.min.y), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2; MO[k] = P[k].map(p => { p.g.translate(-cx, -bb.min.y, -cz); p.g.scale(s, s, s); const m = new THREE.InstancedMesh(p.g, toon({map: p.m.map, color: k === 'baril' ? new THREE.Color(1.5, .28, .16) : new THREE.Color(.34, .235, .13), roughness: .5, metalness: k === 'baril' ? .5 : .05, userData: {rust: k === 'baril' ? .45 : 0, dust: .3, key: 'casse' + k}}), L[k].length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }); bb.makeEmpty(); for (const p of P[k]) { p.g.computeBoundingBox(); bb.union(p.g.boundingBox); } L[k].forEach((c, i) => { c.i = i; if (k === 'caisse') { c.hx = bb.max.x; c.hz = bb.max.z; c.c = Math.cos(c.ry); c.s = Math.sin(c.ry); } else c.r = Math.max(bb.max.x, bb.max.z); c.top = bb.max.y + .02; pose(c); }); }
})();
const pose = c => { for (const m of MO[c.k] || []) { m.setMatrixAt(c.i, c.on ? m4.compose(V3(c.x, H(c.x, c.z) - .03, c.z), qt.setFromEuler(eu.set(0, c.ry, 0)), V3(1, 1, 1)) : zero); m.instanceMatrix.needsUpdate = true; } };
export function brise(c, par) { if (!c.on) return; c.on = false; c.mort = true; pose(c); const y = H(c.x, c.z); if (c.k === 'baril') boum(c.x, y, c.z, 5.2, 7, par); else { S.casse(); for (let i = 0; i < 9; i++) morceau(c.x, y + .6, c.z, 4, .34); for (let i = 0; i < 5; i++) bouffee(c.x + R(-.3, .3), y + R(.3, .9), c.z + R(-.3, .3), {vx: R(-1, 1), vy: R(.2, 1), vz: R(-1, 1), s0: .5, s1: 2, d: R(.6, 1.2), c: [.55, .43, .3], a: .4}); if (par === 'moi') G?.caisse?.(c.x, c.z); } }
/* une balle a touché le décor */
export function touche(c, dmg, par) { if (!c?.casse || !c.on) return; c.pv -= dmg; if (c.pv <= 0) brise(c, par); }

/* ---------- grenades ---------- */
const gren = []; let modele = null; objetF('prop-grenade').then(o => { modele = o; });
export function lance(o, d, par = 'moi') { if (!modele) return; const m = modele.clone(); m.scale.setScalar(1.5); scene.add(m); gren.push({m, x: o.x, y: o.y, z: o.z, vx: d.x * 17, vy: d.y * 17 + 4.2, vz: d.z * 17, t: 1.9, par}); S.lance(); }
export function reset(jeu) { G = jeu; L.length = morc.length = retard.length = 0; for (const n of gren) scene.remove(n.m); gren.length = 0; colonnes.length = 0; eclair = 0; for (const c of casses) if (!c.on) { c.on = true; c.mort = false; c.pv = c.k === 'baril' ? 1.4 : 1; pose(c); } }

/* ---------- colonnes de fumée qu'on voit de loin ---------- */
export const colonnes = []; /* {x, y, z, c, k, on} */
const cs = new THREE.Color();
export function update(dt, T, lum) {
  lampe = lum; const cam = W.camera.position; mat.uniforms.uCiel.value.copy(W.hemi.color).multiplyScalar(W.hemi.intensity * 1.5); mat.uniforms.uSol.value.copy(W.sun.color).multiplyScalar(W.sun.intensity * .5);
  for (const c of colonnes) { if (c.on === false) continue; const d = Math.hypot(c.x - cam.x, c.z - cam.z), k = c.k || 1; c.t = (c.t || 0) - dt * (d < 200 ? 1 : .4); if (c.t < 0) { c.t = .42 / k; bouffee(c.x + R(-.3, .3), c.y, c.z + R(-.3, .3), {vx: .6 + R(-.3, .3), vy: R(2.6, 3.6) * k, vz: R(-.3, .3), s0: 1 * k, s1: R(7, 10) * k, d: R(8, 11), c: c.c, a: .5, fr: .04, m: .06}); } }
  for (let i = retard.length - 1; i >= 0; i--) if ((retard[i].t -= dt) <= 0) { const [r] = retard.splice(i, 1); brise(r.c, r.par); }
  for (let i = gren.length - 1; i >= 0; i--) { const n = gren[i]; n.t -= dt; n.vy -= 17 * dt; const nx = n.x + n.vx * dt, nz = n.z + n.vz * dt, mur = W.pres(nx, nz, .2).find(c => !c.mou && W.gap(c, nx, nz) < .1 && n.y < H(c.x, c.z) + (c.top ?? (c.r > 1.6 ? 4 : 1.6))); if (mur) { n.vx *= -.4; n.vz *= -.4; } else { n.x = nx; n.z = nz; } n.y += n.vy * dt; const h = H(n.x, n.z) + .1; if (n.y < h) { n.y = h; if (n.vy < -2) S.rebond(); n.vy *= -.35; n.vx *= .62; n.vz *= .62; } n.m.position.set(n.x, n.y, n.z); n.m.rotation.x += dt * 9; n.m.rotation.z += dt * 5; if (n.t <= 0) { scene.remove(n.m); gren.splice(i, 1); boum(n.x, n.y, n.z, 5.6, 6.5, n.par); } }
  let k = 0; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t >= p.d) { L.splice(i, 1); continue; } const e = Math.exp(-p.fr * dt); p.vx *= e; p.vy *= e; p.vz *= e; p.vx += p.m * dt * 2.4; p.x += p.vx * dt; p.y += (p.vy + (p.feu ? .8 : .25)) * dt; p.z += p.vz * dt; p.q = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2; }
  L.sort((a, b) => b.q - a.q); for (const p of L) { const u = p.t / p.d, f = p.a * Math.min(1, p.t / (p.feu ? .04 : .25)) * (1 - u) ** (p.feu ? .5 : 1.1) * sm(.6, 2.5, Math.sqrt(p.q)); aP.setXYZW(k, p.x, p.y, p.z, p.s0 + (p.s1 - p.s0) * (1 - (1 - u) ** 2)); aC.setXYZW(k, p.c[0], p.c[1], p.c[2], f); aT.setXYZW(k++, p.r, u, p.t, p.feu); }
  g.instanceCount = k; nuage.visible = k > 0; aP.needsUpdate = aC.needsUpdate = aT.needsUpdate = true;
  let n = 0; for (let i = morc.length - 1; i >= 0; i--) { const p = morc[i]; p.t -= dt; if (p.t <= 0) { morc.splice(i, 1); continue; } p.vy -= 17 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const h = H(p.x, p.z) + p.s[1] * .5; if (p.y < h) { p.y = h; p.vy *= -.3; p.vx *= .55; p.vz *= .55; p.w = p.w.map(v => v * .5); if (Math.abs(p.vy) < .6) p.vy = 0; } for (let j = 0; j < 3; j++) p.r[j] += p.w[j] * dt; const s = Math.min(1, p.t); mI.setMatrixAt(n++, m4.compose(V3(p.x, p.y, p.z), qt.setFromEuler(eu.set(...p.r)), V3(p.s[0] * s, p.s[1] * s, p.s[2] * s))); } mI.count = n; mI.visible = n > 0; if (n) mI.instanceMatrix.needsUpdate = true;
  if (eclair > 1 && lum) { eT += dt; eclair *= Math.exp(-dt * 7); lum.position.copy(eP); lum.distance = 34; lum.intensity = eclair; }
}
