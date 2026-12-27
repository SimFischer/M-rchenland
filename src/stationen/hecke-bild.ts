// Was man bei Station 7 sieht: In der Hecke hängen Wörter in Dornenkränzen. Falsche werden abgeschnitten, neue blühen auf, und am Ende weichen die Dornen zur Seite.
import * as THREE from 'three';
import inhalt from '../inhalte/station7-hecke.yaml';
import { istFertig, spiel } from '../kern/spielstand';
import { warte } from '../ui/ui';
import type { Figur } from '../welt/figuren';
import type { Gegend } from '../welt/gegend';
import { rosenprinz, weiseFrau } from '../welt/grimmfiguren';
import { SH, WORTE, type Schlosshof } from '../welt/schlosshof';
import type { Welt } from '../welt/welt';
import { Buehne3D, V } from './buehne3d';
import type { Buehne } from './station';

const RUF = inhalt.rufe, Z = SH.hecke, pi = Math.PI;
export class Hecke3D extends Buehne3D implements Buehne {
  private sh: Schlosshof; readonly prinz: Figur; readonly frau: Figur; private beiWem = ''; private koerper: { an: boolean; schalten(an: boolean): void }; private n = 0;
  constructor(w: Welt, g: Gegend) {
    super(w, g, 'hecke'); this.sh = g.gruppe.userData.sh; this.koerper = g.gruppe.userData.heckenkoerper; this.prinz = g.figur(rosenprinz(), 2.5, 12.2, -.5); this.frau = g.figur(weiseFrau(), -2.7, 12, .5); this.prinz.userData.starr = this.frau.userData.starr = true; this.ruhe();
  }
  /** Zustand zum Herumlaufen. Nach der Rettung wartet die weise Frau am Brunnen, nach dem Erwachen steht der Königssohn bei Dornröschen. */
  private ruhe() {
    const f = istFertig(this.id), wach = spiel.stand.gesehen.includes('schlosshof'); this.kraenze(false); this.sh.lagen(f ? 4 : 0, 0); this.sh.bluehen(f ? 1 : 0); this.sh.torfluegel(f ? 1 : 0); this.koerper.schalten(!f); this.prinz.jubel = this.frau.jubel = 0;
    if (wach) this.hin(this.prinz, SH.bett.x + 3, SH.bett.y + 2.5, -.1); else this.hin(this.prinz, 2.6, 12.4, -.5); if (f) this.hin(this.frau, -2.7, -8.6, .5); else this.hin(this.frau, -2.8, 12.2, .5);
  }
  ort() { return this.prinz.position; }
  private kraenze(an: boolean) { this.sh.worte.forEach(k => { k.kranz.visible = an; k.kranz.scale.setScalar(1); k.kranz.rotation.z = 0; k.rosen.scale.setScalar(.001); }); }
  /** Der Königssohn und die weise Frau stehen vor der Hecke, das Kind davor. */
  private davor() { const s = this.w.spieler; this.hin(this.prinz, 2.5, 12.2, -.5); this.hin(this.frau, -2.6, 12, .5); s.visible = true; s.tempo = 0; s.position.set(-.1, this.h(-.1, 14.6), 14.6); s.rotation.set(0, pi, 0); }
  async ansicht(n: string, panel: boolean) {
    const w = this.w, neu = n !== this.bild; this.nr++; this.bild = n; w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; this.rufeWeg(); this.beiWem = '';
    if (n === 'hecke') { if (neu) { this.davor(); this.hin(this.prinz, 3.9, 11.6, -.9); this.hin(this.frau, -3.9, 11.6, .9); w.spieler.visible = false; this.sh.torfluegel(0); this.sh.bluehen(0); } await w.kameraFahrt(V(0, 2.75, 17.4), V(0, 2.5, 9), 1.4); return; }
    if (neu) { this.kraenze(false); this.davor(); } if (panel) await w.kameraFahrt(V(-1.4, 2.1, 17.4), V(.4, 1.55, 11), 1.4); else await w.kameraFahrt(V(-2.6, 2.4, 19.6), V(.2, 2.3, 9.5), 1.4);
  }
  redet(wer: string) {
    const p = wer.includes('sohn'); (p ? this.prinz : this.frau).redet = 2.6; if (this.bild !== 'erzaehlen' || this.beiWem === wer) return; this.beiWem = wer;
    if (p) void this.w.kameraFahrt(V(1.5, 1.75, 16.2), V(2.2, 1.25, 12), 1.2); else void this.w.kameraFahrt(V(-1.6, 1.75, 16), V(-2.35, 1.25, 11.9), 1.2);
  }
  ende() { const s = this.w.spieler.position; this.nr++; this.bild = ''; this.rufeWeg(); this.ruhe(); if (Math.abs(s.x) < 1.5 && s.z > 12) this.w.setzen(-.5, 15, pi); this.w.kameraFolgen(); this.w.spieler.visible = true; this.w.steuerbar = true; }
  nachher() { if (this.bild === '') this.ruhe(); }
  // ---- Wörter schneiden ----------------------------------------
  private mitte = (i: number) => V(...WORTE[i]);
  wortWo(i: number) { const p = this.mitte(i); p.z += .25; return this.punkt(() => p); }
  ranke(n: number, sofort: boolean) { this.n = n; this.sh.lagen(n, sofort ? 0 : 1); this.kraenze(true); const m = this.nr; this.sh.worte.forEach((k, i) => { k.kranz.scale.setScalar(.01); void this.zeit(.5 + i * .12, t => { if (m === this.nr) k.kranz.scale.setScalar(Math.max(.01, 1 - (1 - t) ** 3)); }); }); }
  /** Ein echtes Märchenwort getroffen: Die Ranke wuchert kurz über das Wort. */
  waechst(i: number) { const k = this.sh.worte[i].kranz; this.ruf(RUF.waechst, () => this.mitte(i).setY(WORTE[i][1] + 1), 2); void this.zeit(1.1, t => { const s = Math.sin(t * pi); k.scale.set(1 + s * .22, 1 + s * .3, 1 + s); k.rotation.z = Math.sin(t * 22) * .07 * (1 - t); }); }
  geschnitten(i: number) { const k = this.sh.worte[i].kranz; this.w.funkeln(this.mitte(i), 26, 1.7); this.ruf(RUF.schnipp, () => this.mitte(i).setY(WORTE[i][1] + .95), 1.3); void this.zeit(.7, t => { k.rotation.z = Math.sin(t * 16) * .12 * (1 - t); }); }
  ersetzt(i: number) { const { rosen } = this.sh.worte[i]; this.w.funkeln(this.mitte(i), 36, 1.9); this.insel(1, 0, Z + 1, 2.5 + this.n * 1.4); void this.zeit(.9, t => { rosen.scale.setScalar(Math.max(.001, Math.min(1.12, t * 1.5) - Math.max(0, t - .75) * .48)); }); }
  async rankeFertig(n: number) { this.n = n; this.prinz.jubel = this.frau.jubel = 1.2; this.insel(1, 0, Z + 1, 3 + n * 1.6); await this.zeit(.9, t => { this.sh.worte.forEach((k, i) => { k.kranz.scale.setScalar(Math.max(.01, 1 - t * t)); k.kranz.rotation.z = t * (i % 2 ? 1 : -1); }); }); this.sh.worte.forEach(k => { k.kranz.visible = false; }); this.sh.lagen(n, 1); }
  // ---- Die Hecke blüht -----------------------------------------
  async verwandeln() {
    const w = this.w, sh = this.sh; w.steuerbar = false; w.versatzZiel = 0; this.rufeWeg(); this.kraenze(false); this.bild = 'schluss'; const m = ++this.nr; this.davor(); sh.lagen(4, 1); this.hin(this.prinz, 3, 13, -2.6); this.hin(this.frau, -3, 13, 2.6);
    await w.kameraFahrt(V(0, 3.6, 23), V(0, 3.6, 8), 1.2); void w.farbwelle(0, 0, Z, 130); for (let i = 0; i < 6; i++) setTimeout(() => { if (m === this.nr) w.funkeln(V((i % 2 ? 1 : -1) * (1 + i), 1.5 + (i % 3), Z + 1.4), 34, 2.4); }, i * 420); await this.zeit(4.4, t => sh.bluehen(t)); if (m !== this.nr) return; sh.bluehen(1);
    this.prinz.jubel = 1.6; this.w.spieler.jubel = 1.6; this.ruf(RUF.offen, () => V(0, 5.4, Z), 3); void this.zeit(2.6, t => sh.torfluegel(t * t * (3 - 2 * t))); await w.kameraFahrt(V(0, 2.7, 13.4), V(0, 3.4, 0), 2.4); await w.kameraFahrt(V(0, 3, 6.4), V(0, 5, -18), 2.4); if (m !== this.nr) return; await warte(1.2);
    w.versatzZiel = 0; this.davor(); this.w.spieler.rotation.y = pi - .5; await w.kameraFahrt(V(-1.6, 2.4, 19), V(.2, 2.6, 9), 1.6); if (m === this.nr) this.bild = 'erzaehlen';
  }
}
