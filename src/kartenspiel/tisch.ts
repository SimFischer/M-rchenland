// Der Spieltisch in 3D: drei Buchseiten, Karten, aufklappende Figuren, Funken und die Bühne für die Wunderbücher.
import * as THREE from 'three';
import type { Figur } from '../welt/figuren';
import { u } from '../welt/material';
import { rundTextur } from '../welt/tal';
import { buchbild } from '../buch/buchbilder';
import { stoff } from '../welt/figuren';
import { figurHolen, figurZurueck, schlaeft } from './figuren';
import { auftreten, ruhen, ruheNeu, type Ruhe } from './auftritte';
import { Kulisse, ranken } from './kulisse';
import { K, KARTEN, SEITEN, type Stufe } from './karten';
import { LAGERFARBE, WAPPEN } from './zeichen';
import { festplatz } from './fest';
import { verwandelt, type Stand } from './regeln';
import { GLANZ, lichtStoff, RANG, rad, VORN, wellenring, Wunderbuch } from './wunderbuch';

export const TON: Record<Stufe, [string, string]> = { gewoehnlich: ['#8a7458', '#e9d9b4'], selten: ['#2f7f86', '#bfe0dc'], episch: ['#7d4a9c', '#e0c8ee'], legendaer: ['#c98a1e', '#ffe39a'] };
const FUNKEN: Record<string, string> = { hexe: '#a45ad0', koenigin: '#a45ad0', frosch: '#7fd05a', holle: '#ffd75a', sterntaler: '#fff0a0', rumpelstilzchen: '#ffcf4a', dornroeschen: '#ff9ab4', wolf: '#c8c0b8' };
const WEITE = 5.05, BREIT = 4.8, TIEF = 7.6, KB = 1.32, KH = 1.8;
const feder = (t: number) => t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 9.5), sanft = (t: number) => t * t * (3 - 2 * t);
type Lauf = { t: number; d: number; f: (t: number) => void; ok: () => void };
/** Die eigenen Figuren (w = 0) stehen mit dem Rücken zum Kind und schauen den Gegner an. */
const blickrichtung = (w: number, dreh: number) => w ? dreh : Math.PI - dreh;
interface Lose { g: THREE.Group; f: THREE.Group; id: string; rang: number; auf: boolean; liegt: boolean; schein: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; ort: THREE.Vector3; t: number }
/** Größe des Lichts unter einer Karte, nach Seltenheit. */
const SCHEIN = [2.7, 3.7, 4.6, 5.8];
/** Größe und Abstand der Karten auf der Wiese. Im Schweben neigen sie sich zur Kamera. */ const GROSS = 1.45, ABSTAND = 2.9, NEIGE = .86;
export type Buehne = 'tisch' | 'buch' | 'fest' | 'start';
/** Ein kleines Banner auf der Buchseite. Es zeigt Farbe und Wappen dessen, der vorn liegt. */
interface Banner { g: THREE.Group; tuch: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; wer: 0 | 1 | null; hoch: number; licht: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] }
interface Karte3 { g: THREE.Group; figur: THREE.Group; id: string; wach: boolean; w: number; seite: number; /** Ist gerade in ihrer Szene. */ spielt: boolean; ruhe: Ruhe; tot: boolean }

