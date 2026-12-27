// Was man bei Station 8 sieht: Rumpelstilzchen spinnt Ideen zu Gold, der Webstuhl zeigt das Märchen in Bildern,
// in drei Kammern wird Stroh zu Gold, und am Ende kommen alle Figuren zum Fest.
import * as THREE from 'three';
import inhalt from '../inhalte/station8-schloss.yaml';
import { einstellungen, istFertig, spiel } from '../kern/spielstand';
import { schild, warte, weg } from '../ui/ui';
import { frauHolle, koenigssohn, rapunzel, zwerg } from '../welt/bergfiguren';
import { frosch, heinrich, igel, prinzessin, type Figur } from '../welt/figuren';
import { wegwerfen, type Gegend } from '../welt/gegend';
import { dornroeschen, koch, rosenprinz, weiseFrau } from '../welt/hofstaat';
import { kater } from '../welt/hoffiguren';
import { hahn, hund, katze } from '../welt/musikanten';
import { KOENIGIN, RUMPELSTILZCHEN } from '../welt/maerchenfiguren';
import { ModellFigur } from '../welt/modellfigur';
import { u } from '../welt/material';
import { SI, type Saal } from '../welt/schlossinnen';
import { Tier } from '../welt/tiere';
import { gretel, grossmutter, haensel, rotkaeppchen } from '../welt/waldfiguren';
import type { Welt } from '../welt/welt';
import { Buehne3D, V } from './buehne3d';
import type { Buehne } from './station';

