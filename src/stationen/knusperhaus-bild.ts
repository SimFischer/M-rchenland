// Was man bei Station 4 sieht: Steine auf den Baumstümpfen, den leuchtenden Rückweg, die Vögel mit den Krumen und die Hexe vor ihrer Tür.
import * as THREE from 'three';
import inhalt from '../inhalte/station4-knusperhaus.yaml';
import { istFertig, spiel } from '../kern/spielstand';
import { warte } from '../ui/ui';
import { taube, type Figur } from '../welt/figuren';
import { bauen, kugel } from '../welt/formen';
import type { Gegend } from '../welt/gegend';
import { KW, type Knusperwald } from '../welt/knusperwald';
import { farbMat } from '../welt/material';
import { gretel, haensel, hexe } from '../welt/grimmfiguren';
import type { Welt } from '../welt/welt';
import { Buehne3D, V } from './buehne3d';
import type { Buehne } from './station';

const { x: KX, y: KZ } = KW.kinder, { x: HX, y: HZ } = KW.haus, TZ = HZ + 3.4, { x: SX, y: SZ } = KW.stuempfe, RUF = inhalt.rufe;
export class Knusperhaus3D extends Buehne3D implements Buehne {
  private kw: Knusperwald; hans: Figur; gretel: Figur; private hexe: Figur; private voegel: Figur[]; private karten: THREE.Mesh[]; private brot: THREE.Mesh; private belegt = [0, 0, 0]; private gelegt = 0; private hexeRief = false;
  constructor(w: Welt, g: Gegend) {
    super(w, g, 'knusperhaus'); this.kw = g.gruppe.userData.wald; this.hans = g.figur(haensel(), KX - .7, KZ, .5); this.gretel = g.figur(gretel(), KX + .7, KZ, -.2); this.hexe = g.figur(hexe(), HX, TZ, 0); this.voegel = [0, 1, 2].map(i => g.figur(taube(), KX + i, KZ, 0, undefined, false)); for (const f of [this.hexe, ...this.voegel]) { f.visible = false; f.userData.starr = true; }
    this.karten = inhalt.koerbe.karten.map((_: unknown, i: number) => { const m = new THREE.Mesh(bauen([{ g: new THREE.IcosahedronGeometry(.3, 2), f: ['#e9e4da', '#d9d2c6', '#f2ede2'][i % 3], f2: '#a9a196', s: [1.15, .6, 1] }]), farbMat()); m.castShadow = true; m.visible = false; g.gruppe.add(m); return m; });
    this.brot = new THREE.Mesh(bauen([0, 1, 2, 3].map(k => ({ g: kugel(.15, 8, 6), f: '#e9b873', f2: '#b97a3c', p: [Math.cos(k * 1.6) * .16, .08, Math.sin(k * 1.6) * .16] as [number, number, number], s: [1.1, .7, 1] as [number, number, number] }))), farbMat()); this.brot.visible = false; g.gruppe.add(this.brot); this.ruhe();
  }
  private get frei() { return spiel.stand.seiten.includes(10); }
  /** So steht alles, wenn gerade nichts geschieht. */
  private ruhe() {
    const fertig = istFertig(this.id); for (const f of [this.hexe, ...this.voegel]) f.visible = false; for (const k of this.karten) k.visible = false; this.brot.visible = false; this.kw.haus.tuer.rotation.y = this.frei ? -1.9 : 0; this.kw.krumen(fertig ? 0 : 1); this.kw.licht(fertig ? 1 : 0); this.hexeRief = false;
    if (fertig) { this.hin(this.gretel, HX - 1.9, TZ + .9, .9); this.hin(this.hans, HX - 3.1, TZ + 1.5, 1.2); this.hans.visible = this.frei; KW.steine.forEach((_, i) => this.kw.stein(i, 1)); } else { this.hin(this.hans, KX - .7, KZ, .5); this.hin(this.gretel, KX + .7, KZ, -.2); KW.steine.forEach((_, i) => this.kw.stein(i, i < this.gelegt ? 1 : 0)); }
  }
  /** Hier warten die Geschwister. */
  ort() { return this.gretel.position; }
  async ansicht(n: string, panel: boolean) {
    const w = this.w, neu = n !== this.bild; this.nr++; this.bild = n; w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; this.rufeWeg(); if (neu) this.ruhe(); w.spieler.visible = n === 'erzaehlen'; let k: [THREE.Vector3, THREE.Vector3];
    if (n === 'koerbe') { const y = this.h(SX, SZ); this.belegt = [0, 0, 0]; this.hin(this.hans, SX + 4.7, SZ + 1.2, -.9); this.hin(this.gretel, SX - 4.6, SZ + .9, .8); this.kw.licht(.4); k = [V(SX, y + 4, SZ + 12.2), V(SX, y + .9, SZ + .3)]; this.insel(1, SX, SZ, 8); }
    else if (n === 'steine') { const y = this.h(-4, 14); this.kinderZu(this.gelegt, true); k = [V(6.6, this.h(5, 9.6) + 4.9, 8.9), V(-5.2, y + .1, 14.7)]; this.insel(1, 1, 11.4, 4 + this.gelegt * 2.4); this.kw.licht(.5); }
    else if (n === 'krumen') { this.kw.krumen(0); this.hin(this.hans, -4.6, 3.6, 1.9); this.hin(this.gretel, -5.6, 4.6, 1.9); const y = this.h(1, 1.6); k = [V(-4.4, y + 3.1, 8.2), V(3.6, y + 1.1, -2.4)]; this.insel(2, 0, 2, 6); }
    else if (n === 'haus') { const y = this.kw.hausBoden; this.hans.visible = this.frei; k = [V(HX - 2.6, y + 2.6, HZ + 11.4), V(HX - .4, y + 2, HZ + 1)]; }
    else if (istFertig(this.id)) { this.hans.visible = true; w.spieler.position.set(HX - .6, this.h(HX - .6, TZ + 2.6), TZ + 2.6); w.spieler.rotation.y = -2.2; const y = this.kw.hausBoden; k = [V(HX - 1.2, y + 2.1, TZ + 6.6), V(HX - 1.5, y + 1.15, TZ)]; }
    else { if (!neu) { this.hin(this.hans, KX - .7, KZ, .5); this.hin(this.gretel, KX + .7, KZ, -.2); } w.spieler.position.set(KX - 1.5, this.h(KX - 1.5, KZ + 2.2), KZ + 2.2); w.spieler.rotation.y = 2.5; const y = this.h(KX, KZ); k = [V(KX + 1.2, y + 2.2, KZ + 6), V(KX, y + 1.05, KZ)]; }
    await w.kameraFahrt(k[0], k[1], 1.5);
  }
  ende() { this.nr++; this.bild = ''; this.rufeWeg(); this.ruhe(); this.w.kameraFolgen(); this.w.spieler.visible = true; this.w.steuerbar = true; }
  redet(wer: string) { const f = { 'Hänsel': this.hans, 'Gretel': this.gretel, 'Hexe': this.hexe }[wer]; if (f) f.redet = 2.6; if (this.bild !== 'erzaehlt') return; if (wer === 'Hexe') { this.hexeRief = true; this.kw.haus.licht.emissiveIntensity = 1.6; } else if (this.hexeRief) { this.hexeRief = false; void this.packen(); } }
  nachher() { this.kw.licht(1); if (this.bild === '') this.ruhe(); }
  // ---- Steine auf den Baumstümpfen ----------------------------
  torWo(i: number) { return this.punkt(() => V(SX + (i - 1) * 3, this.h(SX, SZ) + 2.1, SZ)); }
  private lage = V(0, 0, 0);
  async karteZeigen(i: number) { const k = this.karten[i], y = this.h(SX, SZ + 2.6), a = V(SX + 4, y + 1.1, SZ + 2), e = V(SX, y + .55, SZ + 2.6); k.visible = true; k.scale.setScalar(1.35); this.lage = e; this.hans.redet = 1; await this.zeit(.8, t => { k.position.lerpVectors(a, e, t).y += Math.sin(t * pi) * 1.1; k.rotation.set(0, t * 5, t * 6.28); }); }
  torZu() { const k = this.karten.find(x => x.visible && x.position.distanceTo(this.lage) < .05); if (k) void this.zeit(.6, t => { k.rotation.z = Math.sin(t * 22) * .4 * (1 - t); }); }
  async durchTor(i: number, tor: number) { const k = this.karten[i], a = k.position.clone(), n = this.belegt[tor]++, e = V(SX + (tor - 1) * 3 + Math.cos(n * 2.1 + 2.4) * .3, this.h(SX, SZ) + .88 + (n > 2 ? .22 : 0), SZ + Math.sin(n * 2.1 + 2.4) * .3); await this.zeit(.9, t => { k.position.lerpVectors(a, e, t).y += Math.sin(t * pi) * 1.8; k.rotation.set(t * 6.28, n, 0); k.scale.setScalar(1.35 - .45 * t); }); this.w.funkeln(e, 20, 1.6); this.gretel.jubel = 1; }
  // ---- Der Rückweg aus Kieselsteinen --------------------------
  private neben(i: number, s: number) { const p = KW.steine[Math.min(6, i)], q = KW.steine[Math.min(6, i + 1)], o = i < 6 ? p : KW.steine[5], d = i < 6 ? Math.atan2(q.x - p.x, q.y - p.y) : Math.atan2(p.x - o.x, p.y - o.y); return { x: p.x - Math.sin(d) * (.7 + (s > 0 ? .55 : 0)) + Math.cos(d) * s * .5, z: p.y - Math.cos(d) * (.7 + (s > 0 ? .55 : 0)) - Math.sin(d) * s * .5, d }; }
  /** Die Geschwister stehen vor dem Stein, der als Nächstes an der Reihe ist. */
  private kinderZu(i: number, sofort = false) { return Promise.all([[this.hans, -1], [this.gretel, 1]].map(([f, s]) => { const q = this.neben(i, s as number); if (sofort) { this.hin(f as Figur, q.x, q.z, q.d); return; } return this.geh(f as Figur, q.x, q.z, 2.1); })); }
  steineBisher(n: number) { this.gelegt = n; KW.steine.forEach((_, i) => this.kw.stein(i, i < n ? 1 : 0)); this.kinderZu(n, true); }
  async stein(i: number, gut: boolean) {
    const j = i < 0 ? 6 : i, { x, y: z } = KW.steine[j], y = this.h(x, z);
    if (gut) { this.kw.stein(j, 1); this.w.funkeln(V(x, y + .4, z), 34, 2); this.gelegt = Math.max(this.gelegt, j + 1); this.hans.jubel = 1.2; this.insel(1, 1, 11.4, 4 + j * 2.8); await this.zeit(.5, () => {}); void this.kinderZu(j + 1); return; }
    // Der Stein wird zu Brot. Der Vogel holt es sich, und der Stein liegt wieder grau da.
    const v = this.voegel[0], b = this.brot, n = ++this.nr; b.position.set(x, y + .18, z); b.scale.setScalar(1); b.visible = true; this.ruf(RUF.brot, () => V(x, y + 1.1, z), 1.6); this.flug(v, V(x + 7, y + 5, z - 5), V(x + .1, y + .16, z + .34), 1); await this.zeit(1, () => {}); if (n !== this.nr) return; v.userData.flug = 0; v.userData.pick = .45; await this.zeit(.55, t => { b.scale.setScalar(1 - t); }); if (n !== this.nr) return; b.visible = false; await this.flug(v, v.position.clone(), V(x - 6, y + 6, z - 6), 1.1); if (n === this.nr) v.visible = false;
  }
  private flug(v: Figur, a: THREE.Vector3, e: THREE.Vector3, d: number) { v.visible = true; v.userData.flug = 1; v.rotation.y = Math.atan2(e.x - a.x, e.z - a.z); return this.zeit(d, t => { const s = t * t * (3 - 2 * t); v.position.lerpVectors(a, e, s); v.position.y = a.y + (e.y - a.y) * (e.y < a.y ? 1 - (1 - t) ** 2 : t * t); }); }
  // ---- Die zweite Reise: Krumen, Vögel, Irrweg, Knusperhaus ----
  async szene(i: number) {
    this.nr++; const H = this.hans, G = this.gretel;
    if (i === 0) { void this.geh(H, -1.4, 2.7, 1.8); await this.geh(G, -2.6, 3.7, 1.8); }
    else if (i === 1) { void this.zeit(2.2, t => { this.kw.krumen(t); }); void this.geh(H, 3.2, -.2, 1.9); await this.geh(G, 2, .8, 1.9); }
    else if (i === 2) { this.kw.krumen(1); this.hin(H, 3.2, -.2, H.rotation.y); this.hin(G, 2, .8, G.rotation.y); const ziele = [[-2, 3.8], [0, 2.4], [2.2, 1.4]]; await Promise.all(ziele.map(([x, z], k) => this.flug(this.voegel[k], V(x + 5 - k, this.h(x, z) + 5, z - 6), V(x, this.h(x, z), z + .3), 1.1 + k * .15))); this.voegel.forEach(v => { v.userData.flug = 0; v.userData.pick = .5; }); await this.zeit(1.1, t => { this.kw.krumen(1 - t); }); this.ruf(RUF.krumen, () => V(3.2, this.h(3.2, -.2) + 2, -.2)); await Promise.all(this.voegel.map((v, k) => this.flug(v, v.position.clone(), v.position.clone().add(V(-5 + k * 5, 6, -5)), 1.3))); this.voegel.forEach(v => { v.visible = false; }); }
    else if (i === 3) { this.kw.krumen(0); void this.geh(H, 1.2, 3.2, 1.6).then(() => this.geh(H, 4.6, .6, 1.6)); await this.geh(G, -.4, 2.6, 1.6); await this.geh(G, 3.4, 1.4, 1.6); }
    else { this.kw.licht(1); this.insel(2, HX, HZ + 1, 9); this.w.funkeln(V(HX, this.kw.hausBoden + 3, HZ + 3), 60, 4); void this.drehe(H, 2.5); await this.drehe(G, 2.5); H.jubel = G.jubel = 1.6; this.ruf(RUF.haus, () => V(HX, this.kw.hausBoden + 6.6, HZ + 2)); await this.w.kameraFahrt(V(1.4, this.h(1.4, 3) + 2.7, 3.6), V(HX - 1.5, this.kw.hausBoden + 2.1, HZ + 1), 2.4); }
  }
  // ---- Verwandlung und das Unglück ----------------------------
  async verwandeln() {
    const w = this.w, y = this.kw.hausBoden; w.versatzZiel = 0; w.steuerbar = false; w.spieler.visible = false; this.nr++; this.ruhe(); this.bild = 'schluss'; this.hans.visible = true; this.hin(this.hans, KX - .7, KZ, 2.4); this.hin(this.gretel, KX + .7, KZ, 2.4); this.nachher(); const welle = w.farbwelle(0, KX, KZ, 80);
    await w.kameraFahrt(V(KX - 6, y + 7.5, KZ + 12), V(4, y + 1.6, -5), 4); await welle; this.hin(this.hans, HX - 3.6, TZ + 4, 2.6); this.hin(this.gretel, HX - 4.6, TZ + 5, 2.6); void this.geh(this.hans, HX - 1.2, TZ + .3, 2.2); void this.geh(this.gretel, HX - 2.6, TZ + 1.4, 2.2); w.spieler.position.set(HX - 3.6, this.h(HX - 3.6, TZ + 3), TZ + 3); w.spieler.rotation.y = 2.4; w.spieler.visible = true; await w.kameraFahrt(V(HX + 2.6, y + 2.5, TZ + 6.6), V(HX - .7, y + 1.4, TZ - .8), 2.6); void this.drehe(this.hans, 2.7); this.hans.jubel = this.gretel.jubel = 1.4; this.ruf(RUF.knabbern, () => this.hans.position.clone().setY(y + 2.1)); await warte(1.4); this.bild = 'erzaehlt';
  }
  /** Die Hexe zieht Hänsel ins Haus. Nichts Schlimmes ist zu sehen, nur die Tür fällt zu. */
  private async packen() {
    const h = this.hexe, H = this.hans, t = this.kw.haus.tuer, z = HZ + 2.3; this.nr++; this.hin(h, HX, z, -.4); h.visible = true; await this.zeit(.5, q => { t.rotation.y = -1.9 * q; }); await this.geh(h, HX - .5, TZ - .1, 2.4); this.gretel.jubel = 0; void this.drehe(this.gretel, 2.2); H.redet = 1; await Promise.all([this.geh(h, HX, z - .6, 2), this.geh(H, HX + .1, z - .4, 2.6)]); H.visible = h.visible = false; await this.zeit(.3, q => { t.rotation.y = -1.9 * (1 - q); }); this.ruf(RUF.tuer, () => V(HX, this.kw.hausBoden + 2.9, HZ + 2.6));
  }
}
const pi = Math.PI;