function leinwand(b: number, h: number, malen: (c: CanvasRenderingContext2D) => void) { const f = document.createElement('canvas'); f.width = b; f.height = h; malen(f.getContext('2d')!); const t = new THREE.CanvasTexture(f); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const rund = (c: CanvasRenderingContext2D, x: number, y: number, b: number, h: number, r: number) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + b, y, x + b, y + h, r); c.arcTo(x + b, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + b, y, r); c.closePath(); };
const vorn: Record<string, THREE.Texture> = {}, hinten: Record<string, THREE.Texture> = {};
function vorderseite(id: string, gold: boolean) {
  return vorn[id + gold] ??= leinwand(264, 360, c => { const k = K[id], [dunkel, hell] = TON[k.stufe]; c.fillStyle = gold ? '#f0c040' : dunkel; rund(c, 0, 0, 264, 360, 24); c.fill(); const v = c.createRadialGradient(132, 160, 20, 132, 180, 210); v.addColorStop(0, '#fffaf0'); v.addColorStop(1, hell); c.fillStyle = v; rund(c, 12, 12, 240, 336, 16); c.fill();
    c.strokeStyle = dunkel; c.lineWidth = 3; c.beginPath(); c.arc(132, 160, 92, 0, 7); c.stroke(); c.beginPath(); c.arc(132, 160, 84, 0, 7); c.stroke(); c.fillStyle = dunkel; rund(c, 12, 286, 240, 62, 14); c.fill(); c.fillStyle = '#fffaf0'; c.textAlign = 'center'; c.textBaseline = 'middle'; let g = 34; do { c.font = `700 ${g}px Andika, sans-serif`; } while (c.measureText(k.name).width > 222 && --g > 14); c.fillText(k.name, 132, 318); });
}
export function rueckseite(stufe: Stufe | 'gegner') {
  return hinten[stufe] ??= leinwand(264, 360, c => { const d = stufe === 'gegner' ? '#7a3216' : stufe === 'gewoehnlich' ? '#8a2f2a' : TON[stufe][0]; c.fillStyle = '#c9a04c'; rund(c, 0, 0, 264, 360, 24); c.fill(); c.fillStyle = d; rund(c, 10, 10, 244, 340, 17); c.fill(); c.strokeStyle = '#f0c65a'; c.lineWidth = 4; rund(c, 24, 24, 216, 312, 12); c.stroke(); c.translate(132, 180); for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.ellipse(0, -52, 17, 42, 0, 0, 7); c.stroke(); } c.fillStyle = '#f0c65a'; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.fill(); });
}
let rahmenBild: THREE.Texture | null = null; /** Leuchtender Rand um eine Kartenreihe. */ const rahmenlicht = () => rahmenBild ??= leinwand(256, 128, c => { c.shadowColor = '#fff'; c.shadowBlur = 14; c.strokeStyle = '#fff'; c.lineWidth = 7; rund(c, 12, 12, 232, 104, 12); c.stroke(); c.stroke(); });
const wimpelTuch = (zeichen: string, farbe: string) => { const t = leinwand(180, 124, c => { c.fillStyle = farbe; c.beginPath(); c.moveTo(0, 14); c.lineTo(178, 0); c.lineTo(178, 124); c.lineTo(0, 110); c.lineTo(34, 62); c.closePath(); c.fill(); c.strokeStyle = '#ffe49a'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#fff6df'; c.beginPath(); c.arc(112, 62, 44, 0, 7); c.fill(); }); const i = new Image(); i.onload = () => { (t.image as HTMLCanvasElement).getContext('2d')!.drawImage(i, 74, 24, 76, 76); t.needsUpdate = true; }; i.src = 'data:image/svg+xml,' + encodeURIComponent(zeichen.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ')); return t; };
const kartenForm = (() => { const s = new THREE.Shape(), b = KB / 2, h = KH / 2, r = .12; s.moveTo(-b + r, -h); s.lineTo(b - r, -h); s.quadraticCurveTo(b, -h, b, -h + r); s.lineTo(b, h - r); s.quadraticCurveTo(b, h, b - r, h); s.lineTo(-b + r, h); s.quadraticCurveTo(-b, h, -b, h - r); s.lineTo(-b, -h + r); s.quadraticCurveTo(-b, -h, -b + r, -h); const g = new THREE.ShapeGeometry(s, 4), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / KB + .5, p.getY(i) / KH + .5); return g.rotateX(-Math.PI / 2); })();
const kartenRueck = kartenForm.clone().rotateZ(Math.PI);

/** Berührt die Figur den Rand des Ausschnitts, den eine Karte zeigt? Links und rechts fällt je ein Achtel weg, unten steht der Name. */
function passt(z: CanvasRenderingContext2D) { const b = z.getImageData(0, 0, 300, 300).data, frei = (x: number, y: number) => { const i = (y * 300 + x) * 4; return Math.abs(b[i] - b[0]) + Math.abs(b[i + 1] - b[1]) + Math.abs(b[i + 2] - b[2]) < 24; }; for (let i = 0; i < 300; i += 2) if (!frei(i, 9) || !frei(42, i) || !frei(258, i) || !frei(i, 247)) return false; return true; }
export class Tisch {
  szene = new THREE.Scene(); kamera = new THREE.PerspectiveCamera(32, 1, .1, 80); ruhig = false; pause = false;
  private brett = new THREE.Group(); private packs = new THREE.Group(); private karten = new Map<number, Karte3>(); private laeufe: Lauf[] = []; private uhr = performance.now(); private seitenStoff: THREE.MeshBasicMaterial[] = []; kulisse: Kulisse;
  private punkte: THREE.Points; private teil: { p: THREE.Vector3; v: THREE.Vector3; l: number; g: number }[] = []; private naechster = 0; private wackel = 0; private ort = new THREE.Vector3(); private ziel = new THREE.Vector3(); beiBild: () => void = () => {}; private strahl = new THREE.Raycaster(); private lang = 0; private takte = 0; private art: Buehne = 'tisch'; private lichter: THREE.Light[] = []; private banner: Banner[] = []; private tuecher: THREE.Texture[] = []; private fahnenzeit = 0;
  constructor(public r: THREE.WebGLRenderer) {
    const s = this.szene; const h = new THREE.HemisphereLight('#fff2e4', '#9a8a78', 2.2), l = new THREE.DirectionalLight('#ffe0ae', 2.3); s.add(this.kulisse = new Kulisse(s), h, l); l.position.set(-5, 9, 6); this.lichter = [h, l];
    u.uPapier.value = 0; u.uRand.value = 0; for (const w of u.uWellen.value) w.set(0, 0, 900); // alles bunt
    // Das aufgeschlagene Buch: Ledereinband und drei Seiten
    const leder = new THREE.Mesh(new THREE.BoxGeometry(WEITE * 3 + .5, .22, TIEF + .6), new THREE.MeshLambertMaterial({ color: '#7a2a25' })); leder.position.y = -.24; const rand = new THREE.Mesh(new THREE.BoxGeometry(WEITE * 3 + .62, .06, TIEF + .72), new THREE.MeshLambertMaterial({ color: '#c9a04c' })); rand.position.y = -.33; this.brett.add(leder, rand);
    SEITEN.forEach((_, i) => { const t = leinwand(480, 840, c => { const v = c.createRadialGradient(240, 420, 60, 240, 420, 520); v.addColorStop(0, '#fdf4dd'); v.addColorStop(.7, '#f4e2b8'); v.addColorStop(1, '#d3b478'); c.fillStyle = v; c.fillRect(0, 0, 480, 840); c.strokeStyle = '#b98526'; c.lineWidth = 5; rund(c, 14, 14, 452, 812, 18); c.stroke(); c.lineWidth = 2; rund(c, 24, 24, 432, 792, 12); c.stroke(); c.save(); rund(c, 34, 330, 412, 190, 16); c.clip(); c.globalAlpha = .62; buchbild(c, ['rotkaeppchen', 'lebkuchenhaus', 'schloss'][i], 34, 320, 412, 212); c.restore(); for (const [y, f] of [[133, LAGERFARBE.er], [536, LAGERFARBE.du]] as const) { c.fillStyle = f + '20'; c.strokeStyle = f; c.lineWidth = 6; rund(c, 15, y - 9, 450, 198, 18); c.fill(); c.stroke(); for (let j = 0; j < 3; j++) { c.setLineDash([8, 7]); c.strokeStyle = f + '99'; c.lineWidth = 3; rund(c, 22 + j * 147, y, 142, 180, 14); c.stroke(); } c.setLineDash([]); } });
      const m = new THREE.MeshBasicMaterial({ map: t }), p = new THREE.Mesh(new THREE.PlaneGeometry(BREIT, TIEF).rotateX(-Math.PI / 2), m); p.position.set((i - 1) * WEITE, -.12, 0); this.seitenStoff.push(m); this.brett.add(p);
      const b = new THREE.Group(), mast = new THREE.Mesh(new THREE.CylinderGeometry(.028, .034, 1.15, 8).translate(0, .575, 0), new THREE.MeshLambertMaterial({ color: '#8a5a34' })), knauf = new THREE.Mesh(new THREE.SphereGeometry(.065, 12, 9).translate(0, 1.17, 0), new THREE.MeshLambertMaterial({ color: '#f0c65a', emissive: '#5a3c08' })), tuch = new THREE.Mesh(new THREE.PlaneGeometry(.72, .5, 10, 1).translate(-.37, .86, 0), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true })); b.add(mast, knauf, tuch); b.position.set((i - 1) * WEITE + BREIT / 2 - .2, -.1, .22); b.visible = false; this.brett.add(b);
      const licht = [1.9, -1.75].map((z, w) => { const e = new THREE.Mesh(new THREE.PlaneGeometry(BREIT + .1, 2.35).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: w ? '#e8803a' : '#3aa0dc', map: rahmenlicht(), transparent: true, opacity: 0, depthWrite: false })); e.position.set((i - 1) * WEITE, -.1, z); this.brett.add(e); return e; }); this.banner.push({ g: b, tuch, wer: null, hoch: 0, licht }); });
    this.brett.add(new THREE.Mesh(ranken(WEITE * 1.5 + .2, TIEF / 2 + .24), stoff(true))); s.add(this.brett, this.packs); this.packs.visible = false;
    const n = 620, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (let i = 0; i < n; i++) this.teil.push({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), l: 0, g: 0 });
    this.punkte = new THREE.Points(g, new THREE.PointsMaterial({ map: rundTextur(), size: .34, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.punkte.frustumCulled = false; s.add(this.punkte);
    r.setAnimationLoop(() => this.bild());
  }
  /** Passt den Bildausschnitt an: unten bleibt Platz für die Handkarten, oben für die Leiste. */
  groesse(oben = 60, unten = 200) {
    const b = innerWidth, h = innerHeight, k = this.kamera; this.r.setSize(b, h, false); k.aspect = b / h; k.clearViewOffset(); if (this.art === 'start') { const f = Math.max(1, 1.42 / k.aspect); k.position.set(0, 8.6 * f, 20 * f); k.lookAt(0, -.6, -4); k.updateProjectionMatrix(); k.updateMatrixWorld(); this.ort.copy(k.position); return; }
    const pack = this.art === 'buch', fest = this.art === 'fest', x = pack ? 4.5 : fest ? 5.4 : WEITE * 1.5 + .25, z = pack ? 2.5 : fest ? 2.3 : TIEF / 2 + .3, frei = Math.max(120, h - oben - unten), ecken = [[-x, 0, z], [x, 0, z], [-x, fest ? 3.4 : 1.2, fest ? -2 : -z], [x, fest ? 3.4 : 1.2, fest ? -2 : -z]].map(e => new THREE.Vector3(...e as [number, number, number])); let o = 0, w = 0;
    for (let d = 8; d < 60; d += .3) { k.position.set(0, d * .625, d * .78); k.lookAt(0, 0, 0); k.updateMatrixWorld(); k.updateProjectionMatrix(); const p = ecken.map(e => e.clone().project(k)); o = Math.max(...p.map(q => q.y)); w = Math.min(...p.map(q => q.y)); if (Math.max(...p.map(q => Math.abs(q.x))) < .985 && (o - w) / 2 * h < frei) break; }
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
    const z = this.platzVon(w, seite, i), g = this.kartenBrett(id, gold, rueckseite(w ? 'gegner' : K[id].stufe)), f = figurHolen(id), von = new THREE.Vector3(w ? 0 : z.x * .4, w ? 5 : 3.2, w ? -9 : 8); this.brett.add(g); const k: Karte3 = { g, figur: f, id, wach: false, w, seite, spielt: true, ruhe: ruheNeu(), tot: false }; this.karten.set(nr, k); const zopf = (f.userData.figur as Figur).userData.zopf as { vorn: number } | undefined; if (zopf) zopf.vorn = w ? -1 : 1; f.position.y = .03; f.visible = false; g.add(f); f.rotation.y = blickrichtung(w, f.userData.dreh); if (id === 'dornroeschen') schlaeft(f.userData.figur, true);
    await this.lauf(.55, t => { const q = sanft(t); g.position.lerpVectors(von, z, q); g.position.y += Math.sin(q * Math.PI) * 1.3; g.rotation.z = (1 - q) * Math.PI * (w ? 1 : .35); }); g.rotation.z = 0; g.position.copy(z);
    this.funken(z, FUNKEN[id] ?? TON[K[id].stufe][1], K[id].stufe === 'legendaer' ? 60 : 24); await this.aufklappen(f, id); if (id === 'riese') this.wackel = .5; k.spielt = false;
  }
  /** Die Szene einer Karte: Die Kamera rückt heran, alle anderen Figuren schauen zu. Ein Tipp auf den Tisch spult vor. */
  async auftritt(nr: number) {
    const k = this.karten.get(nr); if (!k) return; if (this.ruhig) { (k.figur.userData.figur as Figur).jubel = 1; return; } k.spielt = true; const p = k.g.position.clone(), andere = [...this.karten.values()].filter(a => a !== k); for (const a of andere) (a.figur.userData.figur as Figur).blickZiel = p.clone().setY(1); if (k.id !== 'hase' && k.id !== 'igel') this.nah = { p: p.clone().setY(.8), s: .2 };
    try { await auftreten({ eltern: this.brett, lauf: (d, f) => this.lauf(d, f), funken: (q, f, n, a, w) => this.funken(q, f, n, a, w), ruettel: s => { this.wackel = Math.max(this.wackel, s); }, gegenueber: () => [...this.karten.values()].filter(a => a.w !== k.w && a.seite === k.seite && !a.spielt).map(a => a.figur), tot: () => k.tot }, k.g, k.figur, k.w); } finally { k.spielt = false; this.nah = null; this.eilig = false; for (const a of andere) (a.figur.userData.figur as Figur).blickZiel = null; }
  }
  /** Vorspulen, solange eine Szene läuft. */ eilig = false; private nah: { p: THREE.Vector3; s: number } | null = null; private naehe = 0; private nahPunkt = new THREE.Vector3(); get szeneLaeuft() { return [...this.karten.values()].some(k => k.spielt); }
  private async aufklappen(f: THREE.Group, id: string) { f.visible = true; const q = f.userData.figur as Figur; await this.lauf(.75, t => { const e = feder(t); f.rotation.x = -(1 - e) * 1.5; f.scale.set(.6 + .4 * Math.min(1, t * 3), Math.max(.02, e), 1); }); f.scale.setScalar(1); f.rotation.x = 0; if (id !== 'dornroeschen') q.jubel = 1.1; }
  /** Besondere Augenblicke, nachdem die Karte liegt. */
  async wirkung(id: string, w: number, seite: number, nr: number) {
    const z = this.platzVon(w, seite, 1), k = this.karten.get(nr), da = k?.g.position.clone() ?? z;
    if (id === 'holle') { this.funken(z, '#ffd75a', 80, 'regen', 1.9); await this.lauf(.9, () => {}); } else if (id === 'sterntaler') { for (const s of [0, 1, 2]) if (s !== seite) this.funken(this.platzVon(w, s, 1), '#fff0a0', 45, 'regen', 1.8); await this.lauf(.9, () => {}); }
    else if (id === 'hexe') { this.funken(this.platzVon(1 - w, seite, 1), '#a45ad0', 50, 'auf', 1.5); await this.lauf(.6, () => {}); } else if (id === 'rumpelstilzchen') { this.funken(z, '#ffcf4a', 80, 'auf', 1.9); await this.lauf(.7, () => {}); } else if (id === 'grossmutter' || id === 'taube') { this.funken(da, '#ffd0b0', 20); }
  }
  /** Froschkönig und Dornröschen verwandeln sich, wenn ihre Zeit gekommen ist. */
  async verwandeln(st: Stand) {
    for (const [w, s] of st.s.entries()) for (const l of s.tisch) for (const g of l) { const k = this.karten.get(g.nr); if (!k || k.wach || !verwandelt(st, g)) continue; k.wach = k.spielt = true; this.funken(k.g.position, FUNKEN[g.id], 70, 'auf', .7);
      if (g.id === 'frosch') { const alt = k.figur; await this.lauf(.3, t => alt.scale.setScalar(1 - t * .95)); figurZurueck(alt); k.figur = figurHolen('prinz'); k.figur.position.y = .03; k.figur.rotation.y = blickrichtung(w, .15); k.g.add(k.figur); await this.aufklappen(k.figur, 'prinz'); } else { const f = k.figur.userData.figur as Figur; schlaeft(f, false); f.jubel = 1.6; await this.lauf(.8, () => {}); } k.spielt = this.eilig = false; }
  }
  jubeln(w: number, seiten: number[]) { for (const [, k] of this.karten) { const p = k.g.position, s = Math.round(p.x / WEITE) + 1; if (seiten.includes(s) && (p.z < 0 ? 1 : 0) === w) (k.figur.userData.figur as Figur).jubel = 4; } }
  hervorheben(l: number[] | null) { this.seitenStoff.forEach((m, i) => m.color.set(!l ? '#ffffff' : l.includes(i) ? '#fff8d8' : '#a89a88')); }
  leeren() { this.nah = null; for (const [, k] of this.karten) { k.tot = true; (k.figur.userData.figur as Figur).blickZiel = null; figurZurueck(k.figur); k.g.removeFromParent(); for (const m of k.g.children) ((m as THREE.Mesh).material as THREE.Material)?.dispose(); } this.karten.clear(); this.hervorheben(null); }
  /** Was wurde angetippt? Eine Karte auf dem Tisch oder eine Buchseite. */
  treffer(x: number, y: number): { nr?: number; seite?: number } { const v = new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); this.strahl.setFromCamera(v, this.kamera); const e = this.strahl.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -.3), new THREE.Vector3()); if (!e || Math.abs(e.z) > TIEF / 2 + .3) return {}; const seite = Math.round(e.x / WEITE) + 1; if (seite < 0 || seite > 2) return {}; for (const [nr, k] of this.karten) if (Math.abs(k.g.position.x - e.x) < .72 && Math.abs(k.g.position.z - e.z) < 1.15) return { nr, seite }; return { seite }; }
  idVon = (nr: number) => this.karten.get(nr)?.id;

  // ---------- Wunderbuch ----------
  private buch: Wunderbuch | null = null; private dunkel = 0; private lose: Lose[] = [];
  /** Wechselt den Schauplatz: Spieltisch, Lichtung mit Wunderbuch, Fest vor dem Schloss oder der weite Blick der Startseite. */
  buehne(art: Buehne, kleid = 0) { this.art = art; this.nah = null; this.naehe = 0; this.festEnde(); this.packBuehne(art === 'buch'); if (art === 'buch') this.buch!.kleid(kleid); this.brett.visible = art === 'tisch'; this.kulisse.kranz.visible = art !== 'tisch'; this.lichter[0].intensity = 2.2; this.lichter[1].intensity = 2.3; }
  gegner(zeichen: string) { this.tuecher = [wimpelTuch(WAPPEN.du, LAGERFARBE.du), wimpelTuch(zeichen, LAGERFARBE.er)]; for (const b of this.banner) { b.wer = null; b.hoch = 0; b.g.visible = false; for (const l of b.licht) l.material.opacity = 0; } }
  /** Wer führt auf dieser Seite? Sein Banner steigt auf, und seine Kartenreihe leuchtet. */
  fuehrung(i: number, wer: 0 | 1 | null) { this.banner[i].wer = wer; }
  private zeigt: (0 | 1 | null)[] = [null, null, null];
  private bannerSchritt(dt: number) { this.fahnenzeit += dt; this.banner.forEach((b, i) => { const soll = b.wer !== null && this.zeigt[i] === b.wer ? 1 : 0; b.hoch += (soll - b.hoch) * Math.min(1, dt * 7); if (b.hoch < .04 && this.zeigt[i] !== b.wer) { this.zeigt[i] = b.wer; if (b.wer !== null && this.tuecher[b.wer]) { b.tuch.material.map = this.tuecher[b.wer]; b.tuch.material.needsUpdate = true; } } b.g.visible = b.hoch > .03; b.g.scale.set(1, Math.max(.01, b.hoch), 1); const p = b.tuch.geometry.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, Math.sin(this.fahnenzeit * 3.4 + p.getX(j) * 7) * .05 * -p.getX(j)); p.needsUpdate = true; b.licht.forEach((l, w) => { l.material.opacity += ((this.zeigt[i] === w ? .85 : 0) - l.material.opacity) * Math.min(1, dt * 5); }); }); }
  /** Die Kamera beugt sich über eine Buchseite. */
  blick(i: number | null) { this.nah = i === null ? null : { p: new THREE.Vector3((i - 1) * WEITE, .3, .4), s: .3 }; }
  // ---------- Fest ----------
  private feier: ReturnType<typeof festplatz> | null = null; private festleute: THREE.Group[] = [];
  private festEnde() { for (const f of this.festleute) { (f.userData.figur as Figur).blickZiel = null; figurZurueck(f); } this.festleute = []; this.feier?.removeFromParent(); this.feier?.weg(); this.feier = null; }
  /** Sieg: Die stärksten eigenen Figuren feiern am Festbaum. Niederlage: Alle wärmen sich am Feuer, auch der Gegner. */
  fest(sieg: boolean, deck: string[], gegner: string) {
    this.kulisse.dunkel(sieg ? 0 : .5); this.lichter[0].intensity = sieg ? 2.2 : 1.35; this.lichter[1].intensity = sieg ? 2.3 : .9; this.szene.add(this.feier = festplatz(sieg)); const l = [...deck].filter(id => id !== gegner && id !== 'pyramide').sort((a, b) => RANG.indexOf(K[b].stufe) - RANG.indexOf(K[a].stufe) || K[b].kraft - K[a].kraft).slice(0, 6); if (!sieg) l.splice(3, 0, gegner);
    l.forEach((id, i) => { const f = figurHolen(id), n = i - (l.length - 1) / 2, a = n / l.length * 2; f.position.set(n * (sieg ? 1.75 : 1.6) + (sieg ? Math.sign(n) * .25 : 0), -.3, sieg ? Math.abs(a) * 1.3 - .2 : Math.abs(a) * 1.9 - 1.5); f.rotation.y = sieg ? -n * .1 + ((f.userData.dreh as number) > .2 ? (n > 0 ? -.7 : .7) : 0) : -n * .32; f.scale.setScalar(1.35); this.szene.add(f); this.festleute.push(f); f.userData.takt = i * .37; });
  }
  private festSchritt(dt: number) { this.feier!.schritt(dt); const sieg = this.feier!.sieg; for (const f of this.festleute) { const q = f.userData.figur as Figur; f.userData.takt -= dt; if (f.userData.takt < 0) { f.userData.takt = sieg ? 2.2 + Math.random() * 1.6 : 6 + Math.random() * 5; if (sieg) q.jubel = 1.3; else q.redet = 1.2; } q.aktualisieren(dt); } if (sieg && Math.random() < dt * 1.1) { const p = new THREE.Vector3((Math.random() - .5) * 12, 3.4 + Math.random() * 1.6, -4.5), farbe = ['#ffd75a', '#ff8fb0', '#8fd0ff', '#c0f08a', '#d9a4ff'][Math.floor(Math.random() * 5)]; this.funken(p, farbe, 34, 'auf', .7); } }
  packBuehne(an: boolean) {
    for (const l of this.lose) { figurZurueck(l.f); l.g.removeFromParent(); l.schein.removeFromParent(); l.schein.material.dispose(); } this.lose = []; this.packt = this.eilig = false; this.packs.visible = an; this.dunkel = 0; this.kulisse.dunkel(0); if (!an) return;
    if (!this.buch) this.packs.add(this.buch = new Wunderbuch()); this.buch.herbei();
  }
  /** Ein Lichtring läuft über den Tisch. */
  private welle(p: THREE.Vector3, farbe: string, weit: number, d = .8) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), lichtStoff(wellenring(), farbe)); m.position.set(p.x, -.05, p.z); this.szene.add(m); void this.lauf(d, t => { m.scale.setScalar(.6 + (1 - (1 - t) ** 3) * weit); m.material.opacity = (1 - t) * .95; }).then(() => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); }
  private spur(farbe: string, n: number) { let rest = 0; return (t: number, dt: number) => { rest += dt * n; if (t < .97) while (rest > 1) { rest--; this.funken(this.buch!.position, farbe, 1, 'auf', .5); } }; }
  /** Anflug, Landung, Aufschlagen. Eine Karte nach der anderen steigt auf und schwebt im Bogen. Erst wenn das Buch fort ist, landen sie. Die Wucht richtet sich nach der besten Karte. */
  private packt = false;
  async packAuf(l: { id: string; gold: boolean }[]) {
    this.packt = true; const B = this.buch!, rang = Math.max(...l.map(k => RANG.indexOf(K[k.id].stufe))), F = GLANZ[RANG[rang]], O = new THREE.Vector3(0, .4, VORN); B.farbe(F); B.licht = .2 + rang * .22; this.dunkel = [0, .25, .5, .68][rang];
    { const f = B.anflug(rang), s = this.spur(F, [22, 45, 80, 120][rang]), d = 1.7 + rang * .35; let vor = 0; await this.lauf(d, t => { f(t); s(t, (t - vor) * d); vor = t; }); }
    this.wackel = [.12, .22, .4, .6][rang]; this.welle(O, F, 6 + rang * 3.5); this.funken(O, F, 24 + rang * 40, 'auf', 1.6); if (rang > 2) setTimeout(() => this.welle(O, '#fff6d0', 18, 1.1), 160);
    await this.lauf(.5 + rang * .32, B.beben(rang)); this.funken(O, F, 50 + rang * 45, 'auf', 1); this.welle(O, F, 5 + rang * 2.5); await this.lauf(1.05, B.aufschlagen(rang)); B.licht = .3 + rang * .1; const davon = B.davon();
    this.lose = l.map(({ id, gold }) => { const stufe = K[id].stufe, g = this.kartenBrett(id, gold, rueckseite(stufe)), f = figurHolen(id), schein = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), lichtStoff(stufe === 'gewoehnlich' ? rundTextur() : rad(), GLANZ[stufe])); g.rotation.z = Math.PI; g.visible = false; g.traverse(o => { o.renderOrder = 3; const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.depthTest = false; }); schein.renderOrder = 2; f.visible = false; f.position.y = .03; this.packs.add(g, schein); return { g, f, id, rang: RANG.indexOf(stufe), auf: false, liegt: false, schein, ort: new THREE.Vector3(), t: Math.random() * 6 }; });
    // Eine nach der anderen steigt senkrecht auf, neigt sich zur Kamera und schwebt an ihren Platz im Bogen. Keine berührt das Buch.
    const m = (l.length - 1) / 2, bogen = (i: number) => new THREE.Vector3((i - m) * 2.2, 1.5 - Math.abs(i - m) * .2, -1.7); this.lose.forEach((k, i) => k.ort.set((i - m) * ABSTAND, .05, .35));
    await Promise.all(this.lose.map(async (k, i) => { await this.lauf(.02 + i * .55, () => {}); k.g.visible = true; const r = k.rang, z = bogen(i); this.funken(O, GLANZ[RANG[r]], 8 + r * 14, 'auf', .4);
      await this.lauf([1.15, 1.25, 1.5, 1.8][r], t => { const hoch = sanft(Math.min(1, t / .62)), zur = sanft(Math.max(0, (t - .3) / .7)); k.g.position.set(z.x * zur, .6 + (z.y - .6) * hoch + Math.sin(hoch * Math.PI) * .7, VORN + (z.z - VORN) * zur); k.g.rotation.set(NEIGE * sanft(Math.min(1, t / .5)), 0, Math.PI); k.g.scale.setScalar(.25 + .95 * sanft(Math.min(1, t / .6))); }); if (r) this.funken(k.g.position, GLANZ[RANG[r]], r * 14, 'auf', .7); }));
    // Kurz schweben lassen, dabei klappt das Buch zu und fliegt fort. Erst danach ist die Wiese frei.
    const t0 = this.lose.map(k => k.g.position.clone()), wiegen = (s: number) => this.lose.forEach((k, i) => { k.g.position.y = t0[i].y + Math.sin(s * 2.2 + i * .9) * .07; }); let zeit = 0; await this.lauf(.9, t => wiegen(zeit = t * .9)); await this.lauf(2.6, t => { davon(t); wiegen(zeit + t * 2.6); }); this.dunkel *= .7;
    await Promise.all(this.lose.map(async (k, i) => { await this.lauf(.02 + i * .22, () => {}); const r = k.rang, von = k.g.position.clone(); await this.lauf(.8 + r * .1, t => { const q = sanft(t), ab = r > 1 ? t ** 2.2 : q; k.g.position.set(von.x + (k.ort.x - von.x) * q + (r ? 0 : Math.sin(t * 9) * .12 * (1 - t)), von.y + (k.ort.y - von.y) * ab, von.z + (k.ort.z - von.z) * q); k.g.rotation.set(NEIGE * (1 - q), 0, Math.PI); k.g.scale.setScalar(1.2 + (GROSS - 1.2) * q); });
      k.g.position.copy(k.ort); k.g.rotation.set(0, 0, Math.PI); k.liegt = true; k.g.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.depthTest = true; }); if (r) { this.welle(k.ort, GLANZ[RANG[r]], 2.4 + r * 1.6); this.funken(k.ort, GLANZ[RANG[r]], r * 14, 'auf', .9); } this.wackel = Math.max(this.wackel, [0, .06, .2, .34][r]); })); this.packt = this.eilig = false;
  }
  /** Umdrehen: gewöhnlich mit leichtem Schwung, episch und legendär schwer, mit Drehung, Licht und Einschlag. */
  async aufdecken(i: number) {
    const k = this.lose[i]; if (!k || k.auf || !k.liegt) return; k.auf = true; const r = k.rang, F = GLANZ[RANG[r]], hoch = [1, 1.3, 1.8, 2.2][r], um = [.5, .5, 1.5, 2.5][r], vorher = this.dunkel; if (r > 1) this.dunkel = [0, 0, .6, .8][r]; if (r === 3) { this.funken(k.ort, F, 60, 'auf', .5); this.welle(k.ort, F, 5); }
    await this.lauf([.42, .6, 1.25, 2.1][r], t => { const q = sanft(Math.min(1, t / (r > 1 ? .8 : 1))), fall = r > 1 ? Math.max(0, (t - .84) / .16) ** 2 : 0, h = r > 1 ? sanft(Math.min(1, t / .5)) * (1 - fall) : Math.sin(t * Math.PI); k.g.position.set(k.ort.x * (1 - h * [0, 0, .2, .4][r]), .05 + h * hoch, k.ort.z + h * r * .2); k.g.rotation.z = Math.PI * (1 - q * um * 2); k.g.rotation.y = r > 1 ? Math.sin(t * 40) * .03 * (1 - fall) : 0; k.g.scale.setScalar(GROSS + h * r * .06); k.schein.scale.setScalar(SCHEIN[r] * (1 + h * .5)); if (r > 1 && Math.random() < .5) this.funken(k.g.position, F, r, 'auf', .5); });
    k.g.rotation.set(0, 0, 0); k.g.position.copy(k.ort); k.g.add(k.f); this.funken(k.ort, F, [18, 45, 90, 170][r], 'auf', .8); if (r) this.welle(k.ort, F, 2.5 + r * 2.8); this.wackel = [0, .05, .3, .6][r]; if (r === 3) this.funken(k.ort, '#ffe39a', 110, 'regen', 2.4); await this.aufklappen(k.f, k.id); (k.f.userData.figur as Figur).jubel = 2 + r * .5; this.dunkel = Math.min(vorher, .35);
  }
  packPunkt(i: number) { const k = this.lose[i]; return this.punkt(k.ort.x, 0, k.ort.z + KH * GROSS / 2 + .18); }
  packTreffer(x: number, y: number) { const v = new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); this.strahl.setFromCamera(v, this.kamera); const e = this.strahl.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -.4), new THREE.Vector3()); return e ? this.lose.findIndex(k => Math.abs(k.g.position.x - e.x) < 1.25 && Math.abs(k.g.position.z - e.z) < 1.9) : -1; }

  /** Malt alle Figuren einmal für die flachen Karten. */
  async portraets(fortschritt: (v: number) => void): Promise<Record<string, HTMLCanvasElement>> {
    const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(24, 1, .1, 30), l: Record<string, HTMLCanvasElement> = {}, h = new THREE.DirectionalLight('#ffe2b0', 2.4); h.position.set(-2, 3, 4); s.add(new THREE.HemisphereLight('#ffffff', '#c4a66c', 2.3), h); this.pause = true; const dpr = this.r.getPixelRatio(); this.r.setPixelRatio(1); this.r.setSize(300, 300, false);
    for (const [i, x] of KARTEN.entries()) { const f = figurHolen(x.id), q = f.userData.hoch as number; f.rotation.y = .3; (f.userData.figur as Figur).aktualisieren(.02); s.add(f); s.background = new THREE.Color(TON[x.stufe][1]); let d = Math.max(1.05, q) * 1.2; const c = document.createElement('canvas'), z = c.getContext('2d', { willReadFrequently: true })!, schatten = (f.userData.figur as Figur).children[0]; c.width = c.height = 300; for (let n = 0; n < 14; n++) { k.position.set(0, d * .55, d / Math.tan(.2094) / 2 + .6); k.lookAt(0, q * .5 - d * .06, 0); k.updateMatrixWorld(); u.uKam.value.copy(k.matrixWorld); schatten.visible = false; this.r.render(s, k); z.drawImage(this.r.domElement, 0, 0); if (passt(z)) break; d *= 1.06; } schatten.visible = true; this.r.render(s, k); z.drawImage(this.r.domElement, 0, 0); l[x.id] = c; s.remove(f); figurZurueck(f); fortschritt((i + 1) / KARTEN.length); if (i % 3 === 2) await new Promise(ok => setTimeout(ok)); }
    this.r.setPixelRatio(dpr); this.pause = false; return l;
  }
  /** Eine Figur ganz und ohne Hintergrund, eng beschnitten. Aus zwei Bildern vor Schwarz und Weiß ergibt sich, was durchsichtig ist. */
  freigestellt(id: string): HTMLCanvasElement {
    const N = 760, s = new THREE.Scene(), k = new THREE.PerspectiveCamera(24, 1, .1, 40), h = new THREE.DirectionalLight('#ffe2b0', 2.4), f = figurHolen(id), q = f.userData.hoch as number, dpr = this.r.getPixelRatio(); h.position.set(-2, 3, 4); s.add(new THREE.HemisphereLight('#ffffff', '#c4a66c', 2.3), h, f); f.rotation.y = .3; (f.userData.figur as Figur).aktualisieren(.02); (f.userData.figur as Figur).children[0].visible = false; this.pause = true; this.r.setPixelRatio(1); this.r.setSize(N, N, false);
    const d = q * 2.3; k.position.set(0, d * .5, d / Math.tan(.2094) / 2); k.lookAt(0, q * .55, 0); k.updateMatrixWorld(); u.uKam.value.copy(k.matrixWorld); const [dunkel, hell] = ['#000000', '#ffffff'].map(c => { s.background = new THREE.Color(c); this.r.render(s, k); const e = document.createElement('canvas'); e.width = e.height = N; const g = e.getContext('2d', { willReadFrequently: true })!; g.drawImage(this.r.domElement, 0, 0); return g.getImageData(0, 0, N, N); });
    let x0 = N, x1 = 0, y0 = N, y1 = 0; const p = dunkel.data, w = hell.data; for (let i = 0; i < p.length; i += 4) { const a = 255 - Math.max(0, Math.min(255, w[i + 1] - p[i + 1])); p[i + 3] = a; if (a > 12) { const x = i / 4 % N, y = Math.floor(i / 4 / N); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (a < 255) for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, p[i + j] * 255 / a); } }
    const c = document.createElement('canvas'); c.width = x1 - x0 + 9; c.height = y1 - y0 + 9; c.getContext('2d')!.putImageData(dunkel, 4 - x0, 4 - y0); (f.userData.figur as Figur).children[0].visible = true; figurZurueck(f); this.r.setPixelRatio(dpr); this.pause = false; return c;
  }
  private bild() {
    const jetzt = performance.now(), dt = Math.min(.05, (jetzt - this.uhr) / 1000); this.uhr = jetzt; if (this.pause || document.hidden) return;
    // Wird das Gerät langsam, zeichnet das Spiel mit weniger Bildpunkten.
    if (dt > .034) this.lang++; if (++this.takte === 120) { if (this.lang > 70 && this.r.getPixelRatio() > 1) { this.r.setPixelRatio(Math.max(1, this.r.getPixelRatio() - .3)); this.r.setSize(innerWidth, innerHeight, false); } this.takte = this.lang = 0; }
    this.schritt(dt); this.r.render(this.szene, this.kamera); this.beiBild();
  }
  /** Verdeckte Karten verraten sich: Seltene schimmern, epische schweben und zittern, legendäre strahlen. */
  private buehneSchritt(dt: number) {
    this.buch?.schritt(dt); this.kulisse.dunkel(this.dunkel);
    for (const k of this.lose) { k.t += dt; const r = k.rang, s = k.schein; const n = k.auf || k.liegt ? 0 : k.g.rotation.x, dreh = k.t * [0, .2, .4, .6][r]; s.position.set(k.g.position.x, n ? k.g.position.y - Math.cos(n) * .12 : -.1, k.g.position.z - Math.sin(n) * .12); s.rotation.set(n, 0, 0); s.rotateY(dreh); s.material.opacity += ((k.g.visible ? [.16, .55, .85, 1][r] * (k.auf ? .75 : 1) * (1 + Math.sin(k.t * (2 + r)) * .15) : 0) - s.material.opacity) * Math.min(1, dt * 6);
      if (k.liegt && !k.auf) { s.scale.setScalar(SCHEIN[r] * (1 + Math.sin(k.t * 2.2) * .05 * r)); if (!this.ruhig) { k.g.position.y = k.ort.y + (r > 1 ? .16 * (r - 1) + Math.sin(k.t * 2) * .07 * r : 0); k.g.rotation.y = r > 1 ? Math.sin(k.t * 31) * .008 * (Math.sin(k.t * 1.3) > .3 ? r : 0) : 0; if (r > 1 && Math.random() < dt * r * 3) this.funken(k.g.position, GLANZ[RANG[r]], 1, 'auf', .8); } } else if (!k.liegt) s.scale.setScalar(SCHEIN[r] * .7); if (k.auf) (k.f.userData.figur as Figur).aktualisieren(dt); }
  }
  schritt(dt: number) {
    u.uZeit.value += dt; if (this.eilig && !this.szeneLaeuft && !this.packt) this.eilig = false; const dl = this.eilig ? dt * 5 : dt; for (const l of [...this.laeufe]) { l.t += dl; l.f(Math.min(1, l.t / l.d)); if (l.t >= l.d) { this.laeufe.splice(this.laeufe.indexOf(l), 1); l.ok(); } }
    for (const [, k] of this.karten) { if (k.figur.visible) (k.figur.userData.figur as Figur).aktualisieren(this.eilig && k.spielt ? dt * 5 : dt); if (!k.spielt && !this.ruhig) ruhen(k.figur, k.ruhe, dt, k.wach); } if (this.packs.visible) this.buehneSchritt(dl); if (this.brett.visible) this.bannerSchritt(dt); if (this.feier) this.festSchritt(dt);
    const p = this.punkte.geometry.attributes.position as THREE.BufferAttribute; this.teil.forEach((q, i) => { if (q.l <= 0) return; q.l -= dt; q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); if (q.l <= 0 || q.p.y < -.2) { q.l = 0; q.p.y = -99; } p.setXYZ(i, q.p.x, q.p.y, q.p.z); }); p.needsUpdate = true;
    this.kulisse.schritt(dt, this.ruhig); this.wackel = Math.max(0, this.wackel - dt); if (this.nah) this.nahPunkt.copy(this.nah.p); this.naehe += ((this.nah?.s ?? 0) - this.naehe) * Math.min(1, dt * 3.2); this.kamera.position.copy(this.ort).lerp(this.nahPunkt, this.naehe); if (this.wackel && !this.ruhig) this.kamera.position.y += Math.sin(this.wackel * 60) * this.wackel * .18; this.kamera.updateMatrixWorld(); u.uKam.value.copy(this.kamera.matrixWorld);
  }
}
