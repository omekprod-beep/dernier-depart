/* Dernier Départ V32 : les corps des ennemis. Des survivants, rien que des survivants : rôdeurs, clans, déserteurs. Un seul maillage par corps, mouvements calés sur les règles du combat. */
import * as THREE from 'three';
import {V3, toon} from './kit.js';
import * as W from './monde.js';
import {corps, clips, feu, batte, mains, empoigne, tenir, tourne, rend, garde, PEAU} from './perso.js';
/* f : les corps possibles ; armes : [type, niveau] pour chacun, ou batte à mains nues ; e : taille */
const MVT = {idle: 'Sword_Idle', walk: 'Walk_Loop', run: 'Jog_Fwd_Loop', atk: ['Sword_Regular_B', .42], alt: 'Sword_Regular_A', hit: 'Hit_Chest', die: 'Death01', pas: [1.5, 2.6]};
const LOOK = {
  rodeur: {e: 1, f: ['vag1', 'vag2', 'vag3', 'vag4', 'riv3', 'vag2'], armes: [null, ['pistolet', 0], null, ['pistolet', 0], ['pompe', 0], null]},
  pillard: {e: 1.01, f: ['pil1', 'cla1', 'pil2', 'cla2', 'pil1', 'cla1', 'cla2', 'pil2'], armes: [['fusil', 1], ['mitra', 0], ['pistolet', 1], ['pompe', 0], ['mitra', 1], ['fusil', 1], ['fusil', 0], ['mitra', 0]]},
  rival: {e: 1, f: ['riv1', 'riv2', 'riv4', 'riv5', 'riv6', 'riv1', 'riv4'], armes: [['fusil', 0], ['mitra', 2], ['pompe', 1], ['fusil', 1], ['pistolet', 2], ['mitra', 0], ['fusil', 2]]},
  soldat: {e: 1.02, f: ['sol1', 'sol2', 'sol1', 'sol2'], armes: [['fusil', 0], ['fusil', 2], ['mitra', 2], ['fusil', 2]]},
  guetteur: {e: 1, f: ['vag4', 'sol2', 'riv3'], armes: [['sniper', 0], ['sniper', 1], ['sniper', 0]]},
  lourd: {e: 1.09, f: ['lourd', 'lourd'], armes: [['pompe', 2], ['pompe', 2]]},
  chef: {e: 1.12, f: ['chef'], armes: [['fusil', 3]]}
};
/* touché : un voile clair très bref ; vaincu : le corps tombe, puis s'efface */
const peau = (u, o) => toon({color: 0xffffff, roughness: .82, alphaTest: .4, side: THREE.DoubleSide, ...o, userData: {dust: .12, key: 'ennemi' + (o.vertexColors ? 'v' : '')}}, s => { Object.assign(s.uniforms, u);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK,uHit;').replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif(uK<.995&&h21(floor(gl_FragCoord.xy))>uK*1.02)discard;' + PEAU).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.035;')
    .replace('#include <opaque_fragment>', '{float r=pow(1.-max(dot(normalize(vViewPosition),normal),0.),2.);outgoingLight+=vec3(1.,.82,.7)*clamp(uHit,0.,1.)*(.12+.5*r);}\n#include <opaque_fragment>'); });
