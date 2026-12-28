// Macht aus den Inhaltsdateien eine lesbare Lösungsübersicht. Jede Aufgabenart hat hier genau eine Zeile.
import begegnungen from '../inhalte/begegnungen.yaml';
import grossmutter from '../inhalte/grossmutter.yaml';
import hexenhaus from '../inhalte/hexenhaus.yaml';
import labyrinth from '../inhalte/labyrinth.yaml';
import mahlwerk from '../inhalte/mahlwerk.yaml';
import raeuberhaus from '../inhalte/raeuberhaus.yaml';
import schlosshof from '../inhalte/schlosshof.yaml';
import schneiderlein from '../inhalte/schneiderlein.yaml';
import brunnen from '../inhalte/station1-brunnen.yaml';
import ziegenhof from '../inhalte/station2-ziegenhof.yaml';
import waldweg from '../inhalte/station3-waldweg.yaml';
import knusperhaus from '../inhalte/station4-knusperhaus.yaml';
import raeuber from '../inhalte/station5-raeuberhaus.yaml';
import turm from '../inhalte/station6-turm.yaml';
import hecke from '../inhalte/station7-hecke.yaml';
import schloss from '../inhalte/station8-schloss.yaml';
import tiermaerchen from '../inhalte/tiermaerchen.yaml';
import turmzimmer from '../inhalte/turmzimmer.yaml';
import waldsuche from '../inhalte/waldsuche.yaml';
import zwerge from '../inhalte/zwerge.yaml';

