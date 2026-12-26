// Aschenputtels Tauben vor der Mühle: Verben sortieren und ein freiwilliges Rätsel für die goldene Seite 1.
import * as THREE from 'three';
import alle from '../inhalte/begegnungen.yaml';
import { merken, spiel } from '../kern/spielstand';
import { sortieren, type SortBuehne } from '../ui/sortieren';
import { Aufgabe, sprich, waehlen, warte, type Punkt } from '../ui/ui';
import { bauen, drehform, kugel } from '../welt/formen';
import { taube, type Figur } from '../welt/figuren';
import { farbMat } from '../welt/material';
import { hoehe } from '../welt/tal';
import type { Gegend } from '../welt/gegend';
import type { Welt } from '../welt/welt';
const d = alle.tauben, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z); export const TAUBEN_ORT = { x: 29.6, z: -39.6 };
export class Tauben {
  tauben: Figur[] = []; private kropf!: Figur; private topf!: THREE.Mesh; private korn!: THREE.Mesh; private pos = V(0, 0, 0); private kropfG = 1;
  constructor(private w: Welt | null, g?: Gegend) {
    if (!w || !g) return; const { x, z } = TAUBEN_ORT, y = hoehe(x, z); this.pos.set(x, y, z);
    [[-1.6, .5, 1], [-1.9, -.9, .5], [1.9, -1.1, -.7], [.1, -1.7, 0], [2.3, .5, -1], [-.5, 1.3, 3]].forEach(([a, b, r]) => { const t = g.figur(taube(), x + a, z + b, r); this.tauben.push(t); t.userData.heim = t.position.clone(); });
    this.kropf = g.figur(taube(), x + 1.05, z + .1, 0); this.kropf.scale.setScalar(2.5); this.kropf.hoehe = 1.3;
    this.topf = new THREE.Mesh(bauen([{ g: drehform([[.001, .03], [.3, .03], [.52, .3], [.46, .62], [.36, .72], [.44, .82], [.4, .82], [.32, .72], [.4, .6], [.44, .3], [.001, .12]], 24), f: '#c9744a', f2: '#9a4f30' }]), farbMat({}, { side: THREE.DoubleSide })); this.topf.position.set(x - 1.05, y, z + .1); g.gruppe.add(this.topf); g.physik.saeule(x - 1.05, y, z + .1, .6, 1);
    this.korn = new THREE.Mesh(bauen([{ g: kugel(.17), f: '#ffd45e', f2: '#e09a2a', s: [1, .8, 1] }]), farbMat({ immerBunt: true })); this.korn.visible = false; g.gruppe.add(this.korn);
    g.proBild.push(() => { this.kropf.teile.koerper.scale.z = 1 + (this.kropfG - 1) * .5; for (const t of this.tauben) { const f = t.userData.flug, h = t.userData.heim as THREE.Vector3; t.position.y += (h.y + f * (1.6 + Math.sin(t.zeit * 3) * .4) - t.position.y) * .06; } });
  }
  auf(an: boolean) { this.tauben.forEach((t, i) => setTimeout(() => (t.userData.flug = an ? 1 : 0), i * 90)); }
  private pk(f: () => THREE.Vector3, x: number, y: number): Punkt { return this.w ? () => this.w!.bildschirm(f()) : () => ({ x: x * innerWidth, y: y * innerHeight }); }
  private buehne(): SortBuehne {
    const w = this.w, p = this.pos; return {
      punkt: n => n === 'kugel' ? this.pk(() => this.korn.position.clone().add(V(0, .42, 0)), .26, .3) : n === 'vokal' ? this.pk(() => V(p.x - 1.15, p.y - .1, p.z + 1.05), .14, .68) : this.pk(() => V(p.x + 1.15, p.y - .1, p.z + 1.05), .39, .68),
      erscheinen: () => { if (w) { this.korn.visible = true; this.korn.position.set(p.x, p.y + 2.05, p.z + .3); } },
      werfen: async e => { if (!w) return; const a = this.korn.position.clone(), z = V(p.x + (e === 'vokal' ? -1.05 : 1.05), p.y + (e === 'vokal' ? .7 : .95), p.z + (e === 'vokal' ? .1 : .5)); await w.verlauf(.55, t => { this.korn.position.lerpVectors(a, z, t).y += Math.sin(t * 3.14) * .7; }); w.funkeln(z, 16, 1.4); this.korn.visible = false; if (e === 'te') this.kropfG += .25; },
      schuetteln: () => { const x = p.x; if (w) void w.verlauf(.5, t => { this.korn.position.x = x + Math.sin(t * 25) * .14 * (1 - t); }); },
    };
  }
  private async sicht(panel: boolean) { const w = this.w, p = this.pos; if (!w) return; w.halt(); w.steuerbar = false; w.spieler.visible = false; w.versatzZiel = panel ? .47 : 0; await w.kameraFahrt(V(p.x, p.y + 2.3, p.z + 6.6), V(p.x, p.y + .95, p.z), 1.4); }
  private reden = (l: string[]) => sprich(l.map(text => ({ wer: 'Tauben', text })));
  async treffen(gerettet: boolean) {
    await this.sicht(false); if (!gerettet) return void await this.reden(d.vorher);
    if (!spiel.stand.gesehen.includes('tauben')) { await this.reden(d.einleitung); await this.sicht(true); const a = await sortieren(d, this.buehne()); await a.weiter(); a.schliessen(); merken.gesehen('tauben'); this.auf(true); await warte(1.4); this.auf(false); }
    if (!spiel.stand.seiten.includes(d.seite)) { await this.sicht(false); if (await waehlen('Taubenrätsel', d.raetselAngebot, [['ja', 'Ja, her damit!'], ['nein', 'Später']]) === 'ja') { const r = d.raetsel; await this.sicht(true); const a = new Aufgabe(r.frage); a.hilfe(r.hilfe, () => a.inhalt.querySelector('[data-antwort=richtig]')?.classList.add('tippHier')); await a.auswahl(r.richtig, r.falsch, d.lob); merken.seite(d.seite); this.auf(true); await a.weiter(); a.schliessen(); this.auf(false); await waehlen(`✨ ${d.goldseite.titel}`, d.goldseite.text, [['ok', 'Ins Buch legen']]); } }
    await this.sicht(false); await this.reden([d.abschied]);
  }
  ende() { if (!this.w) return; this.korn.visible = false; this.w.spieler.visible = true; this.w.kameraFolgen(); this.w.steuerbar = true; }
}