class Homme {
  constructor(k, c, C, L, u, arme, i) {
    Object.assign(this, {L: MVT, C, u, k}); this.g = new THREE.Group(); this.in = new THREE.Group(); this.in.add(c.root); this.g.add(this.in); const s = L.e * c.k; this.in.scale.setScalar(s); this.mx = new THREE.AnimationMixer(c.base); this.A = {}; this.w = {}; this.ph = Math.random(); this.t = Math.random() * 5; const b = c.bones;
    for (const t of C.doigts.Sword_Idle) { const q = b[t.name.split('.')[0]]; if (q && /quaternion/.test(t.name)) q.quaternion.fromArray(t.createInterpolant(new Float32Array(4)).evaluate(.1)); }
    this.set({Sword_Idle: [1, .4]}); this.g.updateMatrixWorld(true); this.bones = b; this.base = c.base; this.root = c.root; this.taille = s; mains(this); const a = arme.userData.id; this.gun = empoigne(this, arme); this.gun.userData = {...arme.userData}; this.vk = 0; if (a) { this.tir = a; this.niv = arme.userData.k; } else this.melee = true;
    arme.traverse(o => { if (o.isMesh) { const m = o.material; o.material = peau(u, {map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, color: m.color, roughness: m.roughness, metalness: m.metalness, vertexColors: m.vertexColors}); } });
  }
  set(P) { rend(this); for (const k in this.A) if (!P[k]) this.A[k].setEffectiveWeight(0); for (const k in P) { let a = this.A[k]; if (!a) { a = this.A[k] = this.mx.clipAction(this.C[k]); a.play(); a.timeScale = 0; } a.setEffectiveWeight(P[k][0]); a.time = Math.min(this.C[k].duration - 1e-3, Math.max(0, P[k][1])); } this.mx.update(0); if (this.bones) garde(this); }
  bouche(o) { this.gun.updateWorldMatrix(true, false); return this.tir ? o.copy(this.gun.userData.bout).applyMatrix4(this.gun.matrixWorld) : o.setFromMatrixPosition(this.gun.matrixWorld); }
  /* o : speed, raise (élan 0..1), strike (coup 1..0), stun, k, hit, dying, alt, bas (accroupi 0..1), tir, rec, rech, move, pit */
  update(dt, T, o) {
    const L = MVT, C = this.C, D = k => C[k].duration, P = {}, go = Math.min(1, o.speed / .7), run = Math.min(1, Math.max(0, (o.speed - 1.9) / 1.5)), pas = L.pas[0] + (L.pas[1] - L.pas[0]) * run + Math.max(0, o.speed - 3.6) * .3; this.t += dt; const recul = o.move && Math.abs(o.move) > 1.8; this.ph += dt * o.speed / pas * (recul ? -1 : 1); const f = this.ph - Math.floor(this.ph), add = (k, w, u) => { if (w > .005) { const q = P[k]; P[k] = [(q ? q[0] : 0) + (w > .985 ? 70 : w / (1 - w)), u * D(k)]; } }, ez = (k, v, r) => this.w[k] = (this.w[k] || 0) + (v - (this.w[k] || 0)) * Math.min(1, dt * r);
    const calme = o.tir ? 0 : 1, idle = calme && this.tir ? 'Idle_Loop' : L.idle; P[idle] = [1 - go + .001, this.t % D(idle)]; if (go > 0) { P[L.walk] = [go * (1 - run) + .001, f * D(L.walk)]; P[L.run] = [go * run + .001, f * D(L.run)]; }
    const bas = ez('bas', o.dying ? 0 : o.bas || 0, 7); if (bas > .01) { add('Crouch_Idle_Loop', bas * (1 - go), this.t % D('Crouch_Idle_Loop') / D('Crouch_Idle_Loop')); add('Crouch_Fwd_Loop', bas * go * .98, f); }
    const sn = o.strike > 0 ? 1 : o.raise > 0 ? 1 : 0, a0 = L.atk[1], c = o.alt ? L.alt : L.atk[0]; this.u2 = o.strike > 0 ? a0 + (1 - o.strike) * (1 - a0) : sn ? Math.min(a0, o.raise * a0) : this.u2 ?? 0; add(c, ez('a', sn, sn ? 16 : 7), this.u2); add(L.hit, ez('h', o.dying ? 0 : Math.min(1, o.stun * 1.4), 18), .35);
    if (o.dying) add(L.die, Math.min(1, o.dying * 9), Math.min(.97, o.dying * 1.35)); this.set(P); this.u.uK.value = o.k; this.u.uHit.value = o.hit;
    if (this.tir) { let r = o.speed > .5 ? o.move || 0 : 0; if (Math.abs(r) > 1.8) r -= Math.PI * Math.sign(r); r = Math.max(-.8, Math.min(.8, r)); this.legs = (this.legs || 0) + (r - (this.legs || 0)) * Math.min(1, dt * 8); this.base.rotation.y = this.legs; this.base.updateMatrixWorld(true); if (Math.abs(this.legs) > .02) { qv.setFromAxisAngle(UP, -this.legs / 3); for (const n of ['spine_01', 'spine_02', 'spine_03']) tourne(this.bones[n], qv); } this.vk += ((o.tir ? 1 : 0) - this.vk) * Math.min(1, dt * 7); if (!o.dying && !sn) tenir(this, this.gun, {k: o.stun > .3 ? .4 : 1, v: this.vk, pit: Math.max(-.7, Math.min(.7, o.pit || 0)), rec: o.rec || 0, rech: o.rech || 0}); }
  }
}
const qv = new THREE.Quaternion(), UP = V3(0, 1, 0), pool = {}; export const COUNT = Object.fromEntries(Object.keys(LOOK).map(k => [k, LOOK[k].f.length]));
let HC = null; const faits = {};
export const ready = Promise.all([clips(), ...Object.keys(LOOK).map(async k => { const L = LOOK[k]; faits[k] = await Promise.all(L.f.map(async (f, i) => { const u = {uK: {value: 0}, uHit: {value: 0}}, a = L.armes[i]; return [await corps({f, mat: q => peau(u, q)}), u, a ? await feu(...a) : batte(i)]; })); })]).then(L => { HC = L[0]; });
export function build() { for (const k in LOOK) pool[k] = faits[k].map(([c, u, a], i) => { const b = new Homme(k, c, HC, LOOK[k], u, a, i); b.g.visible = false; b.g.matrixWorldAutoUpdate = false; b.free = true; W.scene.add(b.g); return b; }); }
/* v : la variante voulue, sinon une au hasard parmi celles qui sont libres */
export const take = (k, v) => { const L = pool[k]?.filter(q => q.free) || [], b = v !== undefined && pool[k][v % pool[k].length].free ? pool[k][v % pool[k].length] : L[Math.random() * L.length | 0]; if (b) { b.free = false; b.w = {}; b.u.uK.value = 0; b.g.matrixWorldAutoUpdate = true; } return b; };
export const give = b => { if (b) { b.free = true; b.g.visible = false; b.g.matrixWorldAutoUpdate = false; } };
export const all = pool;
