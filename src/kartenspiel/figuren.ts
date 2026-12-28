// Welche Figur gehört zu welcher Karte? Alle stammen aus dem Märchenland. Nicht gebrauchte Figuren warten im Vorrat.
import * as THREE from 'three';
import { platzLesen } from '../kern/spielstand';
import { Figur, taube } from '../welt/figuren';
import { hase } from '../welt/tiere';
import { aschenputtel, dornroeschen, frauHolle, gretel, grossmutter, haensel, hansImGlueck, heinrich, hexe, koch, koenig, koenigin, koenigssohn, prinz, prinzessin, raeuber, rapunzel, riese, rosenprinz, rotkaeppchen, schlaeft, schneiderlein, sterntaler, weiseFrau, zwerg } from '../welt/grimmfiguren';
import { KOENIGIN, RUMPELSTILZCHEN } from '../welt/maerchenfiguren';
import { ModellFigur } from '../welt/modellfigur';
import { hahn, hund, katze, RUECKEN } from '../welt/musikanten';
import { spielfigur } from '../welt/spielfigur';
import { frosch, igel, kater } from '../welt/tierfiguren';
import { Tier } from '../welt/tiere';
import { ente, verkleideterWolf } from '../welt/waldfiguren';
import { platz } from './sammlung';

const tier = (art: string, fell: string, m?: number) => { const t = new Tier(art, true, fell, m); t.grast = false; return t; };
/** Mehrere Figuren auf einer Karte. Sie jubeln gemeinsam. */
class Gruppe extends Figur {
  constructor(private leute: [Figur, number, number, number, number][], hoch: number) { super(true, .01); this.hoehe = hoch; leute.forEach(([f, x, y, z, d]) => { f.position.set(x, y, z); f.rotation.y = d; if (y > 0) f.children[0].visible = false; this.add(f); }); }
  aktualisieren(dt: number) { this.leute.forEach(([f, , y], i) => { if (this.jubel > 0 && f.jubel <= 0 && (y > 0 || Math.random() < .06)) f.jubel = y > 0 ? .3 : .7; f.redet = this.jubel > 0 && i % 2 ? .2 : 0; f.aktualisieren(dt); }); this.jubel = Math.max(0, this.jubel - dt); }
}
const RUND: [number, number][] = [[0, .62], [-.52, .4], [.52, .4], [-.28, -.1], [.28, -.1], [-.6, -.5], [.6, -.5]];
const sieben = () => new Gruppe(RUND.map(([x, z], i) => [tier('geisslein', 'geisslein' + i), x, 0, z, x * -.35 + .15] as [Figur, number, number, number, number]), 1.15);
const pyramide = () => { const e = tier('esel', '', .46), a = RUECKEN.esel, b = a + RUECKEN.hund, c = b + RUECKEN.katze; return new Gruppe([[e, 0, 0, 0, 0], [hund(), 0, a, 0, 0], [katze(), 0, b, 0, 0], [hahn(), 0, c, 0, 0]], c + .9); };
const BAU: Record<string, [() => Figur, number]> = { // Bauplan und Größe auf dem Tisch
  esel: [() => tier('esel', ''), 1.4], hund: [hund, 1.1], katze: [katze, 1], hahn: [hahn, 1], haensel: [haensel, 1.5], gretel: [gretel, 1.5], taube: [taube, .8], zwerg: [() => zwerg(0), 1.3], rotkaeppchen: [rotkaeppchen, 1.5], heinrich: [heinrich, 1.65],
  hase: [hase, 1.15], hans: [hansImGlueck, 1.6], raeuber: [() => raeuber(0), 1.65], geisslein: [() => tier('geisslein', 'geisslein6'), 1.05], wolf: [verkleideterWolf, 1.6], schneiderlein: [schneiderlein, 1.5], grossmutter: [grossmutter, 1.5], frosch: [frosch, .9], prinz: [prinz, 1.65], aschenputtel: [aschenputtel, 1.55], hexe: [hexe, 1.5], kater: [kater, 1.3], sterntaler: [sterntaler, 1.45],
  prinzessin: [prinzessin, 1.55], ente: [ente, .9], jaeger: [() => spielfigur({ wer: 'junge', hut: 'federhut', kleid: 'wald' }), 1.65], koch: [koch, 1.6], koenigssohn: [koenigssohn, 1.65], koenig: [koenig, 1.7], geissenmutter: [() => tier('geiss', 'geissenmutter'), 1.5], kreidewolf: [() => tier('wolf', ''), 1.35], weisefrau: [weiseFrau, 1.6], rosenprinz: [rosenprinz, 1.7], muellerstochter: [() => new ModellFigur(KOENIGIN, true), 1.6], siebengeisslein: [sieben, .86], pyramide: [pyramide, 2.25],
  holle: [frauHolle, 1.6], dornroeschen: [dornroeschen, 1.55], rapunzel: [() => rapunzel(0), 1.6], koenigin: [koenigin, 1.7], riese: [riese, 2.15], igel: [igel, 1.05], rumpelstilzchen: [() => new ModellFigur(RUMPELSTILZCHEN, true), 1.45], du: [() => spielfigur(((f) => f?.wer ? f : { wer: 'maedchen', hut: 'krone', kleid: 'rot' })(platzLesen(platz)?.figur)), 1.6],
};
const vorrat: Record<string, THREE.Group[]> = {}, kiste = new THREE.Box3();
/** Eine Figur im Tischmaß: Füße auf 0, Blick nach vorn (+z). userData.figur ist die Figur selbst. */
export function figurHolen(id: string): THREE.Group {
  const alt = vorrat[id]?.pop(); if (alt) { alt.scale.setScalar(1); alt.rotation.set(0, 0, 0); alt.position.set(0, 0, 0); alt.visible = true; const q = alt.userData.figur as Figur; q.rotation.set(0, 0, 0); q.position.set(0, 0, 0); q.visible = true; if (q instanceof ModellFigur || q instanceof Tier) q.haltung = ''; return alt; }
  const [bau, hoch] = BAU[id], f = bau(), g = new THREE.Group(); f.aktualisieren(.01); f.updateMatrixWorld(true); kiste.makeEmpty();
  // Größe messen. Bei Figuren mit Skelett gilt die angegebene Höhe, denn dort liegen die Punkte im Ruhemaß.
  let skelett = false; f.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skelett = true; }); if (!skelett) f.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.kontur && m.visible) kiste.expandByObject(m); });
  const h = skelett ? f.hoehe : Math.max(.3, kiste.max.y); f.scale.multiplyScalar(hoch * 1.2 / h); g.add(f); g.userData = { figur: f, id, hoch: hoch * 1.2, bild: id === 'siebengeisslein' ? 1.75 : id === 'kreidewolf' ? 1.3 : 1, dreh: ['esel', 'hund', 'katze', 'hase', 'geisslein', 'geissenmutter', 'kreidewolf', 'pyramide', 'ente'].includes(id) ? .3 : .15 }; f.traverse(o => { o.frustumCulled = false; }); return g;
}
export function figurZurueck(g: THREE.Group) { g.removeFromParent(); const f = g.userData.figur as Figur; f.jubel = f.redet = 0; schlaeft(f, false); (vorrat[g.userData.id] ??= []).push(g); }
export { schlaeft };
