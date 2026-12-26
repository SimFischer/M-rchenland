// Was man bei Station 6 sieht: Rapunzel lässt ihren Zopf herab, das Kind klettert Stufe für Stufe hinauf. Oben öffnet sich der Blick auf das ganze Land.
import * as THREE from 'three';
import inhalt from '../inhalte/station6-turm.yaml';
import { istFertig, STATIONEN } from '../kern/spielstand';
import { warte } from '../ui/ui';
import { koenigssohn, rapunzel } from '../welt/bergfiguren';
import type { Figur } from '../welt/figuren';
import type { Gegend } from '../welt/gegend';
import { TURM } from '../welt/turm';
import type { Welt } from '../welt/welt';
import { ZB, type Zauberberge } from '../welt/zauberberge';
import { Buehne3D, V } from './buehne3d';
import type { Buehne } from './station';

const pi = Math.PI, RUF = inhalt.rufe, { x: TX, y: TZ } = ZB.turm, KZ = TZ + TURM.zopf + .42, RADIUS = 128;
export class Turm3D extends Buehne3D implements Buehne {
  private zb: Zauberberge; readonly rapunzel: Figur; readonly sohn: Figur; private n = 0; private rutsch = 0; private klettert = false; private alteBewegung: Figur['bewegung']; private traeger: Figur | null = null; private unten = false;
  constructor(w: Welt, g: Gegend) {
    super(w, g, 'turm'); this.zb = g.gruppe.userData.berge; const y = this.sims(); this.rapunzel = g.figur(rapunzel(), TX - .45, TZ + 2.5, 0, y, false); this.rapunzel.userData.starr = true; this.sohn = g.figur(koenigssohn(), TX + 2.1, TZ + 4.4, -.6); this.sohn.userData.starr = true; g.aufraeumer.push(() => this.loslassen()); this.ruhe();
  }
  private get fuss() { return this.zb.turmBoden; }
  private sims() { return this.fuss + TURM.sims; }
  private ruhe() { const fertig = istFertig(this.id); this.loslassen(); this.rapunzel.jubel = this.sohn.jubel = 0; this.hin(this.rapunzel, TX - .45, TZ + 2.5, .15, this.sims()); this.hin(this.sohn, TX + 2.1, TZ + 4.4, fertig ? .3 : -.6); this.unten = fertig; this.zb.turm.laenge(fertig ? 1 : 0); this.zb.turm.halten(fertig ? 9 : 0); this.n = 0; this.rutsch = 0; }
  /** Hier steht der Königssohn. */
  ort() { return this.sohn.position; }
  private greifen() { const s = this.w.spieler; if (this.traeger === s) return; this.loslassen(); this.traeger = s; this.alteBewegung = s.bewegung; s.bewegung = (f, dt) => { this.alteBewegung?.(f, dt); const t = f.zeit * (this.klettert ? 7 : .8), k = this.klettert ? .5 : .06; f.teile.armL.rotation.x = -2.5 + Math.sin(t) * k; f.teile.armR.rotation.x = -2.5 - Math.sin(t) * k; f.teile.beinL.rotation.x = -.45 - Math.sin(t) * k; f.teile.beinR.rotation.x = -.15 + Math.sin(t) * k; }; }
  private loslassen() { if (this.traeger) this.traeger.bewegung = this.alteBewegung; this.traeger = null; this.klettert = false; }
  private hoeheVon(n: number) { return n ? this.fuss + TURM.stufe(n) - .1 : this.h(TX, KZ + .3); }
  private setzen(n: number) { const s = this.w.spieler; s.visible = true; s.tempo = 0; s.position.set(TX, this.hoeheVon(n), n ? KZ : KZ + .35); s.rotation.set(0, pi, 0); if (n) this.greifen(); else this.loslassen(); }
  private sicht(n: number, d: number) { const y = this.hoeheVon(n); return this.w.kameraFahrt(V(TX + 2.3, y + 1.9 + n * .06, KZ + 5.6), V(TX, y + 1.35 + n * .05, KZ - .5), d); }
  async ansicht(n: string, panel: boolean) {
    const w = this.w, neu = n !== this.bild; this.nr++; this.bild = n; w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; this.rufeWeg(); const s = w.spieler, y = this.sims();
    if (n === 'zopf') {
      if (neu) { this.setzen(this.n); this.zb.turm.halten(this.n); if (!this.unten) { this.zb.turm.laenge(0); void w.kameraFahrt(V(TX + 3.4, this.fuss + 5.4, KZ + 7.4), V(TX, this.fuss + 4.6, TZ + 2), 1.3); this.sohn.jubel = 1.2; this.ruf(RUF.sohn, () => this.sohn.position.clone().setY(this.sohn.position.y + 2.2), 3.2); await this.zeit(1.6, () => {}); this.rapunzel.redet = 2; await this.zeit(1.5, t => { this.zb.turm.laenge(t * t * (3 - 2 * t)); }); this.zb.turm.laenge(1); this.unten = true; } }
      await this.sicht(this.n, 1.1);
    } else if (n === 'oben' || (n === 'erzaehlen' && this.n === 9)) { this.obenStehen(); await w.kameraFahrt(V(TX + (panel ? 1.6 : 2.4), y + 2, TZ + 7), V(TX + .1, y + .95, TZ + 2.5), 1.3); }
    else { if (neu) this.ruhe(); s.visible = true; s.position.set(TX + .3, this.h(TX + .3, KZ + 1.5), KZ + 1.5); s.rotation.y = .9; this.beiWem = ''; if (panel) await w.kameraFahrt(V(TX - 2.7, this.fuss + 1.5, KZ + 5.4), V(TX + .7, this.fuss + 1.6, TZ + 3.9), 1.4); else await w.kameraFahrt(V(TX - 5.2, this.fuss + 1.5, KZ + 10.6), V(TX + .4, this.fuss + 4, TZ + 3), 1.4); }
  }
  private obenStehen() { this.loslassen(); this.n = 9; this.unten = true; this.zb.turm.laenge(1); this.zb.turm.halten(9); const s = this.w.spieler; s.visible = true; s.tempo = 0; s.position.set(TX + .62, this.sims(), TZ + 2.6); s.rotation.set(0, -.75, 0); this.hin(this.rapunzel, TX - .5, TZ + 2.5, .8, this.sims()); }
  ende() { const oben = this.w.spieler.position.y > this.fuss + 1; this.nr++; this.bild = ''; this.rufeWeg(); this.ruhe(); if (oben || this.w.spieler.position.z < KZ + .8) this.w.setzen(TX - 1.4, KZ + 2.2, 2.6); this.w.kameraFolgen(); this.w.spieler.visible = true; this.w.steuerbar = true; }
  private beiWem = '';
  /** Unten am Turm wechselt die Kamera zwischen den beiden, die miteinander sprechen. */
  redet(wer: string) {
    const oben = wer.includes('Rapunzel'), y = this.sims(); (oben ? this.rapunzel : this.sohn).redet = 2.6; if (this.bild !== 'erzaehlen' || this.n === 9 || this.beiWem === wer) return; this.beiWem = wer;
    if (oben) void this.w.kameraFahrt(V(TX + 1.5, y + .1, TZ + 7.6), V(TX - .1, y + .55, TZ + 2.4), 1.3); else void this.w.kameraFahrt(V(TX - 1.7, this.fuss + 1.9, KZ + 5.2), V(TX + 1.2, this.fuss + .75, TZ + 4.4), 1.3);
  }
  nachher() { if (this.bild === '') this.ruhe(); }
  // ---- Klettern und abrutschen -------------------------------
  async stufe(n: number, sofort: boolean) {
    if (sofort) { this.n = n; this.rutsch = 0; this.zb.turm.halten(n); if (this.bild === 'zopf') { this.setzen(n); await this.sicht(n, .8); } return; }
    const s = this.w.spieler, a = s.position.clone(), b = this.hoeheVon(n), m = ++this.nr; this.n = n; this.rutsch = 0; this.greifen(); this.klettert = true; this.zb.turm.halten(n); this.w.funkeln(V(TX, this.fuss + TURM.stufe(n) + .1, KZ - .3), 30, 1.6); void this.sicht(n, 1.3); this.insel(1, TX, KZ, 2 + n * 1.5);
    await this.zeit(1.1, t => { const e = t * t * (3 - 2 * t); s.position.set(a.x + (TX - a.x) * e, a.y + (b - a.y) * e + Math.abs(Math.sin(t * pi * 2)) * .05, a.z + (KZ - a.z) * Math.min(1, t * 3)); s.rotation.set(0, pi, Math.sin(t * pi * 4) * .06); }); if (m !== this.nr) return; this.klettert = false; s.position.set(TX, b, KZ); s.rotation.set(0, pi, 0);
  }
  /** Ein kleines Stück abwärts, nie zurück auf den Boden. */
  async rutscht() {
    const s = this.w.spieler, a = s.position.y, m = ++this.nr; if (!this.n) { this.ruf(RUF.weich, () => V(TX, this.fuss + 1.2, KZ), 1.4); await this.zeit(.7, t => { s.position.y = a + Math.sin(t * pi) * .18; }); if (m === this.nr) s.position.y = this.hoeheVon(0); return; }
    this.rutsch = Math.min(.5, this.rutsch + .24); const b = this.hoeheVon(this.n) - this.rutsch; this.ruf(RUF.rutscht, () => s.position.clone().setY(s.position.y + 1.9), 1.4); this.rapunzel.redet = 1.4; this.klettert = true; await this.zeit(.8, t => { s.position.y = a + (b - a) * (1 - (1 - t) ** 2); s.rotation.z = Math.sin(t * pi * 3) * .1 * (1 - t); }); if (m === this.nr) { this.klettert = false; s.position.y = b; }
  }
  // ---- Der weite Blick ---------------------------------------
  async verwandeln() {
    const w = this.w, y = this.sims(), orte = STATIONEN.filter(s => s.nummer < 6), da = orte.filter(s => istFertig(s.id)); w.steuerbar = false; w.versatzZiel = 0; this.rufeWeg(); this.bild = 'schluss'; const m = ++this.nr; this.obenStehen(); for (const s of orte) this.zb.land.zeige(s.id, false); this.rapunzel.jubel = 1.5; w.spieler.jubel = 1.5;
    await w.kameraFahrt(V(TX + 2.6, y + 1.5, TZ + 6.6), V(TX, y + .4, TZ + 2.4), .9); for (let i = 1; i < 10; i += 2) w.funkeln(V(TX, this.fuss + TURM.stufe(i), KZ - .3), 16, 1.6); void w.farbwelle(0, TX, KZ, RADIUS); await this.zeit(2, () => {});
    await w.kameraFahrt(V(TX + 7.5, y + 5.5, TZ + 3), V(TX - 4, y + 1, TZ - 18), 2.2); await w.kameraFahrt(V(TX + 4.6, y + 4.2, TZ - 5.5), V(TX + 2, y - 9, -92), 2.2); if (m !== this.nr) return;
    // Jeder gerettete Ort leuchtet der Reihe nach auf.
    for (const s of da) { const p = this.zb.land.oben(s.id); this.zb.land.zeige(s.id, true); w.funkeln(p.clone().setY(p.y - 3), 60, 9); this.ruf(s.titel, () => p, 9 - da.indexOf(s) * .8); await this.zeit(.95, () => {}); if (m !== this.nr) return; }
    await warte(1.1); const s = this.zb.land.oben('schloss'); await w.kameraFahrt(V(TX + 4.6, y + 4.6, TZ - 6.5), V(TX + 1, y - 25, -130), 1.8); this.ruf(RUF.schloss, () => s, 6); await warte(.8); this.bild = 'weit';
  }
}
