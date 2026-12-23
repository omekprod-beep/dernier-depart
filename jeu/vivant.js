/* Dernier Départ, V25 : corbeaux posés dans les rues, lampes torches des patrouilles */
import * as THREE from 'three';
import * as W from './monde.js';
import * as K from './combat.js';
import * as S from './son.js';
import {G, MAPG, V3} from './kit.js';
const {H, U, scene} = W, R = (a, b) => a + Math.random() * (b - a), PI = Math.PI;

/* ---------- corbeaux ---------- */
const NV = 7, PAR = 7, N = NV * PAR; let corps = null, vie = null, volees = [], ou = [];
function corbeau() {
  const P = [], I = [], A = [], C = []; const pt = (x, y, z, a = 0, c = 1) => { P.push(x, y, z); A.push(a); C.push(c); return P.length / 3 - 1; };
  /* corps, tête et bec d'un seul fuseau, puis la queue et les deux ailes en trois plumes */
  const S0 = [[-.13, .012, .03, .004], [-.09, .03, .034, .004], [-.02, .047, .045, 0], [.05, .045, .044, .006], [.1, .03, .031, .022], [.135, .032, .031, .034], [.165, .02, .021, .033], [.18, .008, .009, .029], [.215, .002, .002, .022]], n = 8;
  S0.forEach(([z, rx, ry, y]) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; pt(Math.cos(a) * rx, y + Math.sin(a) * ry, z, 0, z > .17 ? 1.7 : 1); } }); for (let k = 0; k < S0.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
  { const a = pt(-.02, .008, -.1), b = pt(.02, .008, -.1), c = pt(-.05, .0, -.235), d = pt(.05, .0, -.235), e = pt(0, .002, -.255); I.push(a, b, c, b, d, c, c, d, e); }
  for (const s of [-1, 1]) { const a = pt(s * .03, .03, .07, 0), b = pt(s * .03, .03, -.07, 0), c = pt(s * .16, .03, .085, .5), d = pt(s * .17, .03, -.1, .5), e = pt(s * .33, .03, .03, 1), f = pt(s * .3, .03, -.09, 1), g = pt(s * .38, .03, -.04, 1.15); I.push(a, b, c, b, d, c, c, d, e, d, f, e, e, f, g); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 1)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I); g.computeVertexNormals(); g.scale(1.25, 1.25, 1.25); return g;
}
/* où ils se posent : la rue, les places, les carcasses des quartiers */
function perchoirs() { const L = [], bon = (x, z, r) => { for (let e = 0; e < 60; e++) { const a = R(0, 6.28), q = R(0, r), u = x + Math.cos(a) * q, v = z + Math.sin(a) * q; if (H(u, v) > .8 && W.libre(u, v, 1.6) && Math.hypot(u - W.START.x, v - W.START.z) > 14) { L.push([u, v]); return; } } }; for (const l of W.LIEUX) { bon(l.x, l.z, 24); bon(l.x, l.z, 30); } for (const z of [6, -8, -22, -36, -50]) bon(0, z, 7); for (const s of W.SPOTS) bon(s.x, s.z, 18); return L; }
const place = v => { const pr = new Set(volees.map(q => q.i)); let b = 0, m = -1; const p = W.player.position; for (let e = 0; e < 14; e++) { const i = Math.random() * ou.length | 0, d = Math.hypot(ou[i][0] - p.x, ou[i][1] - p.z); if (!pr.has(i) && d > 45 && (d < 130 || m < 0)) { b = i; m = 1; if (d < 130) break; } } v.i = b; v.x = ou[b][0]; v.z = ou[b][1]; };
export const pret = (async () => { await W.ready;
  const mt = new THREE.MeshStandardMaterial({color: 0x14151a, roughness: .5, side: THREE.DoubleSide, envMapIntensity: .8}); mt.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aA,aC,aV;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif(aA>0.){float o=clamp(aV*4.,0.,1.),a=sin(aV*40.)*.85*o+.12,x=abs(position.x)-.0375,s=sign(position.x);transformed.x=mix(s*(.045+x*.06),s*(.0375+x*cos(a)),o);transformed.y=mix(position.y-x*.14,position.y+x*sin(a*(1.+aA*.35)),o);transformed.z=mix(position.z*.9-x*.55,position.z-x*.15,o);}'); }; mt.customProgramCacheKey = () => 'corbeau';
  const g = corbeau(); vie = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); vie.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aV', vie); corps = new THREE.InstancedMesh(g, mt, N); corps.instanceMatrix.setUsage(THREE.DynamicDrawUsage); corps.frustumCulled = false; corps.castShadow = false; corps.receiveShadow = true; scene.add(corps);
  ou = perchoirs(); for (let k = 0; k < NV; k++) volees.push({i: k, L: Array.from({length: PAR}, () => ({x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ry: 0, f: 0, ph: R(0, 6), k: R(.86, 1.12)}))}); reset(); torches(); })();
