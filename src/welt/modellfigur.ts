// Märchenfiguren aus dem KayKit-Baukasten: Körperteile auswählen, umfärben, Kleider und Haare dazubauen. Alles bewegt sich mit demselben Skelett.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Figur, stoff } from './figuren';
import { bauen, gleicheEcken, kugel, type Teil } from './formen';
import { konturStoff } from './tiere';

let geladen: GLTF | null = null, laedt: Promise<void> | null = null;
export const figurenLaden = (basis: string) => (laedt ??= new GLTFLoader().loadAsync(basis + 'modelle/figuren.glb').then(g => { geladen = g; }, e => { laedt = null; throw e; }));

type Familie = 'haut' | 'lila' | 'grau' | 'braun' | 'gruen' | 'rot' | 'schwarz';
/** nimm: Name des Körperteils. ohne: Stücke, die wegfallen. glatt: Stücke ohne Umrisslinie. farben: neue Farbe je Farbfamilie oder je Stück („#3“). */
export interface Wahl { nimm: string; ohne?: number[]; glatt?: number[]; /** Haare flach drücken, damit ein Hut darüber passt: größter Abstand von der Kopfmitte. */ kappe?: number; farben?: Partial<Record<Familie, string>> & Record<string, string> }
/** Selbst Gebautes, fest an einem Knochen. Maße in der Größe des Modells (Kopfmitte etwa 1,65 hoch, Radius 0,5). rock: Der Saum schwingt mit den Beinen. */
export interface Anbau { an: string; teile: Teil[]; rock?: boolean; ohneKontur?: boolean; /** Verschiebt und vergrößert alles auf einmal. */ lage?: { p: [number, number, number]; s: number; r?: [number, number, number] } }
/** name: Gleiche Namen teilen sich ein Netz. Leer = eigenes Netz, das beim Aufräumen verschwindet. */
export interface Bauplan { name: string; teile: Wahl[]; anbau?: Anbau[]; mass?: number; kopf?: number; /** Farbe der Augenlider, sonst die Hautfarbe. */ lid?: string }

