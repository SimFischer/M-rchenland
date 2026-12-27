// Was man bei Station 3 sieht: der verkleidete Wolf vor Großmutters Haus, seine Flucht und die beiden Lichtungen.
import { aschenputtel, gretel, grossmutter, heinrich, hexe, koenigin, rotkaeppchen } from '../welt/grimmfiguren';
import * as THREE from 'three';
import inhalt from '../inhalte/station3-waldweg.yaml';
import { istFertig } from '../kern/spielstand';
import { warte } from '../ui/ui';
import { type Figur } from '../welt/figuren';
import type { Gegend } from '../welt/gegend';
import { Tier } from '../welt/tiere';
import { WALD, type Wald } from '../welt/wald';
import { verkleideterWolf, VERKLEIDUNG } from '../welt/waldfiguren';
import type { Welt } from '../welt/welt';
import { Buehne3D, V } from './buehne3d';
import type { Buehne } from './station';

const { x: WX, y: WZ } = WALD.wolf, { x: MX, y: MZ } = WALD.mitte, TUER = V(WALD.haus.x, 0, WALD.haus.y + 2.9), RUF = inhalt.rufe, ORT = [WALD.hell, WALD.dunkel];
/** Plätze auf den Lichtungen, je Lichtung drei. */
const PLATZ = [[-1.25, .5], [1.2, .7], [0, -.9]];
export class Waldweg3D extends Buehne3D implements Buehne {
  private wald: Wald; private rot: Figur; private oma: Figur; private wolf: Figur; private leute: Figur[]; private stuecke: { o: THREE.Object3D; eltern: THREE.Object3D; p: THREE.Vector3 }[]; private gefallen = 0; private stehen: number[] = [0, 0];
  constructor(w: Welt, g: Gegend) {
    super(w, g, 'waldweg'); this.wald = g.gruppe.userData.wald; this.rot = g.figur(rotkaeppchen(), WALD.rot.x, WALD.rot.y, -.4); this.wolf = g.figur(verkleideterWolf(), WX, WZ, .1); this.stuecke = VERKLEIDUNG.map(n => { const o = this.wolf.teile[n]; return { o, eltern: o.parent!, p: o.position.clone() }; });
    const fern = <T extends Figur>(f: T, x = MX, z = MZ) => { g.figur(f, x, z, 0, undefined, false); f.visible = false; f.userData.starr = true; return f; }; this.oma = fern(grossmutter()); this.leute = [gretel(), koenigin(), heinrich(), hexe(), aschenputtel(), new Tier('wolf', false, 'grau')].map(f => fern(f)); this.ruhe();
  }
  /** So steht alles, wenn gerade nichts geschieht. */
  private ruhe() {
    const fertig = istFertig(this.id); this.hin(this.rot, WALD.rot.x, WALD.rot.y, -.4); this.oma.visible = false; for (const f of this.leute) f.visible = false; this.stehen = [0, 0]; this.wald.tuer.rotation.y = 0;
    this.hin(this.wolf, WX, WZ, .1); this.wolf.visible = !fertig; this.verkleidung(0);
  }
  /** Zieht den Wolf an oder aus: n Stücke liegen schon am Boden. */
  verkleidung(n: number) { this.gefallen = n; this.stuecke.forEach((s, i) => { if (s.o.parent !== s.eltern) s.eltern.add(s.o); s.o.position.copy(s.p); s.o.rotation.set(0, 0, 0); s.o.scale.setScalar(this.bild === 'wolfOhne' ? .0001 : 1); if (i < n) this.ablegen(i); }); }
  private bodenplatz(i: number) { const x = WX + [-1.15, 1.2, -.75, .85][i], z = WZ + [.9, .7, 1.7, 1.55][i]; return V(x, this.h(x, z) + .05, z); }
  private ablegen(i: number) { const { o } = this.stuecke[i]; this.g.gruppe.attach(o); o.position.copy(this.bodenplatz(i)); o.scale.set(1, .22, 1); o.rotation.set(0, i * 1.3, 0); }
  async ansicht(n: string, panel: boolean) {
    const w = this.w, neu = n !== this.bild; this.nr++; this.bild = n; w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; this.rufeWeg(); if (neu) this.ruhe(); w.spieler.visible = n === 'erzaehlen'; const y = this.h(WX, WZ); let k: [THREE.Vector3, THREE.Vector3];
    if (n === 'wolf' || n === 'wolfOhne') { this.wolf.visible = true; if (n === 'wolfOhne') this.stuecke.forEach(s => { s.o.scale.setScalar(.0001); }); this.hin(this.rot, WX + 2.7, WZ + 1.5, -1.1); this.rot.blickZiel = null; k = [V(WX + .5, y + 1.95, WZ + 5.7), V(WX + .5, y + 1.15, WZ)]; this.insel(1, WX, WZ, 5); }
    else if (n === 'lichtung') { this.wolf.visible = false; this.hin(this.rot, MX + 4.6, MZ + 1.8, -1.9); const b = this.h(MX, MZ); k = [V(MX, b + 4.3, MZ + 10.2), V(MX, b + .7, MZ - 5.4)]; this.insel(2, MX, MZ - 4, 11); }
    else { if (!neu) this.hin(this.rot, WALD.rot.x, WALD.rot.y, -.4); w.spieler.position.set(-.5, this.h(-.5, 6.3), 6.3); w.spieler.rotation.y = 2.4; const b = this.h(0, 6); k = [V(-.3, b + 2.3, 10), V(1, b + 1.05, 3.4)]; }
    await w.kameraFahrt(k[0], k[1], 1.5);
  }
  ende() { this.nr++; this.bild = ''; this.rufeWeg(); this.ruhe(); this.w.kameraFolgen(); this.w.spieler.visible = true; this.w.steuerbar = true; }
  redet(wer: string) { const f = { 'Rotkäppchen': this.rot, 'Großmutter': this.oma, 'Falsche Großmutter': this.wolf, 'Wolf': this.wolf }[wer]; if (f) f.redet = 2.6; }
  nachher() { this.wald.bunt(1); if (this.bild === '') this.ruhe(); }
  // ---- Der Wolf und seine Verkleidung -------------------------
  /** Eine Lüge ist widerlegt: Das nächste Stück fliegt im Bogen zu Boden. */
  async entlarvt(i: number) {
    const w = this.w, f = this.wolf; this.insel(1, WX, WZ, 6 + i * 2.2); this.rot.jubel = 1.4; if (this.bild === 'wolfOhne' || i >= this.stuecke.length) { this.ruf('Grrr!', () => V(WX, this.h(WX, WZ) + 2.5, WZ)); await this.zeit(.7, t => { f.position.x = WX + Math.sin(t * 40) * .05 * (1 - t); }); return; }
    const { o } = this.stuecke[i], e = this.bodenplatz(i); await this.zeit(.5, t => { f.rotation.z = Math.sin(t * 26) * .05; }); f.rotation.z = 0; this.g.gruppe.attach(o); const a = o.position.clone(), r = o.rotation.clone(); w.funkeln(f.position.clone().setY(f.position.y + 1.5), 34, 2.4); this.ruf(RUF.verkleidung[i], () => f.position.clone().setY(f.position.y + 2.5));
    await this.zeit(1, t => { o.position.lerpVectors(a, e, t).y += Math.sin(t * Math.PI) * 1.5; o.rotation.set(r.x + t * (1 - t) * 5, r.y + (i * 1.3 - r.y) * t, 0); o.scale.y = 1 - .78 * Math.max(0, t * 2 - 1); }); this.ablegen(i); this.gefallen = i + 1; f.redet = 1.4;
  }
  /** Er hat ausnahmsweise die Wahrheit gesagt und freut sich darüber. */
  async wahr() { const f = this.wolf; f.redet = 1.6; this.ruf(RUF.wahr, () => f.position.clone().setY(f.position.y + 2.5), 1.8); await this.zeit(.8, t => { f.position.y = this.h(WX, WZ) + Math.abs(Math.sin(t * 6.3)) * .1; }); }
  // ---- Figuren auf der hellen und der dunklen Lichtung --------
  torWo(i: number) { const o = ORT[i]; return this.punkt(() => V(o.x, this.h(o.x, o.y) + 3.3, o.y)); }
  torZu() { const f = this.leute.find(x => x.visible && Math.abs(x.position.z - MZ) < .3); if (f) { const r = f.rotation.y; void this.zeit(.6, t => { f.rotation.y = r + Math.sin(t * 19) * .35 * (1 - t); }); } }
  async karteZeigen(i: number) {
    if (i === 0) this.stehen = [0, 0]; const f = this.leute[i]; if (f.visible) await this.zeit(.2, t => { f.scale.setScalar(1 - t); }); const x = MX - 5.5; this.hin(f, x, MZ + 2.4, 1.2); f.scale.setScalar(1); await this.geh(f, MX, MZ, 3.6); await this.drehe(f, 0); f.redet = 1.2;
  }
  async durchTor(i: number, tor: number) { const f = this.leute[i], o = ORT[tor], [a, b] = PLATZ[this.stehen[tor]++ % 3], x = o.x + a, z = o.y + b; await this.geh(f, x, z, 3); this.w.funkeln(V(x, this.h(x, z) + 1.2, z), 26, 1.8); void this.drehe(f, tor ? .25 : -.25); }
  karteFertig(i: number) { this.leute[i].jubel = 1.3; }
  // ---- Der Wolf flieht, die Großmutter kommt frei -------------
  async verwandeln() {
    const w = this.w; w.versatzZiel = 0; w.steuerbar = false; w.spieler.visible = false; for (const f of this.leute) f.visible = false; const y = this.h(TUER.x, TUER.z), t = this.wald.tuer; this.bild = 'schluss'; this.verkleidung(4); this.wolf.visible = true; this.hin(this.wolf, WX, WZ, .1); this.stuecke.forEach(s => { s.o.visible = false; }); this.hin(this.rot, WX + 5, WZ + 3, -1);
    await w.kameraFahrt(V(WX + 2, y + 2.7, WZ + 8.5), V(WX + 2, y + 1.2, WZ - 1), 1.6); this.ruf(RUF.flucht, () => this.wolf.position.clone().setY(y + 2.5)); this.wolf.jubel = .6; await this.geh(this.wolf, WX - 7, WZ + 1.2, 5); this.wolf.visible = false; this.stuecke.forEach(s => { s.o.visible = true; });
    await this.geh(this.rot, TUER.x + .9, TUER.z + 1, 3); this.ruf(RUF.schrank, () => V(TUER.x, y + 2.9, TUER.z - .6)); await this.zeit(.7, q => { t.rotation.y = -1.9 * q; }); const o = this.oma; this.hin(o, TUER.x, TUER.z - .5, 0); await this.geh(o, TUER.x - .1, TUER.z + 1.3, 1.3); void this.drehe(this.rot, -1.4); await this.drehe(o, 1.3); o.jubel = this.rot.jubel = 2.2; w.funkeln(V(TUER.x + .4, y + 1.3, TUER.z + 1.2), 70, 3.4); await warte(1.2);
    this.nachher(); const welle = w.farbwelle(0, 2, 0, 90); await w.kameraFahrt(V(-3, y + 8.5, 17), V(4, y + 1.5, -8), 4.5); await welle; w.spieler.visible = true; w.spieler.position.set(TUER.x - 1.9, this.h(TUER.x - 1.9, TUER.z + 2.6), TUER.z + 2.6); w.spieler.rotation.y = 2.3; await w.kameraFahrt(V(TUER.x + 1, y + 2.3, TUER.z + 6.4), V(TUER.x + .1, y + 1.05, TUER.z + .6), 2.2); void this.drehe(o, -.5); void this.drehe(this.rot, -.6); this.bild = 'erzaehlt';
  }
}
