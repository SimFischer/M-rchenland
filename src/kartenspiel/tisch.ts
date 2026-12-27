// Der Spieltisch in 3D: drei Buchseiten, Karten, aufklappende Figuren, Funken und die Bühne für die Märchenpäckchen.
import * as THREE from 'three';
import type { Figur } from '../welt/figuren';
import { u } from '../welt/material';
import { rundTextur } from '../welt/tal';
import { figurHolen, figurZurueck, schlaeft } from './figuren';
import { K, KARTEN, SEITEN, type Stufe } from './karten';
import { verwandelt, type Stand } from './regeln';

export const TON: Record<Stufe, [string, string]> = { gewoehnlich: ['#8a7458', '#e9d9b4'], selten: ['#2f7f86', '#bfe0dc'], episch: ['#7d4a9c', '#e0c8ee'], legendaer: ['#c98a1e', '#ffe39a'] };
const FUNKEN: Record<string, string> = { hexe: '#a45ad0', koenigin: '#a45ad0', frosch: '#7fd05a', holle: '#ffd75a', sterntaler: '#fff0a0', rumpelstilzchen: '#ffcf4a', dornroeschen: '#ff9ab4', wolf: '#c8c0b8' };
const WEITE = 5.05, BREIT = 4.8, TIEF = 7.6, KB = 1.32, KH = 1.8;
const feder = (t: number) => t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 9.5), sanft = (t: number) => t * t * (3 - 2 * t);
type Lauf = { t: number; d: number; f: (t: number) => void; ok: () => void };
interface Karte3 { g: THREE.Group; figur: THREE.Group; id: string; wach: boolean }

function leinwand(b: number, h: number, malen: (c: CanvasRenderingContext2D) => void) { const f = document.createElement('canvas'); f.width = b; f.height = h; malen(f.getContext('2d')!); const t = new THREE.CanvasTexture(f); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const rund = (c: CanvasRenderingContext2D, x: number, y: number, b: number, h: number, r: number) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + b, y, x + b, y + h, r); c.arcTo(x + b, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + b, y, r); c.closePath(); };
const vorn: Record<string, THREE.Texture> = {}, hinten: Record<string, THREE.Texture> = {};
function vorderseite(id: string, gold: boolean) {
  return vorn[id + gold] ??= leinwand(264, 360, c => { const k = K[id], [dunkel, hell] = TON[k.stufe]; c.fillStyle = gold ? '#f0c040' : dunkel; rund(c, 0, 0, 264, 360, 24); c.fill(); const v = c.createRadialGradient(132, 160, 20, 132, 180, 210); v.addColorStop(0, '#fffaf0'); v.addColorStop(1, hell); c.fillStyle = v; rund(c, 12, 12, 240, 336, 16); c.fill();
    c.strokeStyle = dunkel; c.lineWidth = 3; c.beginPath(); c.arc(132, 160, 92, 0, 7); c.stroke(); c.beginPath(); c.arc(132, 160, 84, 0, 7); c.stroke(); c.fillStyle = dunkel; rund(c, 12, 286, 240, 62, 14); c.fill(); c.fillStyle = '#fffaf0'; c.textAlign = 'center'; c.textBaseline = 'middle'; let g = 34; do { c.font = `700 ${g}px Andika, sans-serif`; } while (c.measureText(k.name).width > 222 && --g > 14); c.fillText(k.name, 132, 318); });
}
export function rueckseite(stufe: Stufe | 'gegner') {
  return hinten[stufe] ??= leinwand(264, 360, c => { const d = stufe === 'gegner' ? '#4a2d5e' : stufe === 'gewoehnlich' ? '#8a2f2a' : TON[stufe][0]; c.fillStyle = '#c9a04c'; rund(c, 0, 0, 264, 360, 24); c.fill(); c.fillStyle = d; rund(c, 10, 10, 244, 340, 17); c.fill(); c.strokeStyle = '#f0c65a'; c.lineWidth = 4; rund(c, 24, 24, 216, 312, 12); c.stroke(); c.translate(132, 180); for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.ellipse(0, -52, 17, 42, 0, 0, 7); c.stroke(); } c.fillStyle = '#f0c65a'; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.fill(); });
}
const kartenForm = (() => { const s = new THREE.Shape(), b = KB / 2, h = KH / 2, r = .12; s.moveTo(-b + r, -h); s.lineTo(b - r, -h); s.quadraticCurveTo(b, -h, b, -h + r); s.lineTo(b, h - r); s.quadraticCurveTo(b, h, b - r, h); s.lineTo(-b + r, h); s.quadraticCurveTo(-b, h, -b, h - r); s.lineTo(-b, -h + r); s.quadraticCurveTo(-b, -h, -b + r, -h); const g = new THREE.ShapeGeometry(s, 4), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / KB + .5, p.getY(i) / KH + .5); return g.rotateX(-Math.PI / 2); })();
const kartenRueck = kartenForm.clone().rotateZ(Math.PI);