/** links: Frage oder Satz, rechts: Lösung. */
export type Zeile = [string, string];
export interface Block { titel: string; zeilen: Zeile[] }
const b = (t: string) => `<b>${t}</b>`, voll = (satz: string, wort: string) => satz.replace('___', b(wort)), kern = (t: string) => t.replace(/\{\w+\}/g, '…');
const frage = (q: any): Zeile => [(Array.isArray(q.saetze) ? `${[q.saetze].flat().map((x: any) => x.text ?? x).join(' ')}<br>` : '') + q.frage, q.richtig];
/** Belegfragen im Märchen eines Tieres: richtig nennt die Nummern der passenden Sätze auf dieser Seite. */
const tierfrage = (t: any) => (q: any): Zeile => q.belegSeite ? [q.frage, q.richtig.map((n: number) => t.text[q.belegSeite - 1].flat()[n - 1]).join('<br><i>oder</i> ')] : frage(q);
const ART: Record<string, (d: any, eltern: any) => Zeile[]> = {
  auswahl: d => [frage(d)],
  luecken: d => d.verben.map((v: any) => [v.verb, voll(v.satz, v.richtig)]),
  sortieren: d => d.verben.map((v: any) => [`${v[0]} → ${v[1]}`, d.eimer[v[2]]]),
  tippen: d => d.saetze.map((s: any) => [s.text, s.richtig]),
  umformen: d => d.saetze.map((s: any) => [s.text, `${s.verb} → ${b(s.richtig)}`]),
  fehlertext: d => d.fehler.map((f: any) => [f.wort, f.richtig]),
  zuordnen: d => d.karten.map((k: any) => [k.text, d.ziele[k.ziel] + (k.beweis ? `<br><small>Beweis: ${k.beweis.richtig ?? k.beweis}</small>` : '')]),
  verstecke: d => d.orte.map((o: any) => ['Versteck', o.name + (o.satz ? '' : ' (leer)')]),
  ordnen: d => d.saetze.map((s: any, i: number) => [`${i + 1}.`, s.text]),
  satzfinden: (d, e) => d.fragen.map((q: any) => [q.auftrag, e.saetze[q.richtig - 1].text]),
  behauptungen: d => d.behauptungen.map((q: any) => [`„${q.text}“`, `${b(q.stimmt ? d.stimmt : d.gelogen)}<br>${q.richtig}`]),
  steine: d => d.saetze.map((s: any) => [`${s.davor}<br>${s.satz.replace('___', '…')}`, s.passt.map((k: string) => d.anfaenge[k].text ?? d.anfaenge[k]).join(' / ')]),
  umstellen: d => d.saetze.map((s: any) => [s.teile.join(' | '), Object.values(s.neu).join('<br>')]),
  redezeichen: d => d.saetze.map((s: any, i: number) => [`Satz ${i + 1}`, s.text]),
  absatz: d => d.teile.map((t: any) => [t.name, t.wahl.filter((w: any) => w.lob).map((w: any) => w.text).join('<br>')]),
  belege: d => d.stufen.map((s: any) => [s.merkmal, s.text ? `„${s.text[s.richtig - 1]}“` : s.richtig]),
  stellen: d => [[kern(d.auftrag), d.richtig.map((n: number) => d.stuecke[n - 1]).join('<br>')]],
  umschreiben: d => d.saetze.map((s: any) => [s.satz, s.richtig]),
  hecke: d => d.runden.flatMap((r: any) => r.woerter.map((w: any) => [w.wort, w.richtig ? `raus, dafür: ${b(w.richtig)}` : 'passt, bleibt hängen'])),
  detektiv: d => d.saetze.map((s: any) => [s.text, Object.keys(s.beweist).map(m => d.merkmale[m].name).join(', ') || 'beweist nichts']),
  aufwecken: d => d.saetze.map((s: any) => [s.stuecke.map((x: string, i: number) => s.stoert.includes(i + 1) ? `<u>${x}</u>` : x).join(' '), s.richtig]),
};
const NAME: Record<string, string> = { auswahl: 'Verständnisfrage', luecken: 'Verben einsetzen', sortieren: 'Verben sortieren', tippen: 'Wörter antippen', umformen: 'Zusatzgeschichte ins Präteritum setzen', fehlertext: 'Fehlertext', zuordnen: 'Zuordnen', verstecke: 'Geißlein suchen', ordnen: 'Reihenfolge', satzfinden: 'Wendepunkte finden', behauptungen: 'Stimmt oder gelogen?', steine: 'Satzanfänge', umstellen: 'Sätze umstellen', redezeichen: 'Redezeichen setzen', absatz: 'Absatz bauen', belege: 'Merkmale belegen', stellen: 'Stellen im Text finden', umschreiben: 'Sätze umschreiben', hecke: 'Wörter schneiden und ersetzen', detektiv: 'Merkmale beweisen', aufwecken: 'Sätze verwandeln (Unterstrichenes stört)' };
/** Schritte ohne eine richtige Lösung. */
const OHNE = new Set(['dialog', 'lesen', 'weben', 'rueckfragen', 'heft', 'ueberschrift']);
const block = (art: string, d: any, eltern: any, zusatz = ''): Block => { if (!ART[art]) throw new Error(`Lösungen: Aufgabenart „${art}“ fehlt`); return { titel: NAME[art] + zusatz, zeilen: ART[art](d, eltern) }; };
function ablauf(d: any): Block[] {
  const l: Block[] = []; for (const x of d.ablauf.flat()) if (!OHNE.has(x.art)) { const w = x.inhalt.split('.'), n = w.pop()!, e = w.reduce((o: any, k: string) => o[k], d); l.push(block(x.art, e[n], e, x.vertiefung ? ' (entfällt in der Kurzfassung)' : '')); }
  if (d.zusatz) l.push(block(d.zusatz.art ?? 'fehlertext', d.zusatz, d, ' ⭐ goldene Zusatzaufgabe')); return l;
}
export const STATIONSLOESUNG: Record<string, Block[]> = {
  brunnen: ablauf(brunnen), ziegenhof: ablauf(ziegenhof), waldweg: ablauf(waldweg), knusperhaus: ablauf(knusperhaus), raeuberhaus: ablauf(raeuber), turm: ablauf(turm), hecke: ablauf(hecke), schloss: ablauf(schloss),
};
const s = tiermaerchen.sackraetsel;
/** Freiwillige Orte und Rätsel am Weg. */
export const WEGLOESUNG: [string, Block[]][] = [
  ['Großmutters Haus: Bericht oder Märchen?', ablauf(grossmutter)], ['Im Knusperhaus: Gretels List', ablauf(hexenhaus)], ['Im Räuberhaus: Wer spricht?', ablauf(raeuberhaus)],
  ['Rapunzels Turmzimmer: Die silberne Nuss', [block('detektiv', turmzimmer.detektiv, turmzimmer)]], ['Schlosshof: Alle aufwecken', [block('aufwecken', schlosshof.aufwecken, schlosshof)]],
  ['Rosenlabyrinth im Schlossgarten', [{ titel: 'Welcher Weg ist richtig?', zeilen: labyrinth.hauptspiel.map(frage) }]], ['Bonusspiel „Der große Irrgarten“', [{ titel: 'Zusätzliche Fragen (dazu kommen die Fragen aus dem Labyrinth und dem Märchenwettstreit)', zeilen: labyrinth.fragen.map(frage) }]],
  ['Der Igel: Der Hase und der Igel', [{ titel: 'Frage', zeilen: [frage(begegnungen.igel.maerchen.frage)] }]],
  ['Aschenputtels Tauben: Verben', [block('sortieren', begegnungen.tauben, begegnungen), { titel: 'Taubenrätsel', zeilen: [frage(begegnungen.tauben.raetsel)] }]],
  ['Müllerrätsel in der Mühle', mahlwerk.runden.map((r: any): Block => ({ titel: r.titel, zeilen: r.schritte.map((x: any, i: number): Zeile => [`${i + 1}.`, x.text]) }))],
  ['Das tapfere Schneiderlein: Redeverben', [{ titel: 'Rätsel', zeilen: schneiderlein.raetsel.map(frage) }]], ['Die sieben Zwerge: Märchenzahlen', [{ titel: 'Rätsel', zeilen: zwerge.raetsel.map(frage) }]],
  ['Die Waldfee: sieben verlorene Dinge', [{ titel: 'In welches Märchen gehört es?', zeilen: waldsuche.dinge.map((x: any): Zeile => [`${x.zeichen} ${x.name}`, x.richtig]) }]],
  ['Der gestiefelte Kater: Sackrätsel', [{ titel: 'Nur ein Zettel ist wahr', zeilen: Object.values(s).filter((x: any) => x?.frage && x.richtig).map(frage) }]],
  ...Object.values(tiermaerchen.tiere).map((t: any): [string, Block[]] => [`${t.wer}: ${t.titel}`, [{ titel: 'Fragen zum Märchen', zeilen: t.fragen.map(tierfrage(t)) }]]),
];