function pose(v) { v.vol = false; v.t = R(0, 4); for (const o of v.L) { const a = R(0, 6.28), r = R(.4, 2.6); o.x = v.x + Math.cos(a) * r; o.z = v.z + Math.sin(a) * r; o.y = H(o.x, o.z); o.ry = R(0, 6.28); o.f = 0; } }
export function reset() { volees.forEach((v, k) => { if (k < 3) { v.i = (W.LIEUX.length * 2 + k * 2) % ou.length; v.x = ou[v.i][0]; v.z = ou[v.i][1]; } else place(v); pose(v); }); }
/* un coup de feu, un pas trop près : ils s'envolent, et tout le quartier le voit */
function envole(v, x, z) { if (v.vol) return; v.vol = true; v.t = 0; const a = Math.atan2(v.x - x, v.z - z); v.a = a; for (const o of v.L) { o.at = R(0, .45); const b = a + R(-.7, .7), s = R(5, 8); o.vx = Math.sin(b) * s; o.vz = Math.cos(b) * s; o.vy = R(3.5, 6); o.r = R(12, 24); o.h = R(13, 24); o.w = R(.35, .55) * (Math.random() < .8 ? 1 : -1); } const c = W.camera.position; S.envol(Math.hypot(v.x - c.x, v.z - c.z), Math.max(-1, Math.min(1, ((v.x - c.x) * Math.cos(vueY) - (v.z - c.z) * Math.sin(vueY)) / 30))); }
K.oreilles.push((x, z, r) => { if (r > 12) for (const v of volees) if (Math.hypot(v.x - x, v.z - z) < r * .9) envole(v, x, z); });
let vueY = 0; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p3 = V3(0, 0, 0), s3 = V3(1, 1, 1);
export function update(dt, T, p, yaw, actif, L) {
  if (!corps || !volees.length) return; vueY = yaw || 0;
  volees.forEach((v, k) => {
    if (!v.vol) { if (actif && Math.hypot(v.x - p.x, v.z - p.z) < 9 && Math.abs(p.y - H(v.x, v.z)) < 4) envole(v, p.x, p.z); else if (actif) for (const f of K.foes) if (f.live && !f.dying && Math.hypot(v.x - f.x, v.z - f.z) < 5) { envole(v, f.x, f.z); break; } }
    v.t += dt; let bas = 0;
    v.L.forEach((o, i) => {
      if (v.vol) { if (v.t > o.at) { /* ils montent, tournent au-dessus des toits, puis redescendent ailleurs */ const fin = v.t > 21; if (fin && !v.ch) { v.ch = true; place(v); } let tx, ty, tz; const a = o.ph + v.t * o.w; if (!fin) { tx = v.x + Math.sin(v.a) * 20 + Math.sin(a) * o.r; tz = v.z + Math.cos(v.a) * 20 + Math.cos(a) * o.r; ty = H(v.x, v.z) + o.h; } else { tx = v.x + Math.sin(i * 2.4) * (.5 + i * .3); tz = v.z + Math.cos(i * 2.4) * (.5 + i * .3); const d = Math.hypot(tx - o.x, tz - o.z); ty = H(tx, tz) + Math.min(20, d * .55); if (d < .7 && o.y < H(o.x, o.z) + .5) { o.pose = true; } }
          const dx = tx - o.x, dy = ty - o.y, dz = tz - o.z, d = Math.hypot(dx, dy, dz) || 1, s = fin ? Math.min(11, 1.5 + d * .8) : 8.5, g = Math.min(1, dt * (fin ? 2.4 : 1.3)); o.vx += (dx / d * s - o.vx) * g; o.vy += (dy / d * s - o.vy) * g; o.vz += (dz / d * s - o.vz) * g; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const sol = H(o.x, o.z); if (o.y < sol) o.y = sol; o.ry = Math.atan2(o.vx, o.vz); o.f = (o.f || 1) + dt * (o.vy > -.8 ? .42 : .16); if (o.f > 40) o.f = 1 + o.f % (PI / 20); if (o.pose) { o.f = 0; o.y = sol; bas++; } } }
      else { bas++; /* au sol : un pas, un coup de bec */ if (Math.random() < dt * .22) o.ry += R(-1.2, 1.2); }
      const pic = v.vol && !o.pose ? 0 : Math.max(0, Math.sin(T * 1.7 + o.ph * 3) - .62) * 1.9; e.set(v.vol && !o.pose ? -Math.atan2(o.vy, 9) * .7 : pic - .38, o.ry, 0); q.setFromEuler(e); m.compose(p3.set(o.x, o.y + .1 * o.k, o.z), q, s3.setScalar(o.k)); corps.setMatrixAt(k * PAR + i, m); vie.array[k * PAR + i] = v.vol && !o.pose && v.t > o.at ? Math.max(.25, o.f) : 0;
    });
    if (v.vol && bas === PAR && v.t > 21) { v.vol = v.ch = false; v.L.forEach(o => o.pose = false); }
  }); corps.instanceMatrix.needsUpdate = vie.needsUpdate = true; eclaire(L);
}