const sr = (v: number) => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
function familie(r: number, g: number, b: number): Familie {
  const h = Math.max(r, g, b), s = h - Math.min(r, g, b); if (h < .22) return 'schwarz'; if (r > .86 && g > .58 && b > .42) return 'haut'; if (s < .13) return 'grau';
  if (r === h) return b > g + .06 ? 'rot' : 'braun'; return b === h && r > g - .03 ? 'lila' : 'gruen';
}
const HELLIGKEIT: Record<Familie, number> = { haut: .78, lila: .36, grau: .6, braun: .46, gruen: .36, rot: .3, schwarz: .13 };
const netze = new Map<string, [THREE.BufferGeometry, THREE.BufferGeometry, string]>();
function netz(plan: Bauplan, knochen: string[]) {
  let e = plan.name ? netze.get(plan.name) : undefined; if (e) return e; const p: number[] = [], nor: number[] = [], c: number[] = [], si: number[] = [], sw: number[] = [], ix: number[] = [], ixK: number[] = [], f = new THREE.Color(), h = [0, 0, 0, 0];
  for (const w of plan.teile) {
    const m = geladen!.scene.getObjectByName(w.nimm) as THREE.SkinnedMesh, a = m.geometry.attributes, s = p.length / 3, toene = new Map<number, [number, number, number, Familie, number[]]>();
    for (let i = 0; i < a.position.count; i++) {
      let x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i); if (w.kappe && y > 1.58) { const n = a._stueck.getX(i), R = w.kappe - (n === 1 ? 0 : n ? .06 : .03), d = Math.hypot(x, y - 1.66, z + .02), k = THREE.MathUtils.smoothstep(y, 1.58, 1.84); if (d > R) { const q = 1 + (R / d - 1) * k; x *= q; y = 1.66 + (y - 1.66) * q; z = (z + .02) * q - .02; } }
      p.push(x, y, z); nor.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); for (let j = 0; j < 4; j++) { si.push(a.skinIndex.getComponent(i, j)); sw.push(a.skinWeight.getComponent(i, j)); }
      // Viele Punkte teilen sich eine Farbe. Jede wird nur einmal umgerechnet.
      const st = a._stueck.getX(i), F0 = a._farbe.getX(i), F1 = a._farbe.getY(i), F2 = a._farbe.getZ(i), k0 = ((st * 256 + F0) * 256 + F1) * 256 + F2; let ton = toene.get(k0);
      if (!ton) {
        const l = [(F0 / 255) ** 2, (F1 / 255) ** 2, (F2 / 255) ** 2] as [number, number, number], [r, g, b] = l.map(sr) as [number, number, number], fam = familie(r, g, b), neu = w.farben?.['#' + st] ?? w.farben?.[fam]; let aus: number[] = l;
        if (neu) { const q = THREE.MathUtils.clamp((.3 * r + .59 * g + .11 * b) / HELLIGKEIT[fam], .72, 1.22); f.set(neu); aus = f.toArray().map(v => Math.min(1, v * q * q)); }
        toene.set(k0, ton = [...l, fam, aus]);
      }
      if (ton[3] === 'haut' && z > .3 && y > 1.5 && y < 1.75) { h[0] += ton[0]; h[1] += ton[1]; h[2] += ton[2]; h[3]++; } const q = ton[4]; c.push(q[0], q[1], q[2]);
    }
    const g = m.geometry.index!; for (let i = 0; i < g.count; i += 3) if (!w.ohne?.includes(a._stueck.getX(g.getX(i)))) for (let j = 0; j < 3; j++) { ix.push(s + g.getX(i + j)); if (!w.glatt?.includes(a._stueck.getX(g.getX(i)))) ixK.push(s + g.getX(i + j)); }
  }
  for (const b of plan.anbau ?? []) {
    if (!b.teile.length) continue; const g = bauen(b.teile); if (b.lage) { g.scale(b.lage.s, b.lage.s, b.lage.s); if (b.lage.r) g.rotateX(b.lage.r[0]).rotateY(b.lage.r[1]).rotateZ(b.lage.r[2]); g.translate(...b.lage.p); } const v = g.attributes, s = p.length / 3, n = knochen.indexOf(b.an), L = knochen.indexOf('upperleg.l'), R = knochen.indexOf('upperleg.r');
    for (let i = 0; i < v.position.count; i++) {
      const x = v.position.getX(i), y = v.position.getY(i); p.push(x, y, v.position.getZ(i)); nor.push(v.normal.getX(i), v.normal.getY(i), v.normal.getZ(i)); c.push(v.color.getX(i), v.color.getY(i), v.color.getZ(i));
      if (b.rock) { const t = THREE.MathUtils.smoothstep(.62 - y, 0, .55) * .42, q = THREE.MathUtils.smoothstep(x, -.22, .22); si.push(n, L, R, 0); sw.push(1 - t, t * q, t * (1 - q), 0); } else { si.push(n, 0, 0, 0); sw.push(1, 0, 0, 0); }
    }
    for (const i of g.index!.array) { ix.push(s + i); if (!b.ohneKontur) ixK.push(s + i); } g.dispose();
  }
  const g = new THREE.BufferGeometry(), at = (l: number[], z: number) => new THREE.Float32BufferAttribute(l, z); g.setIndex(ix); g.setAttribute('position', at(p, 3)); g.setAttribute('normal', at(nor, 3)); g.setAttribute('color', at(c, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', at(sw, 4));
  // Gleiche Orte teilen sich eine gemittelte Normale, dann reißt die Kontur nicht auf.
  const { nummer } = gleicheEcken(Int32Array.from(p, v => Math.round(v * 1000)), 3), rund = new Float64Array(p.length), gl = new Float32Array(p.length); for (let i = 0; i < nor.length; i++) rund[nummer[i / 3 | 0] * 3 + i % 3] += nor[i];
  for (let i = 0; i < p.length; i += 3) { const s = nummer[i / 3] * 3, l = Math.hypot(rund[s], rund[s + 1], rund[s + 2]) || 1; for (let j = 0; j < 3; j++) gl[i + j] = rund[s + j] / l; }
  const o = new THREE.BufferGeometry(); o.setIndex(ixK); for (const q of ['position', 'skinIndex', 'skinWeight']) o.setAttribute(q, g.attributes[q]); o.setAttribute('normal', new THREE.BufferAttribute(gl, 3)); e = [g, o, '#' + f.setRGB(h[0] / (h[3] || 1), h[1] / (h[3] || 1), h[2] / (h[3] || 1)).getHexString()]; if (plan.name) netze.set(plan.name, e); return e;
}

/** Ein einzelner Gegenstand aus dem Baukasten, zum Beispiel Schwert oder Schild. */
export function ding(name: string, farben: Partial<Record<Familie, string>>): THREE.BufferGeometry {
  const a = (geladen!.scene.getObjectByName(name) as THREE.Mesh).geometry, p = a.attributes.position, n = a.attributes.normal, F = a.attributes._farbe, P: number[] = [], N: number[] = [], C: number[] = [], f = new THREE.Color();
  for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); const l = [0, 1, 2].map(k => (F.getComponent(i, k) / 255) ** 2), [r, g, b] = l.map(sr), m = familie(r, g, b), neu = farben[m]; if (neu) { const q = THREE.MathUtils.clamp((.3 * r + .59 * g + .11 * b) / HELLIGKEIT[m], .72, 1.22); f.set(neu); C.push(...f.toArray().map(v => Math.min(1, v * q * q))); } else C.push(...l); }
  const g = new THREE.BufferGeometry(); g.setIndex(a.index!.clone()); for (const [k, l] of [['position', P], ['normal', N], ['color', C]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(l, 3)); return g;
}

