// Was man bei Station 5 sieht: Mit jedem gelösten Satz klettert ein Tier auf das nächste. Danach das große Konzert und die Flucht der Räuber.
import { raeuber } from '../welt/grimmfiguren';
import * as THREE from 'three';
import inhalt from '../inhalte/station5-raeuberhaus.yaml';
import { istFertig } from '../kern/spielstand';
import { warte } from '../ui/ui';
import { type Figur } from '../welt/figuren';
import { ring } from '../welt/formen';
import type { Gegend } from '../welt/gegend';
import { esel, hahn, hund, katze, note, RUECKEN } from '../welt/musikanten';
import { RHAUS } from '../welt/raeuberhaus';
import { RW, type Raeuberwald } from '../welt/raeuberwald';
import type { Welt } from '../welt/welt';
import { Buehne3D, V } from './buehne3d';
import type { Buehne } from './station';

const pi = Math.PI, RUF = inhalt.rufe, { x: HX, y: HZ } = RW.haus, WAND = HZ + RHAUS.t, FX = HX + RHAUS.fx, TX = HX + RHAUS.tx, TURM = { x: FX - .1, z: WAND + 1.05, b: 1.86 };
const VORHER: [number, number, number][] = [[.6, .7, -.75], [2.2, 1.5, -1], [-.5, .1, -.5], [1.1, 2.3, -.9]], WARTEN: [number, number, number][] = [[-1.6, .5, 1.5], [-1.1, -.35, 1.6], [-1.9, .75, 1.5], [-.7, .95, 1.7]], DANACH: [number, number, number][] = [[7, -.2, -.6], [5.6, .5, -.4], [3.6, .1, -.2], [2.5, .7, -.3]], HOCH = [0, RUECKEN.esel, RUECKEN.esel + RUECKEN.hund, RUECKEN.esel + RUECKEN.hund + RUECKEN.katze];
export class Raeuberhaus3D extends Buehne3D implements Buehne {
  private rw: Raeuberwald; readonly tiere: Figur[]; private raeuber: Figur[]; private noten: THREE.Mesh[]; private ringe: THREE.Mesh[]; private oben = 0;
  constructor(w: Welt, g: Gegend) {
    super(w, g, 'raeuberhaus'); this.rw = g.gruppe.userData.wald; this.tiere = [esel(), hund(), katze(), hahn()].map((f, i) => { const [x, z, b] = VORHER[i]; g.figur(f, x, z, b, undefined, i === 0); f.userData.starr = true; return f; }); this.raeuber = [0, 1, 2].map(i => { const f = g.figur(raeuber(i), TX, WAND, 0, undefined, false); f.visible = false; f.userData.starr = true; return f; });
    const farben = ['#ffd45e', '#ff8a7a', '#8fd0ff', '#a8e28a', '#e6a8ff']; this.noten = Array.from({ length: 15 }, (_, i) => { const m = new THREE.Mesh(note(i), new THREE.MeshBasicMaterial({ color: farben[i % 5], transparent: true, fog: false })); m.visible = false; g.gruppe.add(m); return m; }); this.ringe = farben.slice(0, 4).map(f => { const m = new THREE.Mesh(ring(1, .035, pi * 2, 40), new THREE.MeshBasicMaterial({ color: f, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.visible = false; g.gruppe.add(m); return m; }); this.ruhe();
  }
  /** So steht alles, wenn gerade nichts geschieht. */
  private ruhe() { const fertig = istFertig(this.id); this.oben = 0; for (const m of [...this.noten, ...this.ringe]) m.visible = false; for (const r of this.raeuber) { r.visible = false; r.jubel = 0; } this.tiere.forEach((f, i) => { const [x, z, b] = (fertig ? DANACH : VORHER)[i]; f.jubel = 0; f.userData.flug = 0; this.hin(f, x, z, b); }); this.rw.haus.schatten(fertig ? 2 : 0); this.rw.haus.tuer.rotation.y = fertig ? -1.7 : 0; this.rw.licht(fertig ? 1 : .7); }
  /** Hier warten die Tiere. */
  ort() { return this.tiere[0].position; }
  private fuss() { return this.h(TURM.x, TURM.z); }
  private aufTurm(i: number) { const b = TURM.b, v = i === 0 ? 0 : i === 1 ? -.1 : i === 2 ? -.06 : -.1; return V(TURM.x + Math.sin(b) * v, this.fuss() + HOCH[i], TURM.z + Math.cos(b) * v); }
  private stapeln(n: number) { this.oben = n; this.tiere.forEach((f, i) => { if (i < n) { const p = this.aufTurm(i); this.hin(f, p.x, p.z, TURM.b, p.y); } else { const [x, z, b] = WARTEN[i]; this.hin(f, x, z, b); } }); }
  async ansicht(n: string, panel: boolean) {
    const w = this.w, neu = n !== this.bild, y = this.rw.hausBoden; this.nr++; this.bild = n; w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; this.rufeWeg(); w.spieler.visible = n === 'erzaehlen'; let k: [THREE.Vector3, THREE.Vector3]; const fertig = istFertig(this.id);
    if (n === 'turm') { if (neu) { this.ruhe(); this.rw.haus.schatten(0); this.rw.haus.tuer.rotation.y = 0; this.stapeln(this.oben); } k = panel ? [V(1.2, y + 2.3, 6.9), V(.75, y + 1.65, WAND)] : [V(.9, y + 2.8, 8), V(.9, y + .95, WAND)]; this.insel(1, TURM.x, TURM.z + 1, 5.5); }
    else if (n === 'vorstellung') { this.rw.haus.schatten(0); this.rw.haus.tuer.rotation.y = 0; this.stapeln(4); w.spieler.visible = false; k = [V(-1.6, y + 3, 4.4), V(TURM.x, y + 1.95, WAND + .5)]; }
    else { if (neu && !(n === 'erzaehlen' && this.oben === 4 && !fertig)) this.ruhe(); if (this.oben === 4) { w.spieler.visible = false; k = [V(.2, y + 2.4, 5.4), V(TURM.x + .4, y + 1.75, WAND)]; } else { const x = fertig ? 3.6 : -1.7, z = fertig ? 3.4 : 2.9; w.spieler.position.set(x, this.h(x, z), z); w.spieler.rotation.y = fertig ? 2.4 : 2; k = fertig ? [V(3.4, y + 2.2, 7.2), V(4.7, y + 1.1, -.4)] : [V(-1.3, y + 2.1, 7), V(.5, y + 1, .5)]; } }
    await w.kameraFahrt(k[0], k[1], 1.4);
  }
  ende() { this.nr++; this.bild = ''; this.rufeWeg(); this.ruhe(); this.w.kameraFolgen(); this.w.spieler.visible = true; this.w.steuerbar = true; }
  redet(wer: string) { const i = ['Esel', 'Hund', 'Katze', 'Hahn'].findIndex(x => wer.includes(x)); if (i >= 0) this.tiere[i].redet = 2.6; }
  nachher() { if (this.bild === '') this.ruhe(); }
  // ---- Ein Tier klettert auf das nächste ---------------------
  async turm(n: number, sofort: boolean) {
    if (sofort) { this.stapeln(n); return; } const i = n - 1, f = this.tiere[i], z = this.aufTurm(i), m = this.nr; this.oben = n; this.insel(1, TURM.x, TURM.z + 1, 5.5 + n * 1.6);
    if (i === 0) { await this.geh(f, z.x, z.z, 1.9); if (m === this.nr) await this.drehe(f, TURM.b); }
    else { const vor = V(z.x - 1.5, 0, z.z + .35); if (i < 3) await this.geh(f, vor.x, vor.z, 2.2); if (m !== this.nr) return; const a = f.position.clone(), b0 = f.rotation.y; this.ruf(i === 3 ? RUF.hahn : RUF.hinauf, () => f.position.clone().setY(f.position.y + 1), 1.4); f.userData.flug = 1; await this.zeit(i === 3 ? 1.3 : .8, t => { const s = t * t * (3 - 2 * t); f.position.lerpVectors(a, z, s); f.position.y = a.y + (z.y - a.y) * s + Math.sin(t * pi) * (i === 3 ? .7 : .55); f.rotation.set(-Math.sin(t * pi) * .35, b0 + (TURM.b - b0) * s, 0); }); f.userData.flug = 0; }
    if (m !== this.nr) return; f.position.copy(z); f.rotation.set(0, TURM.b, 0); this.w.funkeln(V(z.x, z.y + .5, z.z), 34, 2); await this.zeit(.3, t => { for (let k = 0; k < i; k++) this.tiere[k].position.y = this.aufTurm(k).y - Math.sin(t * pi) * .05; f.position.y = z.y - Math.sin(t * pi) * .05; });
  }
  // ---- Der geheime Plan unter dem Fenster --------------------
  async szene(i: number) {
    const [E, H, K, G] = this.tiere, y = this.rw.hausBoden; this.nr++; this.rufeWeg(); const ueber = (f: Figur, d = .8) => () => V(f.position.x, f.position.y + d, f.position.z); this.stapeln(4);
    if (i === 0) { E.redet = 2.6; void this.w.kameraFahrt(V(FX - 1.5, y + 3, WAND + 4), V(FX, y + RHAUS.fy, WAND), 1.4); await this.zeit(2.2, () => {}); }
    else if (i === 1) { void this.w.kameraFahrt(V(-1.6, y + 2.4, 3.6), V(TURM.x, y + 1.8, WAND + .4), 1); H.redet = 2.4; this.ruf(RUF.knurren, ueber(H, .9), 2); await this.zeit(2, t => { H.position.x = this.aufTurm(1).x + Math.sin(t * 60) * .012; }); }
    else if (i === 2) { K.redet = 2.4; this.ruf(RUF.frage, ueber(K, 1), 2); await this.zeit(2, t => { K.teile.kopf.rotation.z = Math.sin(t * pi * 2) * .3; }); K.teile.kopf.rotation.z = 0; }
    else if (i === 3) { G.jubel = 1.6; G.redet = 2; this.ruf(RUF.idee, ueber(G, 1.1), 2); this.w.funkeln(ueber(G, .6)(), 26, 1.8); await this.zeit(2, () => {}); }
    else { E.redet = 2.4; this.ruf(RUF.zaehlen, ueber(E, 1.9), 2); await this.zeit(1.8, () => {}); }
  }
  // ---- Konzert, Flucht und Farbe -----------------------------
  async verwandeln() {
    const w = this.w, y = this.rw.hausBoden, [E, H, K, G] = this.tiere; w.steuerbar = false; w.versatzZiel = 0; w.spieler.visible = false; this.nr++; this.rufeWeg(); this.bild = 'schluss'; this.stapeln(4); this.rw.haus.schatten(0); this.rw.haus.tuer.rotation.y = 0; const n = this.nr; await w.kameraFahrt(V(.4, y + 2.6, 6.2), V(FX + .7, y + 2.1, WAND), 1);
    // Das große Konzert: Rufe, Noten und Lichtringe. Zu hören ist nichts.
    [[E, RUF.esel, -1.5, .9], [H, RUF.hund, 1.5, .5], [K, RUF.katze, -1.3, .5], [G, RUF.hahn, .3, 1.1]].forEach(([f, t, x, h], i) => setTimeout(() => { if (n !== this.nr) return; (f as Figur).redet = 3.6; this.ruf(t as string, () => (f as Figur).position.clone().add(V(x as number, h as number, .2)), 3.4 - i * .3); }, i * 330)); G.jubel = 4; void this.zeit(4.2, t => { this.tiere.forEach((f, i) => { const p = this.aufTurm(i); f.position.set(p.x + Math.sin(t * 60 + i) * .02 * (i + 1), p.y + Math.abs(Math.sin(t * 34)) * .03 * i, p.z); }); });
    void this.zeit(4.4, t => { this.noten.forEach((m, i) => { const s = (t * 1.7 - i * .05) % 1, a = i * 2.4 + s * 4, r = .5 + s * 3.2; m.visible = t < .98 && t * 1.7 > i * .05; m.position.set(TURM.x + Math.cos(a) * r, y + 1.4 + s * 3, WAND + 1.3 + Math.abs(Math.sin(a)) * r * .45); m.rotation.set(0, Math.sin(s * 9) * .5, Math.sin(s * 12 + i) * .3); m.scale.setScalar(.75 + s * .5); (m.material as THREE.MeshBasicMaterial).opacity = 1 - s ** 3; }); this.ringe.forEach((m, i) => { const s = (t * 3 + i * .25) % 1; m.visible = t < .98; m.position.set(TURM.x, y + 2.5, WAND + 1.4); m.scale.setScalar(.3 + s * 3.6); (m.material as THREE.MeshBasicMaterial).opacity = (1 - s) * .55; }); });
    await this.zeit(1.5, () => {}); this.rw.haus.schatten(1); await this.zeit(1.4, t => { this.rw.licht(1 + Math.sin(t * 40) * .8); }); this.rw.licht(.8);
    // Die Räuber stürzen aus der Tür und rennen in den Wald.
    void w.kameraFahrt(V(4.6, y + 2.8, 8.4), V(6.2, y + 1.2, -1), 1.1); await this.zeit(.35, t => { this.rw.haus.tuer.rotation.y = -1.9 * t; }); this.rw.haus.schatten(2); const lauf = this.raeuber.map((r, i) => (async () => { await this.zeit(.05 + i * .45, () => {}); this.hin(r, TX, WAND + .1, 0); r.jubel = 9; if (i !== 1) this.ruf(i ? RUF.angst : RUF.raeuber, () => r.position.clone().setY(r.position.y + 2.4), 2.4); await this.geh(r, TX + .5 + i * .2, 1.3 + i * .3, 5); await this.geh(r, 11, 2.4 + i * .3, 5.4); await this.geh(r, 19, 1.2 + i * .4, 5.6); r.visible = false; r.jubel = 0; })()); await Promise.all(lauf); if (n !== this.nr) return;
    const welle = w.farbwelle(0, FX, WAND + 2, 80); this.rw.licht(1); await w.kameraFahrt(V(-4, y + 8.5, 13), V(3.4, y + 1.6, -4), 3); await welle;
    // Alle vier springen herunter und stehen vor der offenen Tür.
    await Promise.all([3, 2, 1, 0].map(async (i, k) => { const f = this.tiere[i], a = this.aufTurm(i), [x, z, b] = DANACH[i], y1 = this.h(TURM.x + .9, TURM.z + .8); await this.zeit(.05 + k * .3, () => {}); if (i) { f.userData.flug = 1; await this.zeit(.6, t => { f.position.set(a.x + .9 * t, a.y + (y1 - a.y) * t * t + Math.sin(t * pi) * .3, a.z + .8 * t); }); f.userData.flug = 0; } await this.geh(f, x, z, 3.2); await this.drehe(f, b); })); this.oben = 0; w.spieler.position.set(3.6, this.h(3.6, 3.4), 3.4); w.spieler.rotation.y = 2.4; w.spieler.visible = true; await w.kameraFahrt(V(3.4, y + 2.2, 7.2), V(4.7, y + 1.1, -.4), 1.8); for (const f of this.tiere) f.jubel = 1.3; await warte(.8); this.bild = 'erzaehlt';
  }
}
