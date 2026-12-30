// Was man bei Station 2 sieht: Verstecke, das gespielte Märchen vor dem Haus, die Tore und die Bühne im Stall.
import { hirtin, riese } from '../welt/grimmfiguren';
import * as THREE from 'three';
import inhalt from '../inhalte/station2-ziegenhof.yaml';
import { einstellungen, istFertig, spiel } from '../kern/spielstand';
import { schild, warte, weg, type Punkt } from '../ui/ui';
import { bauen, drehform, kapsel, kasten, kugel, ring, type Teil } from '../welt/formen';
import type { Figur } from '../welt/figuren';
import type { Gegend } from '../welt/gegend';
import { HOF, hofHoehe as h, type Hof } from '../welt/hof';
import { maus, schaf } from '../welt/hoffiguren';
import { farbMat, u } from '../welt/material';
import type { ModellFigur } from '../welt/modellfigur';
import { Tier } from '../welt/tiere';
import type { Welt } from '../welt/welt';
import type { Buehne } from './station';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), { x: HX, y: HZ } = HOF.haus, { x: SX, y: SZ } = HOF.stall, VORN = HZ + 2, RUF = inhalt.rufe, ORTE = inhalt.suchen.orte as { satz?: number }[];
/** Welches Geißlein in welchem Versteck sitzt. Das jüngste (6) hat das beste. */
const KIND = (() => { let n = 0; return ORTE.map(o => o.satz ? n++ : -1); })(), SITZ: [number, number, number][] = [[.1, 0, -.85], [-.35, .72, -.1], [0, 0, -.85], [.1, 0, -.95], [.1, 0, -1.25], [0, 0, -.62], [0, 0, 0], [0, 0, 0], [0, 0, -.85]];
const pfote = (f: string, f2: string) => bauen([{ g: kapsel(.12, .5), f, f2, p: [0, -.06, -.3], r: [Math.PI / 2 - .15, 0, 0] }, { g: kugel(.17, 14, 10), f, f2, s: [1, .7, 1.1] }, ...[-1.5, -.5, .5, 1.5].flatMap((i): Teil[] => [{ g: kugel(.058, 10, 8), f, f2, p: [i * .075, -.02, .16 - Math.abs(i) * .02] }, { g: kugel(.018, 6, 5), f: '#2b2320', p: [i * .075, -.03, .215 - Math.abs(i) * .02], s: [.7, .7, 1.6] }])]);

/** NAH = Blickrichtung der Kamera auf das Versteck, WEIT = Abstand. LUGT = wie weit das Geißlein im Bild neben der Mitte hervorschaut und wie hoch. */
const NAH = [.6, .65, -.6, .7, .5, -.7, .3, 0, -.3], WEIT = [5, 5, 5, 6, 5.2, 4.8, 4.8, 4.6, 5], LUGT: [number, number][] = [[-1.08, 0], [0, .5], [1.12, 0], [1.4, 0], [1.12, 0], [-.95, 0], [0, 0], [0, 0], [-.98, 0]];
/** Abstand des Geißleins hinter der Mitte des Verstecks, und wie tief es sich duckt. */
const HINTER = [1.05, 0, 1.05, 1.5, 1.35, .62, 0, 0, .95], DUCK = 1;
/** Platz vor dem Versteck, gut im Blick der Kamera. */
const davor = (i: number): [number, number] => { const [x, z] = HOF.verstecke[i], a = NAH[i], v = i === 1 ? 1.75 : i === 3 ? 1.9 : 1.5; return [x + Math.sin(a) * v + Math.cos(a) * .35, z + Math.cos(a) * v - Math.sin(a) * .35]; };

