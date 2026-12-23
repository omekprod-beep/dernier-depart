/* Dernier Départ V29 : les outils du style. Matières, chargement des modèles, plantation. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
/* les images des modèles passent par des balises img, plus sûres dans la page hébergée */
try { window.createImageBitmap = undefined; } catch (e) {}
export const coarse = false; /* jeu pensé pour le PC */
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- hasard et bruit ---------- */
let seed = 1337;
export const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function vn(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf), a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, z) { let s = 0, a = .5, f = 1; for (let i = 0; i < 4; i++) { s += a * vn(x * f, z * f); f *= 2.03; a *= .5; } return s / .9375; }
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const NOISE = `
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
/* bruit riche rangé dans une image : bien moins cher à lire qu'à calculer */
const nTex = (() => { const N = 512, C = 16, d = new Uint8Array(N * N * 4), g = [1, 2, 4, 8, 16].map(k => { const n = C * k, a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = hash(i % n + k * 71, (i / n | 0) + k * 13); return [n, a]; });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let s = 0, w = .5; for (const [n, a] of g) { const x = i / N * n, y = j / N * n, xi = x | 0, yi = y | 0, u0 = x - xi, v0 = y - yi, u = u0 * u0 * (3 - 2 * u0), v = v0 * v0 * (3 - 2 * v0), x1 = (xi + 1) % n, y1 = (yi + 1) % n; s += w * ((a[yi * n + xi] * (1 - u) + a[yi * n + x1] * u) * (1 - v) + (a[y1 * n + xi] * (1 - u) + a[y1 * n + x1] * u) * v); w *= .5; } const k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = s * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
export const uNt = {value: nTex};
export const FB = 'uniform sampler2D uNt;float fb(vec2 p){return texture2D(uNt,p*.0625).r;}';

/* ---------- la matière du jeu : métal, béton et tissus réalistes, usés par le temps ---------- */
export const G = {time: {value: 0}, wind: {value: 1}, sun: {value: V3(-.62, .5, -.6).normalize()}, pl: {value: V3(0, 0, 0)}, wet: {value: 0}, map: {value: null}, sand: {value: new THREE.Color(.58, .33, .15)}, moss: {value: new THREE.Color(.064, .082, .028)}, lum: {value: (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })()}, lumK: {value: 0}};
/* huit vraies matières photographiées (Poly Haven, CC0), en deux piles d'images : couleur, puis relief et rugosité */
const AVG = [[.521, .4513, .3531, .47], [.1328, .0514, .0198, .855], [.1516, .1175, .0759, .834], [.0776, .0455, .0242, .874], [.0531, .0409, .024, .794], [.1927, .1638, .1321, .825], [.3659, .2983, .2536, .895], [.1391, .0981, .034, .92]];
const pile = (d, n, srgb) => { const t = new THREE.DataArrayTexture(d, n, n, 8); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
const MA = {value: pile(new Uint8Array(32).fill(128), 1, true)}, MB = {value: pile(new Uint8Array(32).fill(128), 1)}; export const det = {value: 1};
export const matieres = fetch('a/matieres.json').then(r => r.json()).then(async j => { for (const [k, U, c] of [['a', MA, true], ['b', MB, false]]) { const i = new Image(); i.src = 'data:image/jpeg;base64,' + j[k]; await i.decode(); const N = i.width / 2, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', {willReadFrequently: true}), d = new Uint8Array(N * N * 32); for (let l = 0; l < 8; l++) { g.drawImage(i, -(l % 2) * N, -(l >> 1) * N); d.set(g.getImageData(0, 0, N, N).data, l * N * N * 4); } U.value = pile(d, N, c); } });
/* mt(couche, échelle, normale) : couleur relative (moyenne 1) dans mC, relief en espace monde dans mN, rugosité relative dans mR */
export const MAT = `uniform sampler2DArray uMA,uMB;uniform float uDet;const vec4 AV[8]=vec4[8](${AVG.map(a => `vec4(${a.map(v => v.toFixed(4))})`)});vec3 mC=vec3(1.),mN=vec3(0.),dN=vec3(0.);float mR=1.;
void mt(int l,float s,vec3 n){if(uDet<.5){mC=vec3(1.);mN=vec3(0.);mR=1.;return;}vec3 a=abs(n),X=dFdx(vW)*s,Y=dFdy(vW)*s,P=vW*s;vec2 u,x,y;bool h=a.y>max(a.x,a.z),w=a.x>a.z;if(h){u=P.xz;x=X.xz;y=Y.xz;}else if(w){u=P.zy;x=X.zy;y=Y.zy;}else{u=P.xy;x=X.xy;y=Y.xy;}vec4 b=textureGrad(uMB,vec3(u,float(l)),x,y);mC=textureGrad(uMA,vec3(u,float(l)),x,y).rgb/AV[l].rgb;mR=b.z/AV[l].w;vec2 t=(b.xy*2.-1.)*vec2(1.,-1.);mN=h?vec3(t.x,0.,t.y):w?vec3(0.,-t.y,t.x):vec3(t.x,-t.y,0.);}`;
/* ce qui passe entre la caméra et le héros s'efface en pointillé */
export const SEE = '{vec3 a=cameraPosition,b=uPl,ab=b-a;float t=clamp(dot(vW-a,ab)/dot(ab,ab),0.,1.);float d=length(vW-a-ab*t);if(t<.93&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>smoothstep(.7,1.9,d)+.05)discard;}';
export const MAPS = 480, MAPG = `uniform sampler2D uMap;vec4 mp(vec2 p){return texture2D(uMap,p/${MAPS}.+.5);}`;
/* hauteur où un mur est brisé : grandes brèches et petits éclats */
export const RUIN = 'uniform float uCut,uSeed,uAmp;float ruine(vec2 p){/* les grandes brèches sont douces, puis chaque pan de maçonnerie casse à sa hauteur */vec2 c=floor(p/.62)*.62;float h=uCut+(textureLod(uNt,(p*.22+uSeed)*.0625,3.).r-.5)*27.*uAmp+(textureLod(uNt,(c*.9+uSeed)*.0625,2.).r-.5)*3.4*min(1.,uAmp*2.);return floor(h/.24)*.24+(fb(p*4.)-.5)*.42;}';
/* userData : see (s'efface devant la caméra), dust, rust, moss (usure), cut/amp/seed (mur brisé), key */
export function toon(o, fn) {
  const u = o.userData || {}, k = {dust: .1, rust: 0, moss: 0, amp: 1, seed: 0, grain: null, ...u}, gr = k.grain, cut = u.cut !== undefined, F = v => (+v).toFixed(2), use = k.dust + k.rust + k.moss > 0;
  const P = {roughness: .78, metalness: 0, envMapIntensity: .8, ...o}; for (const q in P) if (P[q] === undefined) delete P[q]; const {basic, ...Q} = P, m = new THREE.MeshStandardMaterial(Q), U = {uCut: {value: u.cut ?? 0}, uSeed: {value: k.seed}, uAmp: {value: k.amp}};
  m.onBeforeCompile = s => { Object.assign(s.uniforms, {uTime: G.time, uWind: G.wind, uNt, uPl: G.pl, uWet: G.wet, uMap: G.map, uLum: G.lum, uLumK: G.lumK, uSand: G.sand, uMoss: G.moss, uMA: MA, uMB: MB, uDet: det}, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vG;uniform float uTime,uWind;' + FB).replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 wpp=vec4(transformed,1.);vec3 wng=objectNormal;\n#ifdef USE_INSTANCING\nwpp=instanceMatrix*wpp;wng=mat3(instanceMatrix)*wng;\n#endif\nvW=(modelMatrix*wpp).xyz;vG=mat3(modelMatrix)*wng;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vG;uniform vec3 uPl,uSand,uMoss;uniform float uTime,uWind,uWet,uLumK;uniform sampler2D uLum;${NOISE}${FB}${MAPG}${MAT}${cut ? RUIN : ''}float tri3(vec3 p,vec3 n){n=abs(n);n/=n.x+n.y+n.z;return fb(p.zy)*n.x+fb(p.xz)*n.y+fb(p.xy)*n.z;}`)
      .replace('#include <clipping_planes_fragment>', (cut ? 'float hc=ruine(vW.xz);if(vW.y>hc)discard;' : '') + (k.see ? SEE : ''))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (use ? `{vec3 wn=normalize(vG);if(!gl_FrontFacing)wn=-wn;float g=tri3(vW*.9,wn),f=tri3(vW*4.3+7.,wn),st=fb(vec2((vW.x+vW.z)*3.,vW.y*.22)),up=wn.y;vec4 M=mp(vW.xz);float D=M.a,J=(1.-D)*max(smoothstep(-62.,-38.,vW.z),smoothstep(-34.,-60.,vW.x)),lo=vW.y-M.r;
${gr ? `mt(${gr[0]},${F(gr[1])},wn);diffuseColor.rgb*=mix(vec3(1.),mC,${F(gr[2])});roughnessFactor=clamp(roughnessFactor*mix(1.,mR,.7),.05,1.);dN+=mN*${F(gr[3] ?? 1)};` : ''}
${k.rust ? `{/* peinture passée par le soleil : aucune couleur ne reste vive */float hi=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b),bs=min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b),sa=(hi-bs)/max(hi,.001),l0=dot(diffuseColor.rgb,vec3(.33,.5,.17)),kk=smoothstep(.35,.95,sa)*(.52+.3*g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l0)*vec3(1.12,1.,.9)+.012,kk);}mt(1,.38,wn);float rl=dot(mC,vec3(.33)),cr=smoothstep(.45,.58,g*.65+f*.35+(st-.5)*.45-.2+(rl-1.)*.07+.14*${F(k.rust)}+.05*D)*${F(k.rust)};diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,clamp(rl,.4,1.5),.28),mix(vec3(.075,.036,.02),vec3(.235,.108,.05),smoothstep(.3,.7,f))*mix(vec3(1.),mix(vec3(dot(mC,vec3(.33))),mC,.62),.75),cr);dN+=mN*(.12+.9*cr);metalnessFactor*=1.-cr;roughnessFactor=mix(roughnessFactor,.92,cr);diffuseColor.rgb*=mix(1.,.5+.72*st,.7*(1.-abs(up)));diffuseColor.rgb*=.74+.48*g;` : ''}
${k.moss ? `float ms=smoothstep(.42,.62,g*.62+f*.38+up*.2-.07+.1*smoothstep(3.,0.,lo)${cut ? '+smoothstep(6.,0.,hc-vW.y)*.12' : ''})*J*${F(k.moss)};if(ms>.02){mt(7,.5,wn);diffuseColor.rgb=mix(diffuseColor.rgb,uMoss*(.4+1.*f)*mix(vec3(1.),vec3(dot(mC,vec3(.33))),.8),ms);dN=mix(dN,mN*1.2,ms);}roughnessFactor=mix(roughnessFactor,.95,ms);metalnessFactor*=1.-ms;` : ''}
float du=clamp(smoothstep(.25,.95,up+(f-.5)*.9)+smoothstep(1.1,0.,lo+(g-.5)*2.)*.6+.06,0.,1.)*(.16+.5*D)*${F(k.dust)};if(du>.08){mt(2,.45,wn);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.15,.125,.095),uSand,.2+.75*D)*(.7+.6*f)*mix(vec3(1.),mC,.7),du);dN=mix(dN,mN*.7,du*.8);}roughnessFactor=mix(roughnessFactor,.96,du);metalnessFactor*=1.-du;
diffuseColor.rgb*=mix(1.,.66,uWet);roughnessFactor*=mix(1.,mix(.32,.66,f),uWet);
${cut ? 'float e=smoothstep(.5,0.,hc-vW.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.3,.26)*(.5+f),e*.9);if(!gl_FrontFacing)diffuseColor.rgb*=.34;' : ''}}` : '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(dN,0.)).xyz*.9);'); fn?.(s); };
  /* lumière des enseignes et des lampes, calculée une fois pour toute la ville, et ciel caché par les murs */
  const f0 = m.onBeforeCompile; m.onBeforeCompile = s => { f0(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{vec3 wn2=normalize(vG);vec2 lu=(vW.xz+wn2.xz*1.3)/${MAPS}.+.5;vec4 LU=texture2D(uLum,lu);float lh=vW.y-mp(vW.xz).r,ciel=mix(LU.a,1.,smoothstep(1.,20.,lh));reflectedLight.indirectDiffuse*=mix(.68,1.,ciel);reflectedLight.indirectSpecular*=mix(.4,1.,ciel);reflectedLight.directDiffuse+=diffuseColor.rgb*LU.rgb*uLumK*(.75+.25*wn2.y)*exp(-max(lh-3.5,0.)*.16);}`); };
  m.customProgramCacheKey = () => (u.key || (fn ? fn.toString() : '')) + [k.dust, k.rust, k.moss, cut, !!k.see, gr].join(); if (cut) m.userData.ombre = () => ombre(U); return m; }
export function ombre(U) { const m = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide}); m.onBeforeCompile = s => { Object.assign(s.uniforms, {uNt}, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + NOISE + FB + RUIN).replace('#include <clipping_planes_fragment>', 'if(vW.y>ruine(vW.xz))discard;'); }; m.customProgramCacheKey = () => 'ombre'; return m; }
/* tube de lumière : une couleur plus forte que le blanc, que le halo fait briller */
export const lueur = (c, k) => new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k)});

/* ---------- modèles ---------- */
const ld = new GLTFLoader(), cache = {}; export const prog = {n: 0, t: 0, on: null};
/* chaque modèle est un .glb rangé en base64 dans un .json, pour rester lisible aussi quand la page est partagée */
export const load = u => cache[u] ||= (prog.t++, fetch('a/' + u + '.json').then(r => { if (!r.ok) throw new Error('modèle ' + u); return r.json(); }).then(j => { const s = atob(j.glb), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return ld.parseAsync(b.buffer, '').then(g => { g.k = j.k; return g; }); }).then(g => { g.scene.traverse(o => { if (o.isMesh && !o.geometry.attributes.normal) o.geometry = toCreasedNormals(o.geometry, .7); }); prog.n++; prog.on?.(); return g; }));
/* les pièces d'un modèle rangé dans un lot, prêtes à fusionner */
export async function parts(lot, name) { const g = await load(lot), n = g.scene.getObjectByName(name), out = []; if (!n) throw new Error('pièce ' + name); g.scene.updateMatrixWorld(true); n.traverse(o => { if (o.isMesh) { const q = flat(o.geometry); q.applyMatrix4(o.matrixWorld); out.push({g: q, m: o.material}); } }); return out; }
/* géométries compactées : on revient à des nombres simples avant de les transformer */
export function flat(g0) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) { const a = g0.attributes[k]; if (!a) continue; const n = a.itemSize, f = new Float32Array(a.count * n), A = a.isInterleavedBufferAttribute ? a.data.array : a.array, st = a.isInterleavedBufferAttribute ? a.data.stride : n, of = a.offset || 0, q = a.normalized ? 1 / {Int8Array: 127, Uint8Array: 255, Int16Array: 32767, Uint16Array: 65535}[A.constructor.name] : 1; for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = A[i * st + of + j] * q; g.setAttribute(k, new THREE.BufferAttribute(f, n)); } if (g0.index) g.setIndex(Array.from(g0.index.array)); return g; }
const eu = new THREE.Euler(), qu = new THREE.Quaternion();
export const M4 = (x, y, z, ry = 0, s = 1, rx = 0) => new THREE.Matrix4().compose(V3(x, y, z), qu.setFromEuler(eu.set(rx, ry, 0, 'YXZ')), typeof s === 'number' ? V3(s, s, s) : s);