const RUF = inhalt.rufe, pi = Math.PI, PODEST = .3;
export class Schloss3D extends Buehne3D implements Buehne {
  private s: Saal; readonly rumpel: Figur; readonly koenigin: Figur; private beiWem = ''; private gaeste: Figur[] = []; private offen = [0, 0, 0]; private versteckt: Figur[] = [];
  constructor(w: Welt, g: Gegend) { super(w, g, 'schloss'); this.s = g.gruppe.userData.saal; this.rumpel = g.figur(new ModellFigur(RUMPELSTILZCHEN), 1.7, -6.2, -.35, PODEST); this.koenigin = g.figur(new ModellFigur(KOENIGIN), 2.9, -5.9, -.5, 0); this.rumpel.userData.starr = this.koenigin.userData.starr = true; this.ruhe(); }
  protected h() { return 0; }
  private golden = () => istFertig(this.id) ? 3 : spiel.stand.kammern;
  private ruhe() { const n = this.golden(); for (let i = 0; i < 3; i++) this.s.gold(i, i < n ? 1 : 0); this.tore(true); this.s.faden.visible = false; this.s.tempo = istFertig(this.id) ? 1.6 : .35; this.s.glanz = [.14, .2, .27, .42][n]; this.s.bild(); this.platz(); for (let i = 0; i < Math.min(2, n); i++) this.inselFuer(i); this.rumpel.jubel = this.koenigin.jubel = 0; }
  private platz() { this.hin(this.rumpel, 1.35, -5.75, -.25, PODEST); this.hin(this.koenigin, 2.85, -6, -.5); }
  private inselFuer(i: number) { this.insel(i, -9, SI.kammern[i].z, i ? 9 : 6); }
  /** Das Gitter einer Kammer hebt sich, sobald sie an der Reihe ist. */
  private tore(sofort = false) { const bis = istFertig(this.id) ? 3 : Math.max(spiel.stand.teil.schloss ?? 0, spiel.stand.kammern); SI.kammern.forEach((k, i) => { const z = i < bis ? 1 : 0; if (z === this.offen[i] && !sofort) return; const a = sofort ? z : this.offen[i], G = this.s.gitter[i]; this.offen[i] = z; void this.w.verlauf(sofort ? .01 : 1.4, t => { G.position.y = (a + (z - a) * t) * (k.h - .25); }); }); }
  private davor() { const s = this.w.spieler; this.platz(); s.visible = true; s.tempo = 0; s.position.set(-.7, 0, -3.8); s.rotation.set(0, 2.75, 0); }
  async ansicht(n: string, panel: boolean) {
    const w = this.w, neu = n !== this.bild; this.nr++; this.bild = n; w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; this.rufeWeg(); this.beiWem = ''; this.s.faden.visible = false; this.tore(); if (neu && n !== 'fest') this.gaesteWeg(); if (neu) this.davor();
    if (n === 'tore') { w.spieler.visible = false; await w.kameraFahrt(V(1.2, 2.7, 6.6), V(-9, 1.7, 3), 1.8); return; }
    if (n === 'weben') { w.spieler.visible = false; await w.kameraFahrt(V(-3.2, 2.6, 5.6), V(-3.6, 1.95, -7), 1.5); return; }
    if (n === 'fest') { await w.kameraFahrt(V(0, 3.3, 9.6), V(0, 1.5, -5), 1.6); return; }
    if (panel) await w.kameraFahrt(V(-.6, 1.9, -1.6), V(1.7, 1.15, -6), 1.4); else await w.kameraFahrt(V(-1.7, 2.1, -.2), V(1, 1.35, -6), 1.4);
  }
  redet(wer: string) {
    const k = wer === 'Königin', i = this.gaeste.find(f => f.userData.igel); if (wer === 'Igel') { if (i) { i.redet = 2.6; if (this.beiWem !== wer) { this.beiWem = wer; void this.w.kameraFahrt(V(.2, 1.3, 4.2), i.position.clone().setY(.75), 1.2); } } return; } const f = k ? this.koenigin : this.rumpel; f.redet = 2.6; if (this.beiWem === wer) return; this.beiWem = wer;
    if (this.bild === 'fest') { void this.w.kameraFahrt(V(0, 1.9, .4), f.position.clone().setY(k ? 1.35 : .95), 1.2); return; } if (this.bild !== 'erzaehlen') return;
    if (k) void this.w.kameraFahrt(V(1.1, 1.75, -2.9), V(2.75, 1.2, -6), 1.2); else void this.w.kameraFahrt(V(1.05, 1.5, -2.7), V(1.4, 1.1, -5.8), 1.2);
  }
  ende() { this.nr++; this.bild = ''; this.rufeWeg(); this.gaesteWeg(); this.ruhe(); this.w.setzen(0, -2.8, pi, 0); this.w.kameraFolgen(); this.w.spieler.visible = true; this.w.steuerbar = true; }
  nachher() { if (this.bild === '') this.ruhe(); }
  // ---- Welche Kammer? ------------------------------------------
  torWo(i: number) { const k = SI.kammern[i]; return this.punkt(() => V(-8.8, k.h * .5, k.z)); }
  torZu(i: number) { const G = this.s.gitter[i], k = SI.kammern[i]; void this.zeit(.5, t => { G.position.z = k.z + Math.sin(t * 25) * .06 * (1 - t); }); }
  async durchTor(_: number, i: number) { const k = SI.kammern[i], G = this.s.gitter[i], y = G.position.y; this.w.funkeln(V(-8.8, k.h * .5, k.z), 40, 2); await this.zeit(.8, t => { G.position.y = y + Math.sin(t * pi) * k.h * .5; }); G.position.y = y; }
  // ---- Spinnen und weben ---------------------------------------
  teppich() { this.s.bild(); }
  /** Das Rad schnurrt, ein Goldfaden läuft zum Webstuhl, und das Bild der Idee wandert mit. */
  async faden(z: string) {
    const f = this.s.faden, g = f.geometry as THREE.TubeGeometry, n = g.index!.count, kurve = g.parameters.path, p = V(1.1, 2.1, -6.8), e = schild(z, 'ruf ideenruf', this.punkt(() => p)), m = this.nr, d = einstellungen.ruhig ? .5 : 1.25; f.visible = true; this.s.tempo = 11; this.rumpel.redet = 1.2;
    try { await this.zeit(d, t => { g.setDrawRange(0, Math.floor(n * Math.min(1, t * 1.15) / 36) * 36); kurve.getPoint(Math.min(1, t * 1.1), p); }); if (m === this.nr) this.w.funkeln(V(-4.4, 2.2, -7), 34, 2); } finally { weg(e); this.s.tempo = .8; f.visible = false; g.setDrawRange(0, Infinity); }
  }
  /** Eine Kammer ist geschafft: Ihr Stroh wird zu Gold, und ein Stück Farbe kehrt zurück. */
  async kammerFertig(n: number) {
    const w = this.w, m = ++this.nr, k = SI.kammern[n - 1]; this.bild = 'kammer'; w.versatzZiel = 0; w.spieler.visible = false; this.s.gold(n - 1, 0); await w.kameraFahrt(V(-7.4 + n * .75, 1.5 + n * .22, k.z + .5 + n * .1), V(-10.6, k.h * .37, k.z), 1.5); if (m !== this.nr) return; if (n < 3) this.inselFuer(n - 1); else { const v = u.uWellen.value[2]; v.set(-9, k.z, 0); void w.verlauf(1.6, t => { v.z = 8 * t; }); }
    for (let i = 0; i < 6; i++) setTimeout(() => { if (m === this.nr) w.funkeln(V(-9.5, .5 + i * k.h * .13, k.z + (i % 2 ? .6 : -.6)), 34, 2.2); }, 300 + i * 600); await this.zeit(einstellungen.ruhig ? .6 : 4.2, t => this.s.gold(n - 1, einstellungen.ruhig ? Math.round(t) : t)); if (m !== this.nr) return; this.ruf(RUF.gold, () => V(-9, k.h * .8, k.z), 2.2); await warte(1.3);
  }
  // ---- Das Schloss wird golden ---------------------------------
  async verwandeln() {
    const w = this.w; await this.kammerFertig(3); const m = this.nr; w.steuerbar = false; this.davor(); await w.kameraFahrt(V(0, 3.4, 7), V(-.4, 2.4, -7), 1.6); if (m !== this.nr) return; this.s.tempo = 14; this.ruf(RUF.schnurr, () => V(-.6, 4, -6.8), 2.6); void w.farbwelle(2, SI.rad.x, SI.rad.z, 60); this.s.glanz = .42;
    for (let i = 0; i < 9; i++) setTimeout(() => { if (m === this.nr) w.funkeln(V((i % 3 - 1) * 4, 2 + (i % 4), -7 + i * 1.3), 46, 3.4); }, 500 + i * 420); await this.zeit(einstellungen.ruhig ? 1.4 : 4.6, () => {}); if (m !== this.nr) return; this.rumpel.jubel = 2.4; this.koenigin.jubel = 1.8; w.spieler.jubel = 2; this.s.bild(); await w.kameraFahrt(V(-2.6, 2.3, -1.2), V(-4.4, 2, -7.4), 1.8); await warte(1.6); this.s.tempo = 1.6; if (m === this.nr) this.bild = 'erzaehlen';
  }
  // ---- Das Fest ------------------------------------------------
  private gaesteWeg() { for (const f of this.gaeste) { this.g.figuren.splice(this.g.figuren.indexOf(f), 1); wegwerfen(f); f.removeFromParent(); } this.gaeste = []; for (const f of this.versteckt) f.visible = true; this.versteckt = []; }
  async fest() {
    await this.ansicht('fest', false); const m = this.nr, w = this.w; this.hin(this.rumpel, -.95, -3.6, .15); this.hin(this.koenigin, 1.15, -4, -.15); w.spieler.visible = true; w.spieler.position.set(.1, 0, -2.9); w.spieler.rotation.set(0, 0, 0); this.versteckt = this.g.figuren.filter(f => f !== this.rumpel && f !== this.koenigin && f !== w.spieler && f.visible); for (const f of this.versteckt) f.visible = false; const i = igel(); i.userData.igel = true; const geiss = (k: string, g?: number) => { const t = g ? new Tier('geiss', false, k, g) : new Tier('geiss', false, k); t.grast = false; return t; };
    const liste: [Figur, number, number][] = [[prinzessin(), -2.5, -2.2], [heinrich(), -3.9, -3.2], [frosch(), -1.9, -.2], [geiss('geissenmutter'), -5.7, -3.4], [rotkaeppchen(), 2.5, -2.4], [grossmutter(), 3.8, -3.4], [haensel(), 3.5, -1.3], [gretel(), 4.7, -2], [rapunzel(), -3.6, -.9], [koenigssohn(), -5, -1.6], [frauHolle(), -5.3, .6], [zwerg(), -3.9, .9], [dornroeschen(), 2.9, .3], [rosenprinz(), 4.2, .1], [weiseFrau(), 4.4, 1.7], [koch(), -4.6, 2.4], [hund(), 2.4, 1.9], [katze(), 3.3, 2.7], [hahn(), 2, 3.1], [kater(), -2.5, 2.5], [i, -1.9, 1.4]];
    for (const [f, x, z] of liste) { f.position.set(x, 0, z); f.rotation.y = -x * .11; f.userData.starr = true; f.visible = false; this.g.gruppe.add(f); this.g.figuren.push(f); this.gaeste.push(f); }
    for (const [n, f] of this.gaeste.entries()) { if (m !== this.nr) return; f.visible = true; f.jubel = 1.2; if (n % 2 === 0) w.funkeln(f.position.clone().setY(1.2), 14, 1.6); if (!einstellungen.ruhig) await warte(.16); }
    this.ruf(RUF.hoch, () => V(0, 3.6, -3), 2.6); for (const f of [...this.gaeste, this.rumpel, this.koenigin, w.spieler]) f.jubel = 2.4; for (let k = 0; k < 8; k++) setTimeout(() => { if (m === this.nr) w.funkeln(V((k % 4 - 1.5) * 3, 4.4 + (k % 3), -3 + (k % 5)), 46, 3.6); }, k * 330); await w.kameraFahrt(V(0, 2.7, 6.6), V(0, 1.5, -4), 2.6); await warte(.6);
  }
}