export class Ziegenhof3D implements Buehne {
  private hof: Hof; mutter: Tier; kinder: Tier[] = []; wolf: Tier; private pfoten: THREE.Mesh[] = []; private blatt: THREE.Mesh; private glocke: THREE.Mesh;
  private hirtin: Figur; private riese: Figur; private maus: Figur; private schafe: Figur[]; private rufe: HTMLElement[] = []; private wackelt = -1; private steine: THREE.Mesh[] = []; private traeger: Figur | null = null; private nr = 0; private tobt = false; private offen: number[] = []; private bild = '';
  constructor(private w: Welt, private g: Gegend) {
    this.hof = g.gruppe.userData.hof; const m = HOF.mutter; this.mutter = g.figur(new Tier('geiss', false, 'geissenmutter'), m.x, m.y, .25) as Tier; this.mutter.grast = false;
    for (let i = 0; i < 7; i++) this.kinder.push(g.figur(new Tier('geisslein', false, 'geisslein' + i), 0, 0, 0, undefined, false) as Tier);
    const fern = <T extends Figur>(f: T) => { g.figur(f, SX, SZ, 0, undefined, false); f.visible = false; f.userData.starr = true; return f; }; this.wolf = fern(new Tier('wolf', false, 'grau')); this.hirtin = fern(hirtin()); this.riese = fern(riese()); this.maus = fern(maus()); this.schafe = [0, 1, 2].map(() => fern(schaf()));
    const ding = (geo: THREE.BufferGeometry, bunt = false) => { const x = new THREE.Mesh(geo, farbMat({ immerBunt: bunt }, { side: THREE.DoubleSide })); x.visible = false; g.gruppe.add(x); return x; };
    this.pfoten = [ding(pfote('#3a3539', '#232025')), ding(pfote('#ffffff', '#e4ddd2'))]; for (const p of this.pfoten) { p.position.set(HX + 2, h(HX, VORN) + 1.22, VORN + .42); p.rotation.y = -Math.PI / 2; p.scale.setScalar(1.45); }
    this.blatt = ding(bauen([{ g: kasten(.7, .9, .02), f: '#fff3d3', f2: '#e9d3a0' }, ...[0, 1, 2, 3].map((i): Teil => ({ g: kasten(.5 - (i % 2) * .1, .045, .03), f: '#8d6f4c', p: [0, .26 - i * .16, 0] }))]), true); this.glocke = ding(bauen([{ g: drehform([[.17, 0], [.13, .06], [.1, .2], [.05, .26], [.001, .27]], 18), f: '#f4f7fb', f2: '#9fb0c4' }, { g: ring(.045, .014), f: '#dfe6ee', p: [0, .3, 0] }, { g: kugel(.035), f: '#8d9bad', p: [0, .0, 0] }]), true);
    this.steine = [0, 1, 2, 3].map(i => ding(bauen([{ g: new THREE.DodecahedronGeometry(.23 + (i % 2) * .05, 0), f: ['#a59a8b', '#b8ac9a'][i % 2], f2: '#756b5f' }]), true));
    this.ruheplaetze(); g.proBild.push(dt => this.takt(dt)); this.drehbar();
  }
  // ---- Hilfen -------------------------------------------------
  private punkt(f: () => THREE.Vector3): Punkt { return () => this.w.bildschirm(f()); }
  private gefundene() { return istFertig('ziegenhof') && !(spiel.stand.teil.ziegenhof === 1) ? ORTE.map((_, i) => i) : ORTE.map((_, i) => i).filter(i => spiel.stand.gesehen.includes('ziegenhof:versteck' + i)); }
  private hin(f: Figur, x: number, z: number, blick = 0, y = h(x, z)) { f.visible = true; f.tempo = 0; f.position.set(x, y, z); f.rotation.set(0, blick, 0); f.scale.setScalar(f === this.riese ? 1.55 : 1); if (f instanceof Tier) { f.haltung = ''; f.grast = false; f.leib.scale.setScalar(f.mass); f.leib.position.y = 0; } }
  /** Hier hängt das Glöckchen: knapp unter der rechten Hand. */
  private amArm(f: Figur) { return (f as ModellFigur).knochen['handslot.r'].getWorldPosition(V(0, 0, 0)).add(V(0, f === this.riese ? -.56 : -.36, 0)); }
  /** Bewegung für eine gewisse Zeit. Hört auf, sobald eine andere Szene beginnt. */
  private zeit(d: number, f: (t: number) => void) { const n = this.nr; return this.w.verlauf(d, t => { if (n === this.nr) f(t); }); }
  private async geh(f: Figur, x: number, z: number, v = 2, y?: number) { const a = f.position.clone(), e = V(x, 0, z), l = Math.hypot(x - a.x, z - a.z), b = Math.atan2(x - a.x, z - a.z), n = this.nr; if (l < .05) return; const r0 = f.rotation.y, dr = Math.atan2(Math.sin(b - r0), Math.cos(b - r0)); await this.zeit(l / v, t => { f.tempo = t < 1 ? v : 0; f.position.set(a.x + (e.x - a.x) * t, 0, a.z + (e.z - a.z) * t); f.position.y = y ?? h(f.position.x, f.position.z); f.rotation.y = r0 + dr * Math.min(1, t * l / v * 4); }); if (n === this.nr) f.tempo = 0; }
  private ruf(t: string, wo: () => THREE.Vector3, d = 2.6) { const s = schild(t, 'ruf', this.punkt(wo)); this.rufe.push(s); setTimeout(() => weg(s), d * 1000); }
  private tuer(auf: number) { const t = this.hof.tuer, a = t.rotation.y; return this.zeit(.6, x => { t.rotation.y = a + (-auf * 1.9 - a) * x; }); }
  /** Wo die Kinder stehen, wenn gerade nichts geschieht. */
  private ruheplaetze() {
    const da = this.gefundene(); this.hin(this.mutter, HOF.mutter.x, HOF.mutter.y, .25); KIND.forEach((k, i) => { if (k < 0) return; const t = this.kinder[k]; if (da.includes(i)) { const a = -1.25 + k * .42; this.hin(t, HOF.mutter.x + Math.sin(a) * 2.1 + .2, HOF.mutter.y - .5 - Math.cos(a) * 1.25, .2 - a * .5); } else this.verstecken(i); });
    for (const f of [this.wolf, this.hirtin, this.riese, this.maus, ...this.schafe]) f.visible = false; for (const d of [...this.pfoten, ...this.steine, this.blatt, this.glocke]) d.visible = false; this.hof.tuer.rotation.y = 0; this.wackelt = -1; this.traeger = null; for (const o of [...this.hof.verstecke, ...this.hof.tore]) o.rotation.z = 0;
  }
  private verstecken(i: number) { const [x, z] = HOF.verstecke[i], [a, y, b] = SITZ[i]; this.hin(this.kinder[KIND[i]], x + a, z + b, 0, h(x, z) + y - (this.bild === 'suchen' && !LUGT[i][1] ? DUCK : 0)); }
  private takt(dt: number) {
    const t = u.uZeit.value; if (this.wackelt >= 0) this.hof.verstecke[this.wackelt].rotation.z = Math.sin(t * 22) * .03; if (this.blatt.visible) this.blatt.rotation.y = Math.sin(t * 2) * .25; if (this.wolf.haltung) this.wolf.leib.scale.y = this.wolf.mass * (1 + Math.sin(t * 1.6) * .03);
    if (this.nah >= 0 && this.wackelt < 0 && this.offen.includes(this.nah)) { // Jedes Versteck raschelt ab und zu, auch ein leeres. Nur ein Geißlein lugt danach kurz hervor.
      if (t > this.lugt + 1.25) this.lauern(3.2, 3.5); this.raus += ((einstellungen.ruhig || t > this.lugt && t < this.lugt + 1.25 ? this.weite : 0) - this.raus) * Math.min(1, dt * 9);
      this.hof.verstecke[this.nah].rotation.z = !einstellungen.ruhig && t > this.lugt - .9 && t < this.lugt - .3 ? Math.sin(t * 24) * .014 : 0;
    }
    if (this.nah >= 0 && this.wackelt < 0 && this.offen.includes(this.nah) && KIND[this.nah] >= 0) {
      // Es bleibt immer auf der Seite, die man gerade nicht sieht, und duckt sich tief, bis es hervorlugt.
      const i = this.nah, [x, z] = HOF.verstecke[i], [a, y, b] = SITZ[i], f = this.kinder[KIND[i]], r = this.raus, w = NAH[i] + this.dreh, [seite, hoch] = LUGT[i]; f.rotation.y = w;
      if (hoch) f.position.set(x + a, h(x, z) + y + hoch * r, z + b); else f.position.set(x + Math.cos(w) * seite * r - Math.sin(w) * HINTER[i], h(x, z) - DUCK * Math.max(0, 1 - r / .5) ** 2, z - Math.sin(w) * seite * r - Math.cos(w) * HINTER[i]);
    }
    if (this.tobt) this.toben(dt); if (this.traeger && this.glocke.visible) this.glocke.position.copy(this.amArm(this.traeger));
  }
  // ---- Kamera und Aufstellung ---------------------------------
  async ansicht(n: string, panel: boolean) {
    const w = this.w, neu = n !== this.bild; this.nr++; this.tobt = false; this.bild = n; w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; this.rufe.splice(0).forEach(r => weg(r)); this.nah = -1; this.hof.verstecke.forEach(o => { o.visible = true; }); if (neu) this.ruheplaetze(); w.spieler.visible = n === 'erzaehlen'; const y = 0; let k: [THREE.Vector3, THREE.Vector3];
    if (n === 'suchen') { this.mutter.visible = false; k = [V(0, 13.6, 14.6), V(0, .2, .2)]; }
    else if (n === 'haus') { const p = [this.mutter, ...this.kinder]; p.forEach((f, i) => i ? this.hin(f, HX - 1.9 + (i - 1) * .62, VORN + .95 + (i % 2) * .55, .1) : this.hin(f, HX + 2.6, VORN + 1.9, -.9)); k = [V(HX + .5, y + 2.5, VORN + 10.6), V(HX + .5, y + 1.35, VORN)]; this.insel(1, HX, VORN + 2, 9); }
    else if (n === 'tore' || n === 'kinder') { this.mutter.visible = false; if (n === 'kinder') this.kinder.forEach((f, i) => this.hin(f, -3.6 + i * 1.2, -11.2 + (i % 2) * .5, .1)); else this.kinder.forEach(f => { f.visible = false; }); k = [V(0, 3.7, -3.9), V(0, 1.2, HOF.torZ)]; this.insel(1, 0, -14, 11); }
    else if (n === 'stall') { this.mutter.visible = false; this.kinder.forEach((f, i) => { f.visible = i === 6; }); this.hin(this.kinder[6], SX - 2.45, SZ + 2.7, .35); k = [V(SX, 2.5, SZ + 11), V(SX, 1.5, SZ)]; this.insel(1, SX, SZ + 2, 9); }
    else { w.spieler.position.set(.7, h(.7, 9.6), 9.6); w.spieler.rotation.y = 2.5; k = [V(.9, 2.35, 13.4), V(2, 1.05, 6.4)]; }
    await w.kameraFahrt(k[0], k[1], 1.5);
  }
  ende() { this.nah = -1; this.hof.verstecke.forEach(o => { o.visible = true; }); this.nr++; this.bild = ''; this.rufe.splice(0).forEach(r => weg(r)); this.ruheplaetze(); this.tobt = istFertig('ziegenhof'); if (this.tobt) this.nachher(); this.w.kameraFolgen(); this.w.spieler.visible = true; this.w.steuerbar = true; }
  redet(wer: string) { const f = { 'Geißenmutter': this.mutter, 'Jüngstes Geißlein': this.kinder[6] }[wer]; if (!f) return; f.redet = 2.6; f.visible = true; }
  /** Farbinsel: Wo die Kinder etwas gelöst haben, kommt die Farbe schon zurück. */
  private insel(nr: number, x: number, z: number, r: number) { if (istFertig('ziegenhof')) return; const v = u.uWellen.value[nr], a = v.x === x && v.y === z ? Math.max(0, v.z) : 0; v.x = x; v.y = z; void this.w.verlauf(1.6, t => { if (v.x === x && v.y === z) v.z = Math.max(v.z, a + (r - a) * t); }); if (!a) v.z = 0; }
  // ---- Verstecke ----------------------------------------------
  versteckWo(i: number) { const [x, z] = HOF.verstecke[i]; return this.punkt(() => V(x, h(x, z) + .15, z + .95)); }
  verstecke(offen: number[]) { this.offen = offen; KIND.forEach((k, i) => { if (k >= 0 && offen.includes(i) && this.bild === 'suchen') this.verstecken(i); else if (k >= 0 && this.kinder[k].tempo === 0) { const [x, z] = davor(i); this.hin(this.kinder[k], x, z, NAH[i]); } }); }
  private nah = -1; private dreh = 0; private hoch = .4; private fern = 4.6;
  /** Wann das Geißlein das nächste Mal hervorlugt, wie weit es sich traut und wie weit es gerade draußen ist. */
  private lugt = 0; private weite = .6; private raus = 0;
  private lauern(mindestens: number, dazu: number) { this.lugt = u.uZeit.value + mindestens + Math.random() * dazu; this.weite = .7 + Math.random() * .2; }
  /** Bewegt sich die Kamera, duckt sich das Geißlein sofort wieder. */
  private erschrecken() { if (this.lugt < u.uZeit.value + 1.6) this.lauern(1.6, 1.6); }
  private nahKamera(): [THREE.Vector3, THREE.Vector3] {
    const [x, z] = HOF.verstecke[this.nah], y = h(x, z), a = NAH[this.nah] + this.dreh, q = Math.cos(this.hoch) * this.fern, pos = V(x + Math.sin(a) * q, y + .65 + Math.sin(this.hoch) * this.fern, z + Math.cos(a) * q);
    this.hof.verstecke.forEach((o, i) => { const [u1, v1] = HOF.verstecke[i]; o.visible = i === this.nah || Math.hypot(u1 - pos.x, v1 - pos.z) > 2.1; }); return [pos, V(x, y + .65, z)];
  }
  async versteckNah(i: number) { if (this.nah === i) return; this.nah = i; this.dreh = 0; this.hoch = .4; this.fern = WEIT[i]; this.raus = 0; this.lauern(2.6, 2.6); const [x, z] = HOF.verstecke[i]; this.insel(1, x, z, 3.6); await this.w.kameraFahrt(...this.nahKamera(), 1); }
  versteckZoom(f: number) { if (this.nah < 0) return; this.erschrecken(); this.fern = THREE.MathUtils.clamp(this.fern * f, 4, 7); this.w.kameraStellen(...this.nahKamera()); }
  /** Beim Suchen: Ein Finger dreht die Kamera, zwei Finger oder das Mausrad holen sie näher. */
  private drehbar() {
    const f = this.w.flaeche, finger = new Map<number, { x: number; y: number }>(), abstand = () => { const [a, b] = [...finger.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    f.addEventListener('pointerdown', e => { if (this.nah >= 0 && finger.size < 2) finger.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
    addEventListener('pointermove', e => {
      const p = finger.get(e.pointerId); if (!p) return; if (this.nah < 0) { finger.clear(); return; } const alt = finger.size === 2 ? abstand() : 0, dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (alt) return this.versteckZoom(alt / Math.max(20, abstand())); this.erschrecken(); this.dreh = THREE.MathUtils.clamp(this.dreh - dx * .006, -.55, .55); this.hoch = THREE.MathUtils.clamp(this.hoch + dy * .004, .12, .6); this.w.kameraStellen(...this.nahKamera());
    });
    for (const n of ['pointerup', 'pointercancel'] as const) addEventListener(n, e => { finger.delete(e.pointerId); });
    f.addEventListener('wheel', e => { if (this.nah < 0) return; e.preventDefault(); this.versteckZoom(e.deltaY > 0 ? 1.1 : .9); }, { passive: false });
  }
  async gefunden(i: number, satz: number | null) {
    const [x, z] = HOF.verstecke[i]; this.offen = this.offen.filter(k => k !== i); this.wackelt = i; await warte(.55); this.wackelt = -1; this.hof.verstecke[i].rotation.z = 0; if (satz === null) { this.w.funkeln(V(x, 1, z), 8, 1.2); return; }
    this.insel(2, 0, 0, 7 + this.gefundene().length * 1.1); const t = this.kinder[KIND[i]], a = t.position.clone(), [ex, ez] = davor(i), e = V(ex, h(ex, ez), ez); this.w.funkeln(V(x, 1.1, z), 26, 2); await this.zeit(.7, q => { t.position.lerpVectors(a, e, q).y += Math.sin(q * Math.PI) * 1.15; t.rotation.y = q * NAH[i]; }); t.jubel = 1.6;
  }
  // ---- Tore ---------------------------------------------------
  torWo(i: number) { return this.punkt(() => V(HOF.tore[i], h(HOF.tore[i], HOF.torZ) + 3.25, HOF.torZ)); }
  torZu(i: number) { const o = this.hof.tore[i]; void this.zeit(.5, t => { o.rotation.z = Math.sin(t * 25) * .035 * (1 - t); }); }
  async durchTor(karte: number, tor: number) {
    const x = HOF.tore[tor]; if (this.bild === 'kinder') { const t = this.kinder[karte]; await this.geh(t, x, HOF.torZ + 1.4, 4.4); this.w.funkeln(V(x, 1.3, HOF.torZ), 26, 2); await this.geh(t, x + (karte % 3 - 1) * .5, HOF.torZ - 2, 4.4); void this.geh(t, x + (karte % 3 - 1) * 1.1, HOF.torZ - 4.5 - (karte % 2) * 1.5, 3.4).then(() => { t.rotation.y = .1; t.jubel = 1.5; }); return; }
    const b = this.blatt; b.visible = true; const a = V(0, 2, -9), e = V(x, 1.35, HOF.torZ - .5); await this.zeit(.9, t => { b.position.lerpVectors(a, e, t * t * (3 - 2 * t)).y += Math.sin(t * Math.PI) * .7; b.scale.setScalar(t < .15 ? t / .15 : 1 - Math.max(0, t - .7) * 1.6); }); this.w.funkeln(e, 26, 2); b.visible = false;
  }
  // ---- Das Märchen vor dem Haus, danach das zweite im Stall ---
  async szene(i: number) { this.nr++; this.rufe.splice(0).forEach(r => weg(r)); if (i < 10) this.insel(1, HX, VORN + 2, 10 + i * 1.6); else this.insel(1, SX, SZ + 2, 10 + (i - 10) * 1.4); return i < 10 ? this.haus(i) : this.stall(i - 10); }
  private async haus(i: number) {
    const w = this.w, K = this.kinder, F = this.wolf, reihe = () => K.forEach((f, k) => this.hin(f, HX - 1.9 + k * .62, VORN + .95 + (k % 2) * .55, .1)), drin = () => { K.forEach(f => { f.visible = false; }); this.mutter.visible = false; }; for (const p of [...this.pfoten, ...this.steine]) p.visible = false; this.hof.tuer.rotation.y = 0;
    if (i === 0) { reihe(); K.forEach((f, k) => { f.jubel = 1 + k * .1; }); await this.geh(this.mutter, HX + 4, VORN + 4.5, 1.6); return; }
    if (i === 1) { drin(); this.hin(F, HX - 4.4, VORN + 2.6, 1.4); await this.geh(F, HX - .1, VORN + 1.75, 2.4); F.rotation.y = Math.PI; this.ruf(RUF.klopfen, () => V(HX, 2.9, VORN)); return void await this.zeit(.7, t => { this.hof.tuer.rotation.y = -Math.abs(Math.sin(t * 12)) * .035; }); }
    if (i === 2 || i === 3) { drin(); this.hin(F, HX + 4, VORN + 1.1, -Math.PI / 2); const p = this.pfoten[i - 2]; p.visible = true; const y = h(HX, VORN) + 1.22; await this.zeit(.8, t => { p.position.y = y - .6 * (1 - t); }); w.funkeln(p.position.clone(), i === 3 ? 22 : 6, 1.2); if (i === 3) { await warte(.5); await this.tuer(1); } return; }
    if (i === 4) { drin(); this.hin(F, HX, VORN + .5, 0); F.leib.scale.x = F.mass * 1.6; this.hof.tuer.rotation.y = -1.9; await this.geh(F, HX - 1.5, VORN + 3.2, 1.1); F.rotation.y = -.9; this.hin(K[6], HX + .1, VORN + .35, .2); K[6].redet = 1.4; return; }
    if (i === 5) { drin(); this.hin(F, HX - 1, VORN + 3, 1.5); F.haltung = 'Death'; this.ruf(RUF.schlafen, () => V(HX - .8, 1.7, VORN + 3), 3.4); this.hin(this.mutter, HX + 2.3, VORN + 3.1, -1.4); this.hin(K[6], HX + 3, VORN + 1.8, -1.2); for (let k = 0; k < 6; k++) { const f = K[k], e = V(HX - 2.4 + k * .72, 0, VORN + 1 + (k % 2) * .4); this.hin(f, HX - .8, VORN + 2.5, .2); const a = f.position.clone(); w.funkeln(a.clone().setY(.8), 8, 1.4); await this.zeit(.32, t => { f.position.lerpVectors(a, e, t).y += Math.sin(t * Math.PI) * .9; }); f.jubel = 1.4; }
      // Danach wandern die schweren Steine in den Bauch, und der Wolf wird dick.
      for (const [k, s] of this.steine.entries()) { const a = V(HX + 1.4 - k * .25, h(HX, VORN) + .25, VORN + 4.1), e = V(HX - .8, h(HX, VORN) + .5, VORN + 3); s.visible = true; s.scale.setScalar(1); await this.zeit(.42, t => { s.position.lerpVectors(a, e, t).y += Math.sin(t * Math.PI) * 1.1; s.rotation.x = t * 5; F.leib.scale.x = F.mass * (1 + .15 * (k + t)); }); s.visible = false; w.funkeln(e, 5, .8); } return; }
    drin(); await w.kameraFahrt(V(.3, 4.3, 8.4), V(.2, .9, 0), 1.2); this.hin(F, -2.6, 1.6, 1.8); F.leib.scale.x = F.mass * 1.6; this.ruf(RUF.durst, () => F.position.clone().add(V(0, 1.9, 0)), 1.8); await this.geh(F, -1.2, .8, 1.2); const a = F.position.clone(); await this.zeit(.8, t => { F.position.lerpVectors(a, V(0, -1.2, 0), t).y += Math.sin(t * Math.PI) * 2.6; F.rotation.set(t * 1.7, 1.8, 0); F.scale.setScalar(1 - t * .55); }); F.visible = false; w.funkeln(V(0, 1, 0), 60, 3.4); this.ruf(RUF.platsch, () => V(0, 2.9, 0)); K.forEach((f, k) => { const q = -2.2 + k * .73; this.hin(f, Math.sin(q) * 2.4, Math.cos(q) * 2.1 - .1, q + Math.PI); f.jubel = 2.4; }); this.hin(this.mutter, -3.1, -1.6, 1); this.mutter.jubel = 1.6; await warte(1.2);
  }
  private async stall(i: number) {
    const w = this.w, H = this.hirtin, R = this.riese, S = this.schafe, G = this.glocke, Z = SZ + 1.9, /** Der Riese passt nicht unters Dach. Er steht davor. */ RZ = SZ + 4, y = h(SX, Z) + .05, haelt = (f: Figur) => { this.traeger = f; G.visible = true; G.position.copy(this.amArm(f)); }; this.traeger = null; this.maus.visible = false; R.visible = false; S.forEach(f => { f.visible = i !== 3 && i !== 4; }); const herde = () => S.forEach((f, k) => this.hin(f, SX + .3 + k * .85, Z + .5 - (k % 2) * .8, -1.1, h(SX + .3 + k * .85, Z)));
    if (i === 0) { this.hin(H, SX - 1, Z, .4); H.jubel = 1.2; haelt(H); S.forEach((f, k) => this.hin(f, SX + 2.6 + k * .5, Z + 1 - k * .7, -1.2)); await Promise.all(S.map((f, k) => this.geh(f, SX + .3 + k * .85, Z + .5 - (k % 2) * .8, 1.7))); return w.funkeln(G.position, 14, 1.2); }
    if (i === 1) { herde(); this.hin(H, SX - 2.2, Z - 1.4, 1.2); this.hin(R, SX + 3, RZ, -1.3); const a = V(SX - .9, y + .55, RZ - .3), n = this.nr; G.visible = true; G.position.copy(a); await this.geh(R, SX, RZ, 1.7); await this.zeit(.5, t => { G.position.lerpVectors(a, this.amArm(R), t); }); if (n !== this.nr) return; haelt(R); await this.geh(R, SX + 2.7, RZ, 1.6); if (n !== this.nr) return; R.rotation.y = -.3; return; }
    if (i === 2) { G.visible = false; herde(); this.hin(H, SX - 2.2, Z - .4, .6); await Promise.all([...S.map((f, k) => this.geh(f, SX + 2.7 + k * .3, Z + 2.6 - k * .9, 3)), this.geh(H, SX, Z + .3, 1.5)]); S.forEach(f => { f.visible = false; }); H.redet = 1; return; }
    this.hin(H, SX - 1.1, Z + .3, .9); this.hin(R, SX + 1.5, RZ, -.7); haelt(R);
    if (i === 3) { R.redet = 2; this.ruf(RUF.raetsel, () => V(SX + 1.4, 4, RZ)); await warte(1); H.jubel = 1; return; }
    if (i === 4) { R.redet = 2.5; const M = this.maus; this.hin(M, SX - 2.5, Z + 1, 1.6); await this.geh(M, SX - 1.6, Z + .9, 1.4); M.redet = 2; w.funkeln(V(SX - 1.5, .7, Z + .9), 14, 1); return; }
    R.position.x = SX + 2.5; R.rotation.y = -1; const a = this.amArm(R), n = this.nr; this.traeger = null; H.jubel = 0; await this.zeit(.7, t => { G.position.lerpVectors(a, this.amArm(H), t).y += Math.sin(t * Math.PI) * .7; }); if (n !== this.nr) return; haelt(H); const e = this.amArm(H); H.jubel = 2.4; w.funkeln(e, 40, 2.4); this.hin(this.maus, SX - 1.9, Z + 1.1, .6); S.forEach((f, k) => this.hin(f, SX - 2.7 + k * .5, Z + 2.6 - k * .4, 1.3)); await Promise.all(S.map((f, k) => this.geh(f, SX - .3 + k * .75, Z + 1.1 - (k % 2) * .5, 2)));
  }
  // ---- Verwandlung und danach ---------------------------------
  async verwandeln() {
    const w = this.w; w.versatzZiel = 0; w.steuerbar = false; w.spieler.visible = true; this.kinder.forEach((f, k) => { const a = -1.25 + k * .42; this.hin(f, HOF.mutter.x + Math.sin(a) * 2.1 + .2, HOF.mutter.y - .5 - Math.cos(a) * 1.25, .2 - a * .5); f.jubel = 2.5; }); this.mutter.jubel = 2; w.spieler.jubel = 2.5; w.funkeln(V(2.2, 1.4, 6.8), 90, 4);
    this.nachher(); const fahrt = w.kameraFahrt(V(-3, 11, 15), V(0, 0, -19), 5); await Promise.all([fahrt, w.farbwelle(0, 0, 6, 90)]); await w.kameraFahrt(V(1.5, 3.1, -11.5), V(0, .8, -23), 2.6); await warte(2.2); this.w.spieler.position.set(.7, h(.7, 9.6), 9.6); await w.kameraFahrt(V(.9, 2.35, 13.4), V(2, 1.05, 6.4), 1.8); this.hin(this.kinder[6], HOF.mutter.x + 1.5, HOF.mutter.y + .4, -.1); this.ziele[6] = null; this.pause[6] = 14;
  }
  nachher() { this.tobt = true; this.mutter.visible = true; this.kinder.forEach((f, i) => { f.visible = true; f.grast = true; if (f.position.z > HOF.torZ + 1 && !this.ziele[i]) this.weg[i] = [V(HOF.tore[i % 3], 0, HOF.torZ + 1.6), V(HOF.tore[i % 3], 0, HOF.torZ - 1.6)]; }); if (!this.angekommen) { this.angekommen = true; if (this.bild === '') this.kinder.forEach((f, i) => { this.weg[i] = []; this.hin(f, -6 + i * 2, -20 - (i * 5 % 9), i); }); } }
  private angekommen = false; private ziele: (THREE.Vector3 | null)[] = []; private weg: THREE.Vector3[][] = []; private pause: number[] = []; private tempo: number[] = [];
  /** Die Geißlein spielen Fangen auf der Wiese hinter den Toren. */
  private toben(dt: number) {
    this.kinder.forEach((f, i) => {
      const p = f.position; let z = this.ziele[i]; if (!z) { if ((this.pause[i] = (this.pause[i] ?? i * .4) - dt) > 0) { f.tempo = 0; return; } if (this.weg[i]?.length) z = this.weg[i].shift()!; else if (p.z > HOF.torZ - 1 ) { this.weg[i] = [V(HOF.tore[i % 3], 0, HOF.torZ - 1.8)]; z = V(HOF.tore[i % 3], 0, HOF.torZ + 1.6); } else z = V((Math.random() - .5) * 22, 0, -20 - Math.random() * 10); this.ziele[i] = z; this.tempo[i] = Math.random() < .65 ? 4 + Math.random() * 1.6 : 1.1; }
      const x = z.x - p.x, q = z.z - p.z, l = Math.hypot(x, q), v = this.tempo[i]; if (l < .3) { this.ziele[i] = null; if (!this.weg[i]?.length) { this.pause[i] = Math.random() < .4 ? 0 : 1 + Math.random() * 5; if (Math.random() < .5) f.jubel = 1.2; } return; }
      f.tempo = v; const r = Math.atan2(x, q) - f.rotation.y; f.rotation.y += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 6); const m = Math.min(l, v * dt); p.x += x / l * m; p.z += q / l * m; p.y = h(p.x, p.z);
    });
  }
}
