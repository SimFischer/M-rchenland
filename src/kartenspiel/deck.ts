// Hilfen beim Deckbau: Welche Karten passen zusammen und warum? Dazu drei Ideen für ein Deck.
import { DECK, K, MERKMALE, SELTEN, type Merkmal, type Stufe } from './karten';

/** Karten, die eine andere Karte beim Namen nennen: a hilft b. */
const HILFT: [string, string][] = [['gretel', 'haensel'], ['grossmutter', 'rotkaeppchen'], ['taube', 'aschenputtel'], ['frosch', 'prinzessin'], ['rapunzel', 'koenigssohn'], ['rosenprinz', 'dornroeschen'], ['geissenmutter', 'siebengeisslein'], ['geisslein', 'geissenmutter'], ['siebengeisslein', 'geissenmutter'], ['kreidewolf', 'geissenmutter']];
export type Grund = 'hilft' | 'maerchen' | 'merkmal';
export const hilft = (a: string, b: string) => HILFT.some(([x, y]) => (x === a && y === b) || (x === b && y === a)) || [[a, b], [b, a]].some(([x, y]) => (x === 'hahn' && K[y].merkmale.includes('tier') && y !== 'du') || (x === 'zwerg' && K[y].merkmale.includes('zahl')));
/** „Das Gute“ steht auf fast jeder Karte. Darum zählt es hier nicht als Verbindung. */
const EIGEN = (Object.keys(MERKMALE) as Merkmal[]).filter(m => m !== 'gut');
export const gemeinsam = (a: string, b: string) => EIGEN.filter(m => K[a].merkmale.includes(m) && K[b].merkmale.includes(m));
/** Warum passen zwei Karten zusammen? Der stärkste Grund gewinnt. */
export const grund = (a: string, b: string): Grund | null => a === b ? null : K[a].maerchen === K[b].maerchen ? 'maerchen' : hilft(a, b) ? 'hilft' : gemeinsam(a, b).length ? 'merkmal' : null;
/** Was steckt in einem Deck? Märchen ab zwei Karten, Merkmale ab drei. */
export function ueberblick(deck: string[]) {
  const z = <T extends string>(l: T[]) => { const m = new Map<T, number>(); for (const x of l) m.set(x, (m.get(x) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
  return { maerchen: z(deck.map(id => K[id].maerchen)).filter(([, n]) => n > 1), merkmale: z(deck.flatMap(id => K[id].merkmale)).filter(([, n]) => n > 2) };
}
export interface Idee { name: string; warum: string; deck: string[] }
const RANG = Object.keys(SELTEN) as Stufe[], kann = (id: string) => K[id].kraft + RANG.indexOf(K[id].stufe) * 1.4;
/** Nimmt Karte für Karte die beste. Was schon im Deck liegt, zählt mit. */
function bauen(karten: string[], wert: (id: string, l: string[]) => number) { const l: string[] = [], rest = [...karten]; while (l.length < DECK && rest.length) { let b = 0; rest.forEach((x, i) => { if (wert(x, l) > wert(rest[b], l)) b = i; }); l.push(...rest.splice(b, 1)); } return l; }
const liste = (l: string[]) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`;
/** Drei verschiedene Wege zu einem Deck, jeweils mit einer Begründung in einem Satz. */
export function ideen(karten: string[]): Idee[] {
  const anzahl = (id: string, l: string[]) => l.filter(x => K[x].maerchen === K[id].maerchen).length, moeglich = (id: string) => karten.filter(x => K[x].maerchen === K[id].maerchen).length;
  const a = bauen(karten, (id, l) => kann(id) * .7 + Math.min(2, anzahl(id, l)) * 3.4 + Math.min(3, moeglich(id)) * .9 + l.filter(x => hilft(x, id)).length * .8), paare = ueberblick(a).maerchen;
  const m = EIGEN.map(x => { const l = karten.filter(id => K[id].merkmale.includes(x)); return { x, n: l.length, w: Math.min(8, l.length) * 2.2 + l.map(kann).sort((p, q) => q - p).slice(0, 7).reduce((s, v) => s + v, 0) * .5 }; }).sort((p, q) => q.w - p.w)[0], b = bauen(karten, (id, l) => kann(id) * .6 + (K[id].merkmale.includes(m.x) ? 7 : 0) + anzahl(id, l) * .8);
  const c = bauen(karten, id => kann(id)), stark = [...c].sort((p, q) => K[q].kraft - K[p].kraft).slice(0, 3).map(id => K[id].name);
  return [{ name: 'Märchen-Bünde', warum: paare.length ? `Hier gehören viele Karten zusammen, zum Beispiel ${paare[0][1]} aus „${paare[0][0]}“. Lege sie auf dieselbe Seite.` : 'Diese Karten helfen einander.', deck: a }, { name: MERKMALE[m.x].name, warum: `${b.filter(id => K[id].merkmale.includes(m.x)).length} Karten haben dieses Merkmal. Drei davon auf einer Seite ergeben eine Merkmal-Kombo.`, deck: b }, { name: 'Starke Einzelgänger', warum: `Hier zählt vor allem die eigene Kraft, zum Beispiel bei: ${liste(stark)}.`, deck: c }];
}