const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), achse = new THREE.Vector3(), kugelHuelle = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 1.9);
export class ModellFigur extends Figur {
  leib = new THREE.Group(); knochen: Record<string, THREE.Object3D> = {}; /** Feste Haltung, zum Beispiel „Sit_Chair_Idle“ oder „Interact“. */ haltung = '';
  private mix: THREE.AnimationMixer; private spiele: Record<string, THREE.AnimationAction> = {}; private gewicht: Record<string, number> = {}; private rein = new Map<THREE.Object3D, THREE.Quaternion>(); private wendung = 0; private neigung = 0; readonly mass: number;
  constructor(plan: Bauplan, bunt = false) {
    super(bunt, .55); this.eigen = !plan.name; this.mass = plan.mass ?? .7; this.hoehe = 2.25 * this.mass + .1;
    const k = clone(geladen!.scene.getObjectByName('skelett')!), alle: THREE.Bone[] = [], vorlage = (geladen!.scene.getObjectByName(plan.teile[0].nimm) as THREE.SkinnedMesh).skeleton, namen = vorlage.bones.map(b => b.userData.name ?? b.name);
    k.traverse(o => { this.knochen[o.userData.name ?? o.name] = o; }); for (const n of namen) alle.push(this.knochen[n] as THREE.Bone); const skelett = new THREE.Skeleton(alle, vorlage.boneInverses), [g, o, haut] = netz(plan, namen); namen.forEach((n, i) => { this.umkehr[n] = vorlage.boneInverses[i]; });
    for (const [geo, mat, kontur] of [[g, stoff(bunt), false], [o, konturStoff(bunt, .014), true]] as const) { const m = new THREE.SkinnedMesh(geo, mat); m.bind(skelett, new THREE.Matrix4()); m.boundingSphere = kugelHuelle; m.userData.kontur = kontur; m.castShadow = !kontur; k.add(m); }
    this.lider = this.anhaften('head', [-1, 1].flatMap((s): Teil[] => [{ g: kugel(.1, 14, 10), f: plan.lid ?? haut, p: [s * .195, 1.64, .415], s: [.86, 1.08, .62] }, { g: new THREE.TorusGeometry(.075, .012, 6, 12, Math.PI * .8), f: '#4a2c20', p: [s * .195, 1.665, .462], r: [-.02, s * .2, Math.PI * 1.1] }]), undefined, false); this.lider.visible = false;
    if (plan.kopf) this.knochen.head.scale.setScalar(plan.kopf); this.leib.scale.setScalar(this.mass); this.leib.add(k); this.add(this.leib); this.mix = new THREE.AnimationMixer(k);
    for (const c of geladen!.animations) { const a = this.mix.clipAction(c); a.play(); a.weight = this.gewicht[c.name] = c.name === 'Idle_A' ? 1 : 0; a.time = Math.random() * c.duration; this.spiele[c.name] = a; }
  }
  /** Augenlider über den Augen. Sie zeigen sich beim Blinzeln und Schlafen. */ private lider: THREE.Group; private umkehr: Record<string, THREE.Matrix4> = {}; augenZu = false; /** Gebeugter Rücken. */ buckel = 0;
  get farbe() { return stoff(this.bunt); }
  /** Rechnet eine Form aus den Maßen der stehenden Figur um, sodass sie fest an einem Knochen sitzt. */
  amKnochen(knochen: string, g: THREE.BufferGeometry) { return g.applyMatrix4(this.umkehr[knochen]); }
  /** Baut etwas an einen Knochen, Maße wie bei der stehenden Figur. punkt = Drehpunkt, von dem aus die Maße zählen. */
  anhaften(knochen: string, teile: Teil[], punkt: [number, number, number] = [0, 0, 0], kontur = true): THREE.Group {
    const e = new THREE.Group(), i = new THREE.Group(); e.position.set(...punkt); e.applyMatrix4(this.umkehr[knochen]); e.add(i); this.knochen[knochen].add(e); if (!teile.length) return i; const g = bauen(teile); i.add(new THREE.Mesh(g, stoff(this.bunt))); if (kontur) { const k = new THREE.Mesh(g, konturStoff(this.bunt, .014)); k.userData.kontur = true; i.add(k); } return i;
  }
  aktualisieren(dt: number) {
    this.blinzel -= dt; if (this.blinzel < 0) this.blinzel = 2 + Math.random() * 4; this.lider.visible = this.augenZu || this.blinzel < .13;
    this.zeit += dt; const t = this.tempo / this.mass, S = this.spiele, geht = this.tempo > .1 && !this.reitet && !this.pose, lauf = THREE.MathUtils.smoothstep(t, 3.4, 5), art = this.haltung || (this.jubel > 0 && !this.reitet && !this.pose ? 'Cheering' : '');
    for (const n in S) { const z = art && !geht ? (n === art ? 1 : 0) : n === 'Walking_A' ? (geht ? 1 - lauf : 0) : n === 'Running_A' ? (geht ? lauf : 0) : !geht && n === 'Idle_A' ? 1 : 0; const w = this.gewicht[n] += (z - this.gewicht[n]) * Math.min(1, dt * 8); S[n].enabled = w > .004; S[n].weight = w; }
    S.Walking_A.timeScale = THREE.MathUtils.clamp(t / 2.1, .6, 1.9); S.Running_A.timeScale = THREE.MathUtils.clamp(t / 5, .7, 1.5);
    for (const [b, q] of this.rein) b.quaternion.copy(q); this.mix.update(dt); for (const n of GELENKE) { const b = this.knochen[n], q = this.rein.get(b); if (q) q.copy(b.quaternion); else this.rein.set(b, b.quaternion.clone()); }
    // Blick: Der Kopf wendet sich zum Ziel, der Oberkörper ein wenig mit.
    let zy = 0, zx = 0; if (this.blickZiel && !geht && !this.augenZu) { const l = this.worldToLocal(this.blickZiel.clone()), w = Math.atan2(l.x, l.z); if (Math.abs(w) < 2.3) { zy = THREE.MathUtils.clamp(w, -1, 1); zx = THREE.MathUtils.clamp(-Math.atan2(l.y - 1.6 * this.mass, Math.hypot(l.x, l.z)), -.35, .35); } }
    this.wendung += (zy - this.wendung) * Math.min(1, dt * 4); this.neigung += (zx + (this.redet > 0 ? Math.sin(this.zeit * 7) * .06 : 0) - this.neigung) * Math.min(1, dt * 6);
    this.dreh('chest', this.buckel, this.wendung * .25); this.dreh('head', this.neigung - this.buckel * .7, this.wendung * .75);
    // Sprechen: Der rechte Arm erklärt mit.
    this.rede += ((this.redet > 0 && !art && !geht ? 1 : 0) - this.rede) * Math.min(1, dt * 5); if (this.rede > .01) { this.dreh('upperarm.r', -this.rede * (.75 + Math.sin(this.zeit * 4) * .16), -this.rede * .2); this.dreh('lowerarm.r', -this.rede * (.65 + Math.sin(this.zeit * 5.3) * .2), 0); }
    // Laterne oder Stab trägt die Figur vor sich.
    if (this.haelt && !art && !this.pose && this.rede < .5) { this.dreh('upperarm.r', -.35, 0); this.dreh('lowerarm.r', -.75, 0); }
    if (this.hand) this.hand.visible = !this.pose; if (this.reitet) this.sitzen(); for (const [n, x, y, z] of this.pose?.(this) ?? []) this.dreh(n, x, y, z);
    this.jubel = Math.max(0, this.jubel - dt); this.redet = Math.max(0, this.redet - dt); this.bewegung?.(this, dt);
  }
  private rede = 0; /** Sitzt im Sattel. */ reitet = false; /** Trägt etwas in der rechten Hand. */ haelt = false; /** Was in der Hand liegt. Zum Klettern verschwindet es. */ hand: THREE.Object3D | null = null;
  /** Eigene Haltung: Drehungen um die Achsen der Figur, je Knochen. */ pose: ((f: ModellFigur) => [string, number, number, number][]) | null = null;
  /** Höhe der Hüfte über dem Boden, für den Sattel. */ get huefte() { return .39 * this.mass + .08; }
  private sitzen() {
    const n = Math.sin(this.zeit * 11) * .05 * Math.min(1, this.tempo / 5), hoch = this.jubel > 0 ? -1.5 : 0;
    for (const [s, v] of [['l', 1], ['r', -1]] as const) { this.dreh('upperleg.' + s, -.8 + n, 0, v * .95); this.dreh('lowerleg.' + s, .55, 0, v * -.35); this.dreh('upperarm.' + s, -.7 + n * 2 + hoch, 0); if (!hoch) this.dreh('lowerarm.' + s, -.45, 0); }
  }
  /** Hängt etwas an einen Knochen. Maße und Lage in der Größe des Modells, vom Knochen aus. */
  tragen(knochen: string, g: THREE.BufferGeometry): THREE.Group { const e = new THREE.Group(), k = new THREE.Mesh(g, konturStoff(this.bunt, .014)); k.userData.kontur = true; e.add(new THREE.Mesh(g, stoff(this.bunt)), k); this.knochen[knochen].add(e); return e; }
  /** Dreht einen Knochen um die Achsen der Figur, egal wie er gerade steht. */
  private dreh(n: string, x: number, y: number, z = 0) { const b = this.knochen[n]; if (Math.abs(x) + Math.abs(y) + Math.abs(z) < .004) return; this.updateWorldMatrix(true, false); b.updateWorldMatrix(true, false); b.parent!.getWorldQuaternion(q1).invert(); this.getWorldQuaternion(q3); q1.multiply(q3); for (const [a, w] of [[achse.set(1, 0, 0), x], [achse2.set(0, 1, 0), y], [achse3.set(0, 0, 1), z]] as const) if (w) { a.applyQuaternion(q1); q2.setFromAxisAngle(a, w); b.quaternion.premultiply(q2); } }
  aufraeumen() { this.mix.stopAllAction(); this.leib.traverse(o => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) { m.skeleton.dispose(); if (this.eigen) m.geometry.dispose(); } else if (m.isMesh) m.geometry.dispose(); }); const s = this.children[0] as THREE.Mesh; s.geometry.dispose(); (s.material as THREE.Material).dispose(); }
  private eigen: boolean;
}
const q3 = new THREE.Quaternion(), achse2 = new THREE.Vector3(), achse3 = new THREE.Vector3();
/** Diese Knochen dreht das Spiel zusätzlich zur Bewegung aus dem Baukasten. */
const GELENKE = ['head', 'chest', 'upperarm.l', 'upperarm.r', 'lowerarm.l', 'lowerarm.r', 'upperleg.l', 'upperleg.r', 'lowerleg.l', 'lowerleg.r'];
