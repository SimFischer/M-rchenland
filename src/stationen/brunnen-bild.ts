// Was man bei Station 1 sieht. Die Aufgaben selbst stehen in brunnen.ts und laufen auch ohne 3D.
import * as THREE from 'three';
import type { Punkt } from '../ui/ui';
import type { SortBuehne } from '../ui/sortieren';
import { warte } from '../ui/ui';
import { bauen, drehform, kugel, ring } from '../welt/formen';
import { farbMat, malen, u } from '../welt/material';
import { frosch, heinrich, kutsche, pferd, prinz, prinzessin, type Figur } from '../welt/figuren';
import { hoehe } from '../welt/tal';
import type { Welt } from '../welt/welt';
import type { Flach } from '../welt/flach';

export type Ansicht = 'erzaehlen' | 'kugeln' | 'sortieren' | 'falle';
export interface BrunnenBild {
  ansicht(a: Ansicht, panel: boolean): Promise<void>; ende(): void; kugeln(n: number, weg: number[]): void; kugelWo(i: number): Punkt; paarWo(i: number): Punkt; paar(an: boolean): void; heben(i: number): void; befreit(i: number): Promise<void>; zurueck(i: number): void;
  sort: SortBuehne; farbe(r: number): void; geschichte(i: number, gelungen: boolean): Promise<void>; geschichteEnde(): void; verwandeln(): Promise<void>; nachher(): void; redet(wer: string): void;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export class Brunnen3D implements BrunnenBild {
  prinzessin: Figur; frosch: Figur; prinz: Figur; private h = hoehe(0, 2); private baelle: THREE.Group[] = []; private phase: ('schwimmt' | 'oben' | 'weg')[] = []; private paare: THREE.Group[] = []; private eimer: THREE.Group[] = []; private sortBall: THREE.Group; private wagen: THREE.Group | null = null; private pferde: Figur[] = []; private hein: Figur | null = null; private prinzImWagen: Figur | null = null; private wagenX = 14; private geschichteAn = false;
  constructor(private w: Welt) {
    this.prinzessin = w.figur(prinzessin(), 3.7, 6.3, .1); this.frosch = w.figur(frosch(), 2.3, 6.5, .05); this.prinz = w.figur(prinz(), 2.2, 6.5, .1); this.prinz.visible = false;
    const gold = malen(new THREE.MeshStandardMaterial({ color: '#ffc93c', roughness: .28, metalness: .35, emissive: '#b06a00', emissiveIntensity: .55 }), { immerBunt: true }), hof = new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, v = g.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, 'rgba(255,220,120,.8)'); v.addColorStop(1, 'rgba(255,190,60,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    const ball = (r: number) => { const g = new THREE.Group(); g.add(new THREE.Mesh(kugel(r, 24, 18), gold)); const s = new THREE.Sprite(hof); s.scale.setScalar(r * 4.4); g.add(s); g.visible = false; w.szene.add(g); return g; };
    for (let i = 0; i < 11; i++) this.baelle.push(ball(.3)); this.paare = [ball(.42), ball(.42)]; this.sortBall = ball(.34);
    const em = bauen([{ g: drehform([[.001, .04], [.42, .04], [.56, .8], [.6, .8], [.46, 0], [.001, 0]], 22), f: '#b0793f', f2: '#7d5128' }, { g: ring(.5, .025), f: '#8b929b', p: [0, .25, 0], r: [Math.PI / 2, 0, 0] }, { g: ring(.575, .025), f: '#8b929b', p: [0, .65, 0], r: [Math.PI / 2, 0, 0] }, { g: ring(.58, .02, Math.PI), f: '#6b7078', p: [0, .78, 0], r: [-.9, 0, 0] }]);
    for (const x of [-2.45, .25]) { const g = new THREE.Group(); g.add(new THREE.Mesh(em, farbMat({ immerBunt: true }, { side: THREE.DoubleSide }))); g.position.set(x, hoehe(x, 7.5), 7.5); g.visible = false; w.szene.add(g); this.eimer.push(g); }
    w.proBild.push(dt => this.bild(dt));
  }
  private platz(i: number) { const r = i < 3 ? 0 : i < 7 ? 1 : 2, k = r === 0 ? i - 1 : (i - (r === 1 ? 3 : 7)) - 1.5; return V(k * (r ? 1.3 : 1.42), this.h + .92, 2 + (r - 1) * 1.42); }
  private punkt(p: () => THREE.Vector3): Punkt { return () => this.w.bildschirm(p()); }
  private bild(dt: number) {
    const t = u.uZeit.value;
    this.baelle.forEach((b, i) => { if (!b.visible) return; const p = this.platz(i), oben = this.phase[i] === 'oben'; p.x += Math.sin(t * .7 + i * 2) * .06; p.y += Math.sin(t * 1.6 + i) * .05 + (oben ? 1.3 : 0); if (this.phase[i] !== 'weg') b.position.lerp(p, Math.min(1, dt * 6)); });
    this.paare.forEach((b, i) => b.position.set(i ? 1.5 : -1.5, this.h + 2.1 + Math.sin(t * 1.5 + i * 2) * .08, 3.6));
    if (this.wagen && this.geschichteAn) { const g = this.wagen; g.position.x = this.wagenX; g.position.y = hoehe(this.wagenX, 11) - .02; this.pferde.forEach(p => { const q = p.localToWorld(V(0, 0, 0)); p.position.y = hoehe(q.x, q.z) - g.position.y; p.aktualisieren(dt); }); this.hein!.aktualisieren(dt); this.prinzImWagen!.aktualisieren(dt); }
  }
  async ansicht(a: Ansicht, panel: boolean) {
    const w = this.w, h = this.h; w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; w.spieler.visible = a === 'erzaehlen'; for (const e of this.eimer) e.visible = a === 'sortieren';
    if (a === 'erzaehlen') { w.spieler.position.set(1.4, hoehe(1.4, 9.2), 9.2); w.spieler.rotation.y = 2.7; }
    const k = { erzaehlen: [V(.6, h + 2.3, 12.4), V(2.2, h + 1.15, 5.6)], kugeln: [V(0, h + 8.2, 7.6), V(0, h + .7, 2.15)], sortieren: [V(-1, h + 3.9, 13.6), V(-1, h + 1.35, 6.4)], falle: [V(2.2, h + 1.5, 10.2), V(2.9, h + .95, 6.4)] }[a]; await w.kameraFahrt(k[0], k[1], 1.5);
  }
  ende() { this.w.kameraFolgen(); this.w.spieler.visible = true; this.w.steuerbar = true; this.baelle.forEach(b => (b.visible = false)); this.paar(false); this.eimer.forEach(e => (e.visible = false)); this.sortBall.visible = false; this.geschichteEnde(); }
  kugeln(n: number, weg: number[]) { this.baelle.forEach((b, i) => { b.visible = i < n && !weg.includes(i); this.phase[i] = 'schwimmt'; b.position.copy(this.platz(i)).y -= 1; b.scale.setScalar(1); }); }
  kugelWo(i: number) { return this.punkt(() => this.baelle[i].position.clone().add(V(0, -.05, .48))); }
  paarWo(i: number) { return this.punkt(() => this.paare[i].position.clone().add(V(0, -.75, 0))); }
  paar(an: boolean) { this.paare.forEach(p => (p.visible = an)); }
  heben(i: number) { this.phase[i] = 'oben'; this.w.funkeln(this.baelle[i].position, 14, 1.6); }
  zurueck(i: number) { this.phase[i] = 'schwimmt'; this.baelle[i].visible = true; }
  async befreit(i: number) { const b = this.baelle[i], a = b.position.clone(), z = V(3.4, this.h + 4.6, 4.6); this.phase[i] = 'weg'; this.w.funkeln(a, 26, 2); await this.w.verlauf(.7, t => { b.position.lerpVectors(a, z, t * t).y += Math.sin(t * 3.14) * .8; b.scale.setScalar(1 - t * .7); }); b.visible = false; this.w.funkeln(z, 14, 1.2); }
  sort: SortBuehne = {
    punkt: n => n === 'kugel' ? this.punkt(() => this.sortBall.position.clone().add(V(0, .72, 0))) : this.punkt(() => this.eimer[n === 'vokal' ? 0 : 1].position.clone().add(V(0, -.12, .75))),
    erscheinen: () => { this.sortBall.visible = true; this.sortBall.position.set(-1.1, this.h + 2.5, 7); this.sortBall.scale.setScalar(1); },
    werfen: async e => { const a = this.sortBall.position.clone(), z = this.eimer[e === 'vokal' ? 0 : 1].position.clone().add(V(0, .55, 0)); await this.w.verlauf(.65, t => { this.sortBall.position.lerpVectors(a, z, t).y += Math.sin(t * 3.14) * 1.1; }); this.w.funkeln(z, 22, 1.8); this.sortBall.visible = false; },
    schuetteln: () => { const x = -1.1; void this.w.verlauf(.5, t => { this.sortBall.position.x = x + Math.sin(t * 25) * .16 * (1 - t); }); },
  };
  farbe(r: number) { const v = u.uWellen.value[1], a = Math.max(0, v.z); v.x = 1; v.y = 5; void this.w.verlauf(1.5, t => { v.z = a + (r - a) * t; }); }
  private wagenBauen() {
    if (this.wagen) return; const g = kutsche(); g.rotation.y = -Math.PI / 2; for (let i = 0; i < 8; i++) { const p = pferd(); p.position.set(i % 2 ? .62 : -.62, 0, 3.7 + (i >> 1) * 2.35); p.zeit = i * 1.7; g.add(p); this.pferde.push(p); }
    this.hein = heinrich(); this.hein.position.set(0, .92, -1.62); this.hein.rotation.y = Math.PI * .5; g.add(this.hein); this.prinzImWagen = prinz(); this.prinzImWagen.position.set(0, .62, .1); this.prinzImWagen.rotation.y = Math.PI * .5; g.add(this.prinzImWagen); g.position.set(14, 0, 11); this.w.szene.add(g); this.wagen = g;
  }
  async geschichte(i: number, gelungen: boolean) {
    const w = this.w, h = hoehe(4, 11); this.wagenBauen(); this.geschichteAn = true; const g = this.wagen!; w.spieler.visible = false; w.steuerbar = false; w.versatzZiel = .47;
    const K = [[V(3.2, h + 3.9, 26), V(3, h + 1.2, 11)], [V(-6.5, h + 2.1, 17.5), V(-1.6, h + 1.15, 11)], [V(9.4, h + 2.2, 15.4), V(6.7, h + 1.7, 11)], [V(6.6, h + 2, 16.2), V(6, h + 1.6, 11)], [V(3.6, h + 2.6, 15), V(5, h + 2.1, 11)], [V(8.4, h + 2.1, 14.7), V(6.6, h + 1.9, 11)]][i];
    if (!gelungen) { if (i === 0) { g.visible = true; this.wagenX = 9; g.scale.setScalar(.01); void w.verlauf(.9, t => g.scale.setScalar(Math.max(.01, t * (1 + Math.sin(t * 3.14) * .15)))); } else { g.visible = true; g.scale.setScalar(1); this.wagenX = 5; } await w.kameraFahrt(K[0], K[1], 1.4); return; }
    this.farbe(9 + i * 1.6); const tempo = (v: number) => this.pferde.forEach(p => (p.tempo = v));
    if (i === 0) { tempo(3); await w.verlauf(2.6, t => { this.wagenX = 9 - 4 * (1 - (1 - t) ** 2); (g.userData.raeder as THREE.Object3D[]).forEach(r => (r.rotation.z = -this.wagenX * 2)); }); tempo(0); }
    if (i === 1) { tempo(3); this.pferde.forEach(p => (p.redet = 1)); await warte(1.7); tempo(0); }
    if (i === 2) { this.hein!.jubel = 0; this.hein!.redet = 1.6; await warte(1.2); }
    if (i === 3) { const b = this.hein!.teile.band.children[0]; w.funkeln(b.getWorldPosition(V(0, 0, 0)).add(V(0, .7, 0)), 40, 3); b.visible = false; await w.verlauf(.6, t => { g.rotation.z = Math.sin(t * 30) * .03 * (1 - t); }); await warte(.7); }
    if (i === 4) { this.prinzImWagen!.redet = 2; await warte(1.5); }
    if (i === 5) { for (const b of this.hein!.teile.band.children) { if (!b.visible) continue; b.visible = false; w.funkeln(b.getWorldPosition(V(0, 0, 0)).add(V(0, .85, 0)), 30, 3); await warte(.35); } this.hein!.jubel = 2.6; await warte(2.2); }
  }
  geschichteEnde() { this.geschichteAn = false; if (this.wagen) { this.wagen.visible = false; this.hein!.teile.band.children.forEach(b => (b.visible = true)); } }
  async verwandeln() {
    const w = this.w, h = this.h, f = this.frosch, p = this.prinz; w.versatzZiel = 0; w.steuerbar = false; w.spieler.visible = true; w.spieler.position.set(-.2, hoehe(-.2, 8.6), 8.6); w.spieler.rotation.y = 2.2; await w.kameraFahrt(V(1.2, h + 1.8, 11.4), V(2.6, h + 1.1, 6.3), 1.6); 
    await w.verlauf(1.5, t => { f.position.y = h + Math.abs(Math.sin(t * 9)) * .3 * (1 - t) + t * .9; f.rotation.y = t * t * 14; if (Math.random() < .5) w.funkeln(f.position.clone().add(V(0, .4, 0)), 3, 1.5); }); w.funkeln(V(2.3, h + 1.3, 6.5), 90, 4); f.visible = false; p.visible = true; await w.verlauf(1, t => { p.scale.setScalar(.3 + .7 * t); p.position.y = h + (1 - t) * .9; p.rotation.y = .1 + (1 - t) * 6; }); p.jubel = 2; this.prinzessin.jubel = 2; w.spieler.jubel = 2.5;
    const fahrt = w.kameraFahrt(V(-9, h + 11, 27), V(8, h + 1, -14), 6.5); await Promise.all([fahrt, w.farbwelle(0, 1, 5, 78)]); u.uWellen.value[1].z = -50;
    p.position.y = hoehe(p.position.x, p.position.z); p.rotation.y = .1; await w.kameraFahrt(V(.8, h + 2.1, 11.6), V(2.6, h + 1.1, 6.3), 2);
  }
  nachher() { this.frosch.visible = false; this.prinz.visible = true; }
  redet(wer: string) { const f = { Prinzessin: this.prinzessin, Frosch: this.frosch, Prinz: this.prinz }[wer]; if (f) { f.redet = 3; } }
}
export class BrunnenFlach implements BrunnenBild {
  constructor(private f: Flach) {} private p = (x: number, y: number): Punkt => () => ({ x: x * innerWidth, y: y * innerHeight });
  async ansicht(_a: Ansicht, panel: boolean) { this.f.eng(panel); } ende() { this.f.eng(false); } kugeln() {} paar() {} heben() {} async befreit() {} zurueck() {}
  kugelWo(i: number) { const r = i < 3 ? 0 : i < 7 ? 1 : 2, k = r === 0 ? i - 1 : i - (r === 1 ? 3 : 7) - 1.5; return this.p(.265 + k * .125, .4 + r * .16); } paarWo(i: number) { return this.p(i ? .73 : .27, .62); }
  sort: SortBuehne = { punkt: n => n === 'kugel' ? this.p(.26, .32) : this.p(n === 'vokal' ? .14 : .39, .68), erscheinen() {}, werfen: async () => {}, schuetteln() {} };
  farbe() {} async geschichte() {} geschichteEnde() {} async verwandeln() { this.f.retten('brunnen'); await warte(2.5); } nachher() {} redet() {}
}
