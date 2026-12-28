// Der Lauf durch den Irrgarten: Figuren fragen, Wege sind Antworten, Tiere erklären Fehler. Texte: inhalte/labyrinth.yaml
import * as THREE from 'three';
import inhalt from '../inhalte/labyrinth.yaml';
import kartenspiel from '../inhalte/kartenspiel.yaml';
import { merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, mischen, mitWoerter, schild, sprich, weg, wurzel } from '../ui/ui';
import { taube, type Figur } from '../welt/figuren';
import { hase } from '../welt/tiere';
import type { Gegend } from '../welt/gegend';
import * as grimm from '../welt/grimmfiguren';
import { maus, schaf } from '../welt/hoffiguren';
import { blickNach, FELD, ortVon, richtung, wort, zelleVon, type Irrgarten } from '../welt/irrgarten';
import { hahn, katze } from '../welt/musikanten';
import { frosch, igel, kater } from '../welt/tierfiguren';
import { ente, eule } from '../welt/waldfiguren';
import type { Welt } from '../welt/welt';

export const LABYRINTH: any = inhalt;
export interface Wegfrage { wer?: string; thema: string; frage: string; richtig: string; lob: string; falsch: { form: string; grund: string }[] }
const FIGUREN: Record<string, [string, () => Figur]> = {
  rotkaeppchen: ['Rotkäppchen', grimm.rotkaeppchen], zwerg: ['Zwerg', () => grimm.zwerg(2)], gretel: ['Gretel', grimm.gretel], haensel: ['Hänsel', grimm.haensel], aschenputtel: ['Aschenputtel', grimm.aschenputtel], rapunzel: ['Rapunzel', grimm.rapunzel], koenigssohn: ['Königssohn', grimm.koenigssohn], frauHolle: ['Frau Holle', grimm.frauHolle], hansImGlueck: ['Hans im Glück', grimm.hansImGlueck], hexe: ['Hexe', grimm.hexe],
  prinzessin: ['Königstochter', grimm.prinzessin], schneiderlein: ['Das tapfere Schneiderlein', grimm.schneiderlein], grossmutter: ['Großmutter', grimm.grossmutter], waldfee: ['Waldfee', grimm.waldfee], koenigin: ['Böse Königin', grimm.koenigin], weiseFrau: ['Weise Frau', grimm.weiseFrau], sterntaler: ['Sterntaler-Mädchen', grimm.sterntaler], kater: ['Gestiefelter Kater', kater], heinrich: ['Treuer Heinrich', grimm.heinrich], prinz: ['Froschkönig', grimm.prinz],
};
const TIERE: [string, () => Figur][] = [['Igel', igel], ['Hase', hase], ['Frosch', frosch], ['Eule', eule], ['Ente', ente], ['Maus', maus], ['Hahn', hahn], ['Katze', katze], ['Taube', taube], ['Schaf', schaf]];
/** n Fragen für das Bonusspiel: möglichst verschiedene Themen, jede Figur nur einmal. */
export function fragenZiehen(n: number): Wegfrage[] {
  const alle: Wegfrage[] = mischen([...inhalt.hauptspiel, ...inhalt.fragen, ...kartenspiel.fragen.filter((f: Wegfrage) => f.falsch.length === 2)]), zahl: Record<string, number> = {}, l: Wegfrage[] = []; while (l.length < n && alle.length) { const f = alle.reduce((a, b) => (zahl[b.thema] ?? 0) < (zahl[a.thema] ?? 0) ? b : a); alle.splice(alle.indexOf(f), 1); zahl[f.thema] = (zahl[f.thema] ?? 0) + 1; l.push(f); }
  const vergeben = new Set<string>(), rest = mischen(Object.keys(FIGUREN)); for (const f of l) if (f.wer) vergeben.add(f.wer); return mischen(l.map(f => f.wer ? f : { ...f, wer: rest.find(w => !vergeben.has(w) && vergeben.add(w)) ?? 'heinrich' }));
}
export interface Lauf { fehler: Wegfrage[]; /** Diese Gabelung ist als Nächstes dran. */ gabel: number }
interface Umgebung { w: Welt; fragen: Wegfrage[]; /** So viele Gabelungen sind schon geschafft. */ geloest: number; beschaeftigt(): boolean; erleben(f: () => Promise<void>, danach: () => void): void; beiGabel?(n: number): void; beiZiel(): void }
export function irrgartenBeleben(g: Gegend, o: Umgebung): Lauf {
  const w = o.w, I: Irrgarten = g.gruppe.userData.irrgarten, P = I.plan, lauf: Lauf = { fehler: [], gabel: o.geloest }; let amZiel = false, schilder: HTMLElement[] = [], zettel: HTMLElement | null = null, zettelBis = 0;
  const frei = () => { w.kameraFolgen(); w.spieler.visible = true; w.steuerbar = true; }, stelle = (p: THREE.Vector3, blick: number) => { w.setzen(p.x, p.z, blick); };
  const zeige = (t: string, klasse: string, s: number) => { zettel?.remove(); zettel = el('div', 'wegzettel papier ' + klasse, t, wurzel); zettel.setAttribute('role', 'status'); zettelBis = performance.now() + s * 1000; };
  const G = P.gabeln.map((q, i) => {
    const f = o.fragen[i], [name, figur] = FIGUREN[f.wer!], m = ortVon(P, q.zelle), v = richtung(q.d), r = richtung((q.d + 1) % 4), ort = m.clone().addScaledVector(v, 1.5).addScaledVector(r, 1.5), wer = g.figur(figur(), ort.x, ort.z, Math.atan2(-v.x * 1.3 - r.x, -v.z * 1.3 - r.z)); wer.userData.starr = true; const falsch = mischen(f.falsch); let n = 0;
    const wege = q.ausgaenge.map((a, j) => { const e = a.zellen[a.zellen.length - 1], aus = a.ok ? null : falsch[n++], [tier, bau] = TIERE[(i * 2 + j) % TIERE.length]; let t: Figur | null = null; if (!a.ok) { const c = ortVon(P, e), zu = ortVon(P, a.zellen[0]).sub(c).normalize(); t = g.figur(bau(), c.x - zu.x * 1.1, c.z - zu.z * 1.1, Math.atan2(zu.x, zu.z)); t.visible = false; } return { a, text: aus?.form ?? f.richtig, grund: aus?.grund ?? '', tier, t, war: false, erklaert: false, bogen: m.clone().addScaledVector(richtung(a.d), FELD / 2).setY(2.7), rein: wort(a.zellen[0]), ende: wort(e) }; });
    if (i < o.geloest) I.bluehen(i, true); return { q, f, name, wer, m, v, r, wege, gefragt: i < o.geloest, zelle: wort(q.zelle) };
  });
  const fragen = (i: number) => { const s = G[i]; o.erleben(async () => {
    w.steuerbar = false; w.halt(); s.gefragt = true; zettel?.remove(); zettel = null; const q = s.wer.position; w.spieler.visible = false; s.wer.redet = 5; await w.kameraFahrt(s.m.clone().addScaledVector(s.v, -2).addScaledVector(s.r, -.7).setY(1.75), new THREE.Vector3(q.x, s.wer.hoehe * .62, q.z), .9);
    await sprich({ wer: s.name, text: `${s.f.frage}<span class="wegliste">${s.wege.map((x, j) => `<span><b>${['←', '↑', '→'][j]}</b> ${x.text}</span>`).join('')}</span>` }, inhalt.waehlen);
  }, () => { frei(); stelle(s.m.clone().addScaledVector(s.v, -1.1), blickNach(s.q.d)); }); };
  const erklaeren = (i: number, j: number) => { const s = G[i], x = s.wege[j], t = x.t!, q = t.position, b = t.rotation.y; o.erleben(async () => {
    x.erklaert = true; if (!x.war) { x.war = true; lauf.fehler.push(s.f); } w.steuerbar = false; w.halt(); w.spieler.visible = false; t.redet = 4; await w.kameraFahrt(new THREE.Vector3(q.x + Math.sin(b) * 3 + Math.cos(b) * .7, 1.5, q.z + Math.cos(b) * 3 - Math.sin(b) * .7), new THREE.Vector3(q.x, Math.min(1, t.hoehe * .6), q.z), .7);
    await sprich({ wer: x.tier, text: `${inhalt.sackgasse[(i + j) % inhalt.sackgasse.length]} ${x.grund}` }, inhalt.umkehren);
  }, () => { frei(); stelle(ortVon(P, x.a.zellen[1]), b); }); };
  const abraeumen = () => { weg(...schilder); schilder = []; };
  for (const [i, s] of G.entries()) g.ziele.push({ id: 'frage' + i, text: inhalt.nochmal, radius: 1, naehe: 2.2, pos: () => s.wer.position.clone().setY(1.1), aktiv: () => s.gefragt && lauf.gabel === i && !o.beschaeftigt(), aktion: () => fragen(i) });
  g.proBild.push(() => {
    const s = w.spieler.position, hier = zelleVon(P, s.x, s.z), k = wort(hier); if (zettel && performance.now() > zettelBis) { zettel.remove(); zettel = null; } if (zettel) zettel.style.display = o.beschaeftigt() || document.querySelector('.overlay') ? 'none' : '';
    for (const x of G) x.wer.visible = x.m.distanceToSquared(s) < 700; const S = G[lauf.gabel];
    if (o.beschaeftigt() || !w.steuerbar) return;
    if (!S) { abraeumen(); if (!amZiel && Math.abs(hier[0] - P.ziel[0]) <= 1 && Math.abs(hier[1] - P.ziel[1]) <= 1) { amZiel = true; zettel?.remove(); zettel = null; o.beiZiel(); } return; }
    if (k === S.zelle && !S.gefragt) return fragen(lauf.gabel); if (!S.gefragt) return;
    if (!schilder.length || !schilder[0].isConnected) schilder = S.wege.map(x => { const b = schild(x.text, 'wegschild', () => S.m.distanceTo(w.spieler.position) > 9 ? null : w.bildschirm(x.bogen), () => { const c = ortVon(P, x.a.zellen[0]); w.geheZu(c.x, c.z, 0); }); b.dataset.weg = x.a.ok ? 'richtig' : 'falsch'; return b; });
    S.wege.forEach((x, j) => { schilder[j]?.classList.toggle('war', x.war); if (x.t && !x.t.visible && k === x.rein) { x.t.visible = true; w.funkeln(x.t.position.clone().setY(.8), 30, 1.6); } if (k !== x.ende) x.erklaert = false; });
    const j = S.wege.findIndex(x => x.a.ok ? k === x.rein : k === x.ende && !x.erklaert); if (j < 0) return; if (!S.wege[j].a.ok) return erklaeren(lauf.gabel, j);
    // Richtig: Der Bogen blüht auf, das Lob steht auf einem Zettel, und es geht ohne Halt weiter.
    I.bluehen(lauf.gabel, false); w.funkeln(S.wege[j].bogen.clone(), 60, 2.6); w.spieler.jubel = .9; abraeumen(); zeige(`<b>✓</b> ${mitWoerter(S.f.lob)}`, 'gut', 10); lauf.gabel++; o.beiGabel?.(lauf.gabel);
  });
  g.aufraeumer.push(() => { abraeumen(); zettel?.remove(); }); return lauf;
}
export const labyrinthGeschafft = () => spiel.stand.gesehen.includes('labyrinth');
/** Ohne 3D: dieselben sechs Fragen nacheinander. Liefert true beim ersten Mal. */
export async function labyrinthFlach(): Promise<boolean> {
  const kennt = labyrinthGeschafft(); await sprich(inhalt.anfang); for (const f of inhalt.hauptspiel as Wegfrage[]) { const a = new Aufgabe(`**${FIGUREN[f.wer!][0]}:** ${f.frage}`); a.hilfe([inhalt.flachFrage, f.falsch[0].grund, f.lob], () => a.e.querySelector('[data-antwort=richtig]')?.classList.add('tippHier')); await a.auswahl(f.richtig, f.falsch, f.lob); await a.weiter(); a.schliessen(); }
  await sprich(kennt ? inhalt.zielWieder : inhalt.ziel); merken.gesehen('labyrinth'); return !kennt;
}