export class Tisch {
  szene = new THREE.Scene(); kamera = new THREE.PerspectiveCamera(32, 1, .1, 80); ruhig = false; pause = false;
  private brett = new THREE.Group(); private packs = new THREE.Group(); private karten = new Map<number, Karte3>(); private laeufe: Lauf[] = []; private uhr = performance.now(); private seitenStoff: THREE.MeshBasicMaterial[] = []; private kerzen: THREE.Sprite[] = [];
  private punkte: THREE.Points; private teil: { p: THREE.Vector3; v: THREE.Vector3; l: number; g: number }[] = []; private naechster = 0; private wackel = 0; private ort = new THREE.Vector3(); private ziel = new THREE.Vector3(); beiBild: () => void = () => {}; private strahl = new THREE.Raycaster(); private lang = 0; private takte = 0;
  constructor(public r: THREE.WebGLRenderer) {
    const s = this.szene; s.background = new THREE.Color('#2a1810'); s.add(new THREE.HemisphereLight('#fff2d8', '#8a6a58', 2.3)); const l = new THREE.DirectionalLight('#ffe0ae', 2.3); l.position.set(-5, 9, 6); s.add(l);
    u.uPapier.value = 0; u.uRand.value = 0; for (const w of u.uWellen.value) w.set(0, 0, 900); // alles bunt
    const holz = leinwand(1024, 512, c => { c.fillStyle = '#6b4128'; c.fillRect(0, 0, 1024, 512); for (let i = 0; i < 8; i++) { c.fillStyle = ['#74482c', '#65391f', '#7a4e31', '#6d4229'][i % 4]; c.fillRect(0, i * 64, 1024, 62); for (let j = 0; j < 14; j++) { c.strokeStyle = j % 2 ? '#0000001c' : '#ffd9a014'; c.lineWidth = 1 + j % 3; c.beginPath(); const y = i * 64 + 4 + j * 4.3; c.moveTo(0, y); for (let x = 0; x <= 1024; x += 64) c.lineTo(x, y + Math.sin(x * .012 + i * 2 + j) * 3); c.stroke(); } } const v = c.createRadialGradient(512, 256, 120, 512, 256, 620); v.addColorStop(0, '#ffcf8a30'); v.addColorStop(1, '#1a0a06d8'); c.fillStyle = v; c.fillRect(0, 0, 1024, 512); });
    const platte = new THREE.Mesh(new THREE.PlaneGeometry(52, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: holz })); platte.position.set(0, -.35, -5); s.add(platte);
    // Das aufgeschlagene Buch: Ledereinband und drei Seiten
    const leder = new THREE.Mesh(new THREE.BoxGeometry(WEITE * 3 + .5, .22, TIEF + .6), new THREE.MeshLambertMaterial({ color: '#7a2a25' })); leder.position.y = -.24; const rand = new THREE.Mesh(new THREE.BoxGeometry(WEITE * 3 + .62, .06, TIEF + .72), new THREE.MeshLambertMaterial({ color: '#c9a04c' })); rand.position.y = -.33; this.brett.add(leder, rand);
    SEITEN.forEach((_, i) => { const t = leinwand(480, 840, c => { const v = c.createRadialGradient(240, 420, 60, 240, 420, 520); v.addColorStop(0, '#fdf4dd'); v.addColorStop(.7, '#f4e2b8'); v.addColorStop(1, '#d3b478'); c.fillStyle = v; c.fillRect(0, 0, 480, 840); c.strokeStyle = '#b98526'; c.lineWidth = 5; rund(c, 14, 14, 452, 812, 18); c.stroke(); c.lineWidth = 2; rund(c, 24, 24, 432, 792, 12); c.stroke(); for (const y of [133, 536]) for (let j = 0; j < 3; j++) { c.setLineDash([8, 7]); c.strokeStyle = '#b9852688'; c.lineWidth = 3; rund(c, 22 + j * 147, y, 142, 180, 14); c.stroke(); } c.setLineDash([]); });
      const m = new THREE.MeshBasicMaterial({ map: t }), p = new THREE.Mesh(new THREE.PlaneGeometry(BREIT, TIEF).rotateX(-Math.PI / 2), m); p.position.set((i - 1) * WEITE, -.12, 0); this.seitenStoff.push(m); this.brett.add(p); });
    s.add(this.brett, this.packs); this.packs.visible = false;
    for (const [x, z] of [[-9.6, -4.6], [9.6, -4.6], [-9.8, 1], [9.8, 1]]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(.24, .28, 1.3, 14), new THREE.MeshLambertMaterial({ color: '#fbeecb', emissive: '#6a4a20' })); k.position.set(x, .3, z); const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: rundTextur(), color: '#ffc45e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); f.position.set(x, 1.25, z); f.scale.setScalar(2.4); s.add(k, f); this.kerzen.push(f); }
    const n = 260, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (let i = 0; i < n; i++) this.teil.push({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), l: 0, g: 0 });
    this.punkte = new THREE.Points(g, new THREE.PointsMaterial({ map: rundTextur(), size: .34, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.punkte.frustumCulled = false; s.add(this.punkte);
    r.setAnimationLoop(() => this.bild());
  }
  /** Passt den Bildausschnitt an: unten bleibt Platz für die Handkarten, oben für die Leiste. */
  groesse(oben = 60, unten = 200) {
    const b = innerWidth, h = innerHeight, k = this.kamera; this.r.setSize(b, h, false); k.aspect = b / h; k.clearViewOffset(); const pack = this.packs.visible, x = pack ? 4.6 : WEITE * 1.5 + .25, z = pack ? 2.4 : TIEF / 2 + .3, frei = Math.max(120, h - oben - unten), ecken = [[-x, 0, z], [x, 0, z], [-x, 1.2, -z], [x, 1.2, -z]].map(e => new THREE.Vector3(...e as [number, number, number])); let o = 0, w = 0;
    for (let d = 8; d < 60; d += .3) { k.position.set(0, d * .67, d * .74); k.lookAt(0, 0, 0); k.updateMatrixWorld(); k.updateProjectionMatrix(); const p = ecken.map(e => e.clone().project(k)); o = Math.max(...p.map(q => q.y)); w = Math.min(...p.map(q => q.y)); if (Math.max(...p.map(q => Math.abs(q.x))) < .985 && (o - w) / 2 * h < frei) break; }
    const mitte = (1 - (o + w) / 2) / 2 * h, soll = oben + frei / 2; k.setViewOffset(b, h, 0, mitte - soll, b, h); this.ort.copy(k.position); k.updateMatrixWorld();
  }
  punkt(x: number, y: number, z: number) { const p = this.ziel.set(x, y, z).project(this.kamera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; }
  platzVon = (w: number, seite: number, i: number) => new THREE.Vector3((seite - 1) * WEITE + (i - 1) * 1.47, 0, w ? -1.75 : 1.9);
  /** Punkt für Schilder: Mitte einer Buchseite. */ seitenMitte = (i: number) => this.punkt((i - 1) * WEITE * 1.01, 0, 3.32);
  kartenPunkt(nr: number) { const k = this.karten.get(nr); if (!k) return null; const p = k.g.position; return this.punkt(p.x - KB * .46, .05, p.z + KH * .08); }
  lauf(d: number, f: (t: number) => void) { return new Promise<void>(ok => { if (this.ruhig) d = Math.min(d, .15); this.laeufe.push({ t: 0, d, f, ok }); }); }
  funken(p: THREE.Vector3, farbe: string, n = 26, art: 'auf' | 'regen' = 'auf', weit = .5) {
    if (this.ruhig) n = Math.ceil(n / 5); const c = new THREE.Color(farbe), f = this.punkte.geometry.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) { const j = this.naechster++ % this.teil.length, q = this.teil[j], a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * weit; q.p.set(p.x + Math.cos(a) * r, p.y + (art === 'regen' ? 3 + Math.random() * 2.4 : .1), p.z + Math.sin(a) * r); q.v.set(Math.cos(a) * .7, art === 'regen' ? -.6 : 1.6 + Math.random() * 1.8, Math.sin(a) * .7); if (art === 'regen') q.v.set(0, -1.4 - Math.random(), 0); q.g = art === 'regen' ? .4 : 2.4; q.l = 1.1 + Math.random() * .9; f.setXYZ(j, c.r, c.g, c.b); } f.needsUpdate = true;
  }
  private kartenBrett(id: string, gold: boolean, rueck: THREE.Texture) { const g = new THREE.Group(); g.add(new THREE.Mesh(kartenForm, new THREE.MeshBasicMaterial({ map: vorderseite(id, gold), transparent: true })), new THREE.Mesh(kartenRueck, new THREE.MeshBasicMaterial({ map: rueck, transparent: true }))); return g; }
  /** Eine Karte fliegt auf ihren Platz, dreht sich um, und die Figur klappt auf wie im Aufklappbuch. */
  async legen(nr: number, id: string, w: number, seite: number, i: number, gold = false) {
    const z = this.platzVon(w, seite, i), g = this.kartenBrett(id, gold, rueckseite(w ? 'gegner' : K[id].stufe)), f = figurHolen(id), von = new THREE.Vector3(w ? 0 : z.x * .4, w ? 5 : 3.2, w ? -9 : 8); this.brett.add(g); const k: Karte3 = { g, figur: f, id, wach: false }; this.karten.set(nr, k); f.position.y = .03; f.visible = false; g.add(f); f.rotation.y = f.userData.dreh; if (id === 'dornroeschen') schlaeft(f.userData.figur, true);
    await this.lauf(.55, t => { const q = sanft(t); g.position.lerpVectors(von, z, q); g.position.y += Math.sin(q * Math.PI) * 1.3; g.rotation.z = (1 - q) * Math.PI * (w ? 1 : .35); }); g.rotation.z = 0; g.position.copy(z);
    this.funken(z, FUNKEN[id] ?? TON[K[id].stufe][1], K[id].stufe === 'legendaer' ? 60 : 24); await this.aufklappen(f, id); if (id === 'riese') this.wackel = .5;
  }
  private async aufklappen(f: THREE.Group, id: string) { f.visible = true; const q = f.userData.figur as Figur; await this.lauf(.75, t => { const e = feder(t); f.rotation.x = -(1 - e) * 1.5; f.scale.set(.6 + .4 * Math.min(1, t * 3), Math.max(.02, e), 1); }); f.scale.setScalar(1); f.rotation.x = 0; if (id !== 'dornroeschen') q.jubel = 1.1; }
  /** Besondere Augenblicke, nachdem die Karte liegt. */
  async wirkung(id: string, w: number, seite: number, nr: number) {
    const z = this.platzVon(w, seite, 1), k = this.karten.get(nr), da = k?.g.position.clone() ?? z;
    if (id === 'holle') { this.funken(z, '#ffd75a', 80, 'regen', 1.9); await this.lauf(.9, () => {}); } else if (id === 'sterntaler') { for (const s of [0, 1, 2]) if (s !== seite) this.funken(this.platzVon(w, s, 1), '#fff0a0', 45, 'regen', 1.8); await this.lauf(.9, () => {}); }
    else if (id === 'hexe') { this.funken(this.platzVon(1 - w, seite, 1), '#a45ad0', 50, 'auf', 1.5); await this.lauf(.6, () => {}); } else if (id === 'rumpelstilzchen') { this.funken(z, '#ffcf4a', 80, 'auf', 1.9); await this.lauf(.7, () => {}); } else if (id === 'grossmutter' || id === 'taube') { this.funken(da, '#ffd0b0', 20); }
  }
  /** Froschkönig und Dornröschen verwandeln sich, wenn ihre Zeit gekommen ist. */
  async verwandeln(st: Stand) {
    for (const s of st.s) for (const l of s.tisch) for (const g of l) { const k = this.karten.get(g.nr); if (!k || k.wach || !verwandelt(st, g)) continue; k.wach = true; this.funken(k.g.position, FUNKEN[g.id], 70, 'auf', .7);
      if (g.id === 'frosch') { const alt = k.figur; await this.lauf(.3, t => alt.scale.setScalar(1 - t * .95)); figurZurueck(alt); k.figur = figurHolen('prinz'); k.figur.position.y = .03; k.figur.rotation.y = .15; k.g.add(k.figur); await this.aufklappen(k.figur, 'prinz'); } else { const f = k.figur.userData.figur as Figur; schlaeft(f, false); f.jubel = 1.6; await this.lauf(.8, () => {}); } }
  }
  jubeln(w: number, seiten: number[]) { for (const [, k] of this.karten) { const p = k.g.position, s = Math.round(p.x / WEITE) + 1; if (seiten.includes(s) && (p.z < 0 ? 1 : 0) === w) (k.figur.userData.figur as Figur).jubel = 4; } }
  hervorheben(l: number[] | null) { this.seitenStoff.forEach((m, i) => m.color.set(!l ? '#ffffff' : l.includes(i) ? '#fff8d8' : '#a89a88')); }
  leeren() { for (const [, k] of this.karten) { figurZurueck(k.figur); k.g.removeFromParent(); for (const m of k.g.children) ((m as THREE.Mesh).material as THREE.Material)?.dispose(); } this.karten.clear(); this.hervorheben(null); }
  /** Was wurde angetippt? Eine Karte auf dem Tisch oder eine Buchseite. */
  treffer(x: number, y: number): { nr?: number; seite?: number } { const v = new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); this.strahl.setFromCamera(v, this.kamera); const e = this.strahl.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -.3), new THREE.Vector3()); if (!e || Math.abs(e.z) > TIEF / 2 + .3) return {}; const seite = Math.round(e.x / WEITE) + 1; if (seite < 0 || seite > 2) return {}; for (const [nr, k] of this.karten) if (Math.abs(k.g.position.x - e.x) < .72 && Math.abs(k.g.position.z - e.z) < 1.15) return { nr, seite }; return { seite }; }
  idVon = (nr: number) => this.karten.get(nr)?.id;

  // ---------- Märchenpäckchen ----------
  private buch: THREE.Group | null = null; private deckel: THREE.Group | null = null; private lose: { g: THREE.Group; f: THREE.Group; id: string; auf: boolean; schein: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> }[] = [];
  packBuehne(an: boolean) {
    for (const l of this.lose) { figurZurueck(l.f); l.g.removeFromParent(); l.schein.removeFromParent(); } this.lose = []; this.brett.visible = !an; this.packs.visible = an; if (!an) return;
    if (!this.buch) { const b = this.buch = new THREE.Group(), leder = new THREE.MeshLambertMaterial({ color: '#8a2f2a' }), gold = new THREE.MeshLambertMaterial({ color: '#f0c65a', emissive: '#5a3a08' }), T = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, e: THREE.Object3D = b) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); e.add(q); return q; };
      T(new THREE.BoxGeometry(2.2, .1, 2.9), leder, 0, .05, 0); T(new THREE.BoxGeometry(2.05, .42, 2.72), new THREE.MeshLambertMaterial({ color: '#f6e6c0' }), .02, .3, 0); T(new THREE.BoxGeometry(.12, .6, 2.9), leder, -1.08, .3, 0); const d = this.deckel = new THREE.Group(); d.position.set(-1.08, .55, 0); b.add(d); T(new THREE.BoxGeometry(2.2, .1, 2.9), leder, 1.08, 0, 0, d); for (const [x, z] of [[.2, 1.25], [1.96, 1.25], [.2, -1.25], [1.96, -1.25]]) T(new THREE.BoxGeometry(.36, .13, .36), gold, x, 0, z, d); T(new THREE.TorusGeometry(.5, .06, 8, 30).rotateX(Math.PI / 2), gold, 1.08, .07, 0, d); T(new THREE.OctahedronGeometry(.26, 0), gold, 1.08, .1, 0, d).scale.y = .5; this.packs.add(b); }
    this.buch.visible = true; this.buch.position.set(0, 0, 0); this.buch.scale.setScalar(1.5); this.deckel!.rotation.z = 0; void this.lauf(.7, t => { if (this.buch!.visible) { this.buch!.position.y = (1 - feder(t)) * 2; this.buch!.rotation.y = (1 - t) * .8 - .12; } });
  }
  async packAuf(l: { id: string; gold: boolean }[]) {
    await this.lauf(.35, t => { this.buch!.rotation.z = Math.sin(t * 30) * .05 * (1 - t); }); this.funken(new THREE.Vector3(0, .5, 0), '#ffe08a', 90, 'auf', .9); await this.lauf(.6, t => { this.deckel!.rotation.z = sanft(t) * 2.6; });
    this.lose = l.map(({ id, gold }) => { const g = this.kartenBrett(id, gold, rueckseite(K[id].stufe)), f = figurHolen(id), schein = new THREE.Mesh(new THREE.PlaneGeometry(5, 5.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: rundTextur(), color: TON[K[id].stufe][0], transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); g.rotation.z = Math.PI; g.position.y = .6; f.visible = false; f.position.y = .03; this.packs.add(g, schein); return { g, f, id, auf: false, schein }; });
    await Promise.all(this.lose.map((k, i) => this.lauf(.8 + i * .12, t => { const q = sanft(t); k.g.position.set((i - (l.length - 1) / 2) * 2.7 * q, .6 * (1 - q) + Math.sin(q * Math.PI) * 1.8 + .05, .5 * q); k.g.scale.setScalar(1 + q * .35); }))); this.buch!.visible = false; this.lose.forEach(k => { k.schein.position.copy(k.g.position).add(new THREE.Vector3(0, -.2, 0)); k.schein.material.opacity = K[k.id].stufe === 'gewoehnlich' ? .15 : 1; });
  }
  async aufdecken(i: number) { const k = this.lose[i]; if (!k || k.auf) return; k.auf = true; const s = K[k.id].stufe; await this.lauf(.45, t => { k.g.rotation.z = Math.PI * (1 - sanft(t)); k.g.position.y = .05 + Math.sin(t * Math.PI) * 1.1; }); k.g.rotation.z = 0; k.g.add(k.f); this.funken(k.g.position, TON[s][s === 'gewoehnlich' ? 1 : 0], { gewoehnlich: 18, selten: 40, episch: 80, legendaer: 140 }[s], 'auf', .8); if (s === 'legendaer') this.wackel = .35; await this.aufklappen(k.f, k.id); (k.f.userData.figur as Figur).jubel = 2; }
  packPunkt(i: number) { const k = this.lose[i]; return this.punkt(k.g.position.x, 0, k.g.position.z + KH * .86); }
  packTreffer(x: number, y: number) { const v = new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); this.strahl.setFromCamera(v, this.kamera); const e = this.strahl.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -.4), new THREE.Vector3()); return e ? this.lose.findIndex(k => Math.abs(k.g.position.x - e.x) < 1.2 && Math.abs(k.g.position.z - e.z) < 1.7) : -1; }

  /** Malt alle Figuren einmal für die flachen Karten. */
  async portraets(fortschritt: (v: number) => void): Promise<Record<string, HTMLCanvasElement>> {
    const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(24, 1, .1, 30), l: Record<string, HTMLCanvasElement> = {}, h = new THREE.DirectionalLight('#ffe2b0', 2.4); h.position.set(-2, 3, 4); s.add(new THREE.HemisphereLight('#ffffff', '#c4a66c', 2.3), h); this.pause = true; const dpr = this.r.getPixelRatio(); this.r.setPixelRatio(1); this.r.setSize(300, 300, false);
    for (const [i, x] of KARTEN.entries()) { const f = figurHolen(x.id), q = f.userData.hoch as number; f.rotation.y = .3; (f.userData.figur as Figur).aktualisieren(.02); s.add(f); s.background = new THREE.Color(TON[x.stufe][1]); const d = Math.max(1.05, q) * 1.32 * (f.userData.bild as number); k.position.set(0, d * .62, d / Math.tan(.2094) / 2 + .6); k.lookAt(0, q * .5, 0); k.updateMatrixWorld(); u.uKam.value.copy(k.matrixWorld); this.r.render(s, k); const c = document.createElement('canvas'); c.width = c.height = 300; c.getContext('2d')!.drawImage(this.r.domElement, 0, 0); l[x.id] = c; s.remove(f); figurZurueck(f); fortschritt((i + 1) / KARTEN.length); if (i % 3 === 2) await new Promise(ok => setTimeout(ok)); }
    this.r.setPixelRatio(dpr); this.pause = false; return l;
  }
  private bild() {
    const jetzt = performance.now(), dt = Math.min(.05, (jetzt - this.uhr) / 1000); this.uhr = jetzt; if (this.pause || document.hidden) return;
    // Wird das Gerät langsam, zeichnet das Spiel mit weniger Bildpunkten.
    if (dt > .034) this.lang++; if (++this.takte === 120) { if (this.lang > 70 && this.r.getPixelRatio() > 1) { this.r.setPixelRatio(Math.max(1, this.r.getPixelRatio() - .3)); this.r.setSize(innerWidth, innerHeight, false); } this.takte = this.lang = 0; }
    this.schritt(dt); this.r.render(this.szene, this.kamera); this.beiBild();
  }
  schritt(dt: number) {
    u.uZeit.value += dt; for (const l of [...this.laeufe]) { l.t += dt; l.f(Math.min(1, l.t / l.d)); if (l.t >= l.d) { this.laeufe.splice(this.laeufe.indexOf(l), 1); l.ok(); } }
    for (const [, k] of this.karten) if (k.figur.visible) (k.figur.userData.figur as Figur).aktualisieren(dt); for (const k of this.lose) if (k.auf) (k.f.userData.figur as Figur).aktualisieren(dt);
    const p = this.punkte.geometry.attributes.position as THREE.BufferAttribute; this.teil.forEach((q, i) => { if (q.l <= 0) return; q.l -= dt; q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); if (q.l <= 0 || q.p.y < -.2) { q.l = 0; q.p.y = -99; } p.setXYZ(i, q.p.x, q.p.y, q.p.z); }); p.needsUpdate = true;
    if (!this.ruhig) this.kerzen.forEach((k, i) => k.scale.setScalar(2.4 + Math.sin(u.uZeit.value * 7 + i * 2) * .12 + Math.sin(u.uZeit.value * 13 + i) * .08)); this.wackel = Math.max(0, this.wackel - dt); this.kamera.position.copy(this.ort); if (this.wackel && !this.ruhig) this.kamera.position.y += Math.sin(this.wackel * 60) * this.wackel * .18; this.kamera.updateMatrixWorld(); u.uKam.value.copy(this.kamera.matrixWorld);
  }
}
