// Der Kater in der Mühle: Erst fehlen ihm die Stiefel (Sackrätsel), dann erzählt er sein Märchen. Texte: inhalte/tiermaerchen.yaml
import { kater, stiefelpaar } from '../welt/tierfiguren';
import * as THREE from 'three';
import texte from '../inhalte/tiermaerchen.yaml';
import { merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, fett, mitWoerter, sprich, warte } from '../ui/ui';
import { bauen, drehform, kasten, ring } from '../welt/formen';
import type { Gegend } from '../welt/gegend';
import { farbMat } from '../welt/material';
import type { Welt } from '../welt/welt';
import { kenntMaerchen, type Erzaehlort } from './tiermaerchen';

const d = texte.sackraetsel, FARBE = ['#c8443c', '#3f7fb0', '#5f9a48'], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hatStiefel = () => spiel.stand.gesehen.includes('kater:stiefel') || kenntMaerchen('kater');
export interface Katerort extends Erzaehlort { raetsel(): Promise<void>; gefunden(sack: number, stiefel: boolean): Promise<void>; bereit(): void }

/** Aufstellung in der Mühle. */
export function katerAufstellen(w: Welt, g: Gegend): Katerort {
  const f = g.figur(kater(), .75, -.75, .15, 0), saecke = FARBE.map((c, i) => { const m = new THREE.Mesh(bauen([{ g: drehform([[.001, 0], [.3, .02], [.36, .27], [.31, .56], [.13, .7], [.18, .83], [.001, .78]], 14), f: '#e2cb9c', f2: '#b99a66' }, { g: ring(.14, .04), f: c, p: [0, .7, 0], r: [Math.PI / 2, 0, 0] }, { g: kasten(.34, .24, .02), f: '#fffaf0', f2: '#e8dcc0', p: [0, .37, .355], r: [-.08, 0, .04 * (i - 1)] }, { g: kasten(.24, .025, .012), f: c, p: [0, .42, .372] }, { g: kasten(.2, .025, .012), f: c, p: [0, .35, .374] }]), farbMat()); m.position.set(-2 + i * .92, 0, -2.25); g.gruppe.add(m); g.physik.saeule(m.position.x, 0, -2.25, .36, 1); return m; });
  const paar = new THREE.Mesh(stiefelpaar(), farbMat({ immerBunt: true })); paar.visible = false; g.gruppe.add(paar); const bereit = () => { const an = hatStiefel(); f.teile.stiefelL.visible = f.teile.stiefelR.visible = an; paar.visible = false; }; bereit(); g.physik.fertig();
  const blick = (a: THREE.Vector3, b: THREE.Vector3, panel: boolean) => { w.steuerbar = false; w.halt(); w.spieler.visible = false; w.versatzZiel = panel ? .47 : 0; return w.kameraFahrt(a, b, 1); };
  return {
    bereit, freut: () => { f.jubel = 1.6; f.redet = 1.4; w.funkeln(f.position.clone().setY(1), 22, 1.5); },
    sicht: panel => blick(V(1.15, 1.35, 2.1), V(.75, .75, -.75), panel), raetsel: () => blick(V(-.75, 1.75, 2.5), V(-.7, .6, -1.9), true),
    async gefunden(i, stiefel) { const s = saecke[i]; await w.verlauf(.7, t => { s.rotation.z = Math.sin(t * 30) * .08 * (1 - t); }); if (!stiefel) { w.funkeln(s.position.clone().setY(.9), 20, 1.4); return; } paar.visible = true; const a = s.position.clone().setY(.7), z = f.position.clone(); w.funkeln(a, 26, 1.8); await w.verlauf(1, t => { paar.position.lerpVectors(a, z, t).y += Math.sin(t * Math.PI) * 1; paar.rotation.y = t * 6.4; }); paar.visible = false; f.teile.stiefelL.visible = f.teile.stiefelR.visible = true; f.jubel = 2.4; w.funkeln(z.setY(.5), 40, 2.4); },
  };
}
/** Nur ein Zettel sagt die Wahrheit. In welchem Sack stecken die Stiefel? */
export async function stiefelSuchen(o: Katerort | null) {
  if (hatStiefel()) return; await o?.sicht(false); await sprich(d.gruss.map((text: string) => ({ wer: 'Kater', text }))); await o?.raetsel(); const a = new Aufgabe('');
  const runde = async (r: any, stiefel: boolean) => {
    a.auftrag(r.frage); a.melden('', 'gut'); a.inhalt.innerHTML = `<p>${mitWoerter(d.regel)}</p>`; const l = el('div', 'zettel', '', a.inhalt); r.zettel.forEach((t: string, i: number) => { el('p', '', `<b style="color:${['#a5302a', '#28628f', '#3f7a2f'][i]}">${d.saecke[i]}:</b> ${fett(t)}`, l); });
    a.hilfe(r.hilfe, () => a.inhalt.querySelector('[data-antwort=richtig]')?.classList.add('tippHier')); const { fehler } = await a.auswahl(r.richtig, r.falsch, r.lob); if (stiefel) merken.gesehen('kater:stiefel'); await o?.gefunden(d.saecke.indexOf(r.richtig), stiefel); await a.weiter(); return fehler;
  };
  if (await runde(d.stiefel, true)) await runde(d.nochmal, false); a.schliessen(); await o?.sicht(false); await warte(.3); await sprich({ wer: 'Kater', text: d.dank });
}