/* ---------- lampes torches : un faisceau dans l'air, une tache sur le sol ---------- */
const NT = 10; let cone, tache, uT;
function torches() { uT = {n: {value: 0}, t: G.time, uMap: G.map};
  const g = new THREE.ConeGeometry(1, 1, 20, 1, true); g.translate(0, -.5, 0); g.rotateX(-PI / 2); /* pointe à l'origine, ouverte vers +z */
  const mc = new THREE.ShaderMaterial({uniforms: uT, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vZ,vF;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vZ=position.z;vec3 nn=normalize(mat3(instanceMatrix)*(normal/vec3(4.41,4.41,121.))),v=normalize(cameraPosition-w.xyz);vF=abs(dot(nn,v));gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying float vZ,vF;uniform float n;void main(){float a=pow(1.-vZ,1.8)*vF*vF*smoothstep(0.,.9,vF)*.34*n;gl_FragColor=vec4(vec3(1.,.93,.78)*a*2.2,a);}'});
  cone = new THREE.InstancedMesh(g, mc, NT); const d = new THREE.CircleGeometry(1, 28, 0, 2 * PI); const r = new THREE.PlaneGeometry(2, 2, 9, 9); r.rotateX(-PI / 2); d.dispose();
  const mt = new THREE.ShaderMaterial({uniforms: uT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: `${MAPG}varying vec2 vP;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vP=position.xz;w.y=mp(w.xz).r+.07;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: 'varying vec2 vP;uniform float n;void main(){float d=length(vP),a=smoothstep(1.,.15,d)*(.55+.45*smoothstep(.5,.1,d))*.8*n;gl_FragColor=vec4(vec3(1.,.9,.72)*a,a);}'});
  tache = new THREE.InstancedMesh(r, mt, NT); for (const o of [cone, tache]) { o.frustumCulled = false; o.renderOrder = 4; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.makeScale(0, 0, 0); for (let i = 0; i < NT; i++) o.setMatrixAt(i, m); scene.add(o); } }
const zero = new THREE.Matrix4().makeScale(0, 0, 0);
function eclaire() { const n = Math.max(0, Math.min(1, (U.uNuit.value - .15) * 2)); uT.n.value = n; let i = 0; if (n > 0) for (const f of K.foes) { if (i >= NT) break; if (!f.live || f.dying || !f.g.visible || f.torche === false) continue; f.torche ??= Math.random() < .7; if (!f.torche) continue;
    const L = 11, a = f.ry, b = f.alerte > 0 ? .1 : .2, y = f.y + 1.32, x = f.x + Math.sin(a) * .35 - Math.cos(a) * .2, z = f.z + Math.cos(a) * .35 + Math.sin(a) * .2; e.set(b, a, 0); q.setFromEuler(e); cone.setMatrixAt(i, m.compose(p3.set(x, y, z), q, s3.set(2.1, 2.1, L))); const d = Math.min(9, 1.32 / Math.tan(b)); q.setFromEuler(e.set(0, a, 0)); tache.setMatrixAt(i, m.compose(p3.set(x + Math.sin(a) * d, y, z + Math.cos(a) * d), q, s3.set(2.1, 1, 4.6))); i++; }
  for (; i < NT; i++) { cone.setMatrixAt(i, zero); tache.setMatrixAt(i, zero); } cone.instanceMatrix.needsUpdate = tache.instanceMatrix.needsUpdate = true; }
export const debug = {volees, envole, get cone() { return cone; }};
