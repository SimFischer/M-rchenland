// Was das iPad sich merkt: Karten, Deck, Wunderbücher, Siege. Je Spielstand des Märchenbuchs eine eigene Sammlung.
import { WOERTER, wortNormal } from '../kern/code';
import { platzLesen, TESTPLATZ } from '../kern/spielstand';
import { ideen } from './deck';
import { BUECHER, ENDPREIS, GEGNER, K, KARTEN, SELTEN, STARTDECK, ZIEHBAR, type Stufe } from './karten';

/** buecher: Für jedes Wunderbuch die Stufe, auf der es gewonnen wurde (Gegner × 3 + Schwierigkeit). */
export interface Sammlung { karten: string[]; gold: string[]; deck: string[]; buecher: number[]; siege: number[]; frei: boolean; erklaert: boolean; schwer: Record<string, number>; neu: string[]; /** Bis zu diesem Gegner sind die Dornen schon gewichen. */ enthuellt?: number }
const frisch = (): Sammlung => ({ karten: [...STARTDECK], gold: [], deck: [...STARTDECK], buecher: [0], siege: GEGNER.map(() => 0), frei: false, erklaert: false, schwer: {}, neu: [] });
const gewaehlt = Number(new URLSearchParams(location.search).get('platz')) || 0;
export const platz = gewaehlt === TESTPLATZ ? TESTPLATZ : Math.min(2, Math.max(0, gewaehlt));
/** Die Karte für einen selbst heißt wie die Figur, die das Kind im Märchenbuch spielt. */
K[ENDPREIS].name = ({ maedchen: 'Die Märchenerzählerin', junge: 'Der Märchenerzähler' } as Record<string, string>)[platzLesen(platz)?.figur?.wer ?? ''] ?? 'Das Märchenkind';
const FACH = `maerchen.karten${platz}`;
/** Die höchste Stufe, die dieses Kind schon geschafft hat. Aus ihr stammen Bücher, deren Herkunft niemand mehr kennt. */
const hoechste = (siege: number[]) => siege.reduce((n, x, g) => (x ? g * 3 + x - 1 : n), 0);
export let stand = frisch();
try { const s = JSON.parse(localStorage.getItem(FACH) ?? 'null'); if (s) { const { packs, ...rest } = s; stand = { ...frisch(), ...rest }; if (!s.buecher) stand.buecher = Array(Math.min(9, Number(packs) || 0)).fill(hoechste(stand.siege)); stand.karten = stand.karten.filter(k => K[k]); stand.deck = stand.deck.filter(k => K[k]); } } catch { /* ohne Speicher */ }
export const sichern = () => { try { localStorage.setItem(FACH, JSON.stringify(stand)); } catch { /* ohne Speicher gilt es nur für diese Sitzung */ } };
export const hat = (id: string) => stand.karten.includes(id);
/** Eine Schwierigkeit ist offen, wenn die vorige geschafft ist. Ein Gegner öffnet sich, sobald der vorige als Geselle besiegt ist. */
export const offen = (g: number, grad: number) => (g === 0 || stand.siege[g] > 0 || stand.siege[g - 1] > 1) && stand.siege[g] >= grad;

// ---------- Wunderbücher ----------
/** So viele Karten fliegen aus einem Wunderbuch. */
export const PRO_BUCH = 3;
const RANG = Object.keys(SELTEN) as Stufe[];
/** Welche Seltenheiten stecken in einem Buch dieser Stufe? */
export const darin = (buch: number): Stufe[] => RANG.filter(s => BUECHER[buch][s]);
export const beste = (buch: number): Stufe => darin(buch).at(-1)!;
/** Auf welcher Stufe findet man diese Seltenheit zuerst? */
export const fundort = (s: Stufe) => { const n = BUECHER.findIndex(b => b[s]); return { g: Math.floor(n / 3), grad: n % 3 }; };
/** Wie viele neue Karten kann ein Buch dieser Stufe noch enthalten? */
export const nochNeu = (buch: number) => ZIEHBAR.filter(k => k.id !== ENDPREIS && BUECHER[buch][k.stufe] && !hat(k.id)).length;
/** Schlägt ein Wunderbuch auf. Solange dort etwas fehlt, ist jede Karte neu. Danach werden Karten golden. */
export function packOeffnen(z: () => number = Math.random): { id: string; gold: boolean }[] {
  const art = stand.buecher.shift(); if (art === undefined) return []; const buch = BUECHER[art], l: { id: string; gold: boolean }[] = [];
  for (let i = 0; i < PRO_BUCH; i++) {
    const fehlt = ZIEHBAR.filter(k => k.id !== ENDPREIS && buch[k.stufe] && !hat(k.id)), gold = !fehlt.length, topf = gold ? KARTEN.filter(k => buch[k.stufe] && hat(k.id) && !stand.gold.includes(k.id)) : fehlt; if (!topf.length) break;
    // Erst entscheidet die Seltenheit, dann das Los. Ist eine Seltenheit versprochen, kommt sie beim ersten Zug.
    const da = RANG.filter(s => topf.some(k => k.stufe === s)); let r = z() * da.reduce((n, s) => n + buch[s]!, 0), stufe = da[0]; for (const s of da) { stufe = s; if ((r -= buch[s]!) < 0) break; } if (i === 0 && buch.sicher && da.includes(buch.sicher)) stufe = buch.sicher;
    const wahl = topf.filter(k => k.stufe === stufe), k = wahl[Math.floor(z() * wahl.length)]; (gold ? stand.gold : stand.karten).push(k.id); if (!gold) stand.neu.push(k.id); l.push({ id: k.id, gold });
  }
  // Das Beste zuletzt
  l.sort((a, b) => RANG.indexOf(K[a.id].stufe) - RANG.indexOf(K[b.id].stufe)); sichern(); return l;
}
export interface Lohn { buch: number; /** zum ersten Mal geschafft */ erster: boolean; /** Seltenheit, die ab jetzt in den Büchern steckt */ neu: Stufe | null; /** die besondere Karte für den letzten Sieg */ preis: boolean }
/** Für den Sieg gibt es das Buch dieser Stufe, für die Niederlage das der Stufe davor. */
export function belohnen(g: number, grad: number, sieg: boolean): Lohn {
  const hier = g * 3 + grad, war = moeglich(), erster = sieg && stand.siege[g] === grad, buch = sieg ? hier : Math.max(0, hier - 1); if (erster) stand.siege[g]++;
  const preis = erster && g === GEGNER.length - 1 && grad === 2; if (preis) { if (!hat(ENDPREIS)) { stand.karten.push(ENDPREIS); stand.neu.push(ENDPREIS); } else if (!stand.gold.includes(ENDPREIS)) stand.gold.push(ENDPREIS); }
  stand.buecher.push(buch); sichern(); const jetzt = moeglich(); return { buch, erster, neu: RANG.filter(s => jetzt.has(s) && !war.has(s)).at(-1) ?? null, preis };
}
/** Alle Seltenheiten, die auf den offenen Stufen zu finden sind. */
const moeglich = () => new Set(BUECHER.flatMap((_, n) => (offen(Math.floor(n / 3), n % 3) ? darin(n) : [])));
/** Ein brauchbares Deck für den schnellen Start. */
export function deckVorschlag() { stand.deck = ideen(stand.karten)[0].deck; sichern(); }

// ---------- Sammelspruch aus sieben Märchenwörtern: 33 Karten, 3 × 2 Bit Siege, 2 Bit Wunderbücher. Das siebte Wort prüft. ----------
const mal = (a: number, b: number) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a <<= 1; if (a & 128) a ^= 0x83; } return r; };
const pruef = (w: number[]) => w.reduce((n, x, i) => n ^ mal(i + 2, x), 29), MASKE = [0b1010110, 0b0110011, 0b1001101, 0b0101010, 0b1100101, 0b0011011], N = ZIEHBAR.length, WORTE = 6;
export function spruch(s: Sammlung = stand): string[] {
  let bits: number[] = ZIEHBAR.map(k => +s.karten.includes(k.id)); for (const x of s.siege) bits.push(x & 1, x >> 1); const p = Math.min(3, s.buecher.length); bits.push(p & 1, p >> 1);
  const w = MASKE.map((_, i) => bits.slice(i * 7, i * 7 + 7).reduce((n, b, j) => n | (b << j), 0) ^ MASKE[i]); return [...w, pruef(w)].map(i => WOERTER[i]);
}
export function spruchLaden(t: string[]): boolean {
  const alle = WOERTER.map(wortNormal), w = t.map(x => alle.indexOf(wortNormal(x))); if (w.length !== WORTE + 1 || w.includes(-1) || pruef(w.slice(0, WORTE)) !== w[WORTE]) return false;
  const bits = w.slice(0, WORTE).flatMap((x, i) => Array.from({ length: 7 }, (_, j) => ((x ^ MASKE[i]) >> j) & 1)), alt = stand, siege = GEGNER.map((_, i) => bits[N + i * 2] | (bits[N + 1 + i * 2] << 1));
  stand = { ...frisch(), frei: true, erklaert: true, schwer: alt.schwer, karten: [...STARTDECK, ...ZIEHBAR.filter((_, i) => bits[i]).map(k => k.id)], siege, buecher: Array(bits[N + 6] | (bits[N + 7] << 1)).fill(hoechste(siege)) };
  deckVorschlag(); sichern(); return true;
}
/** Nur zum Ausprobieren. */
export function alleKarten() { stand.karten = KARTEN.map(k => k.id); stand.siege = GEGNER.map(() => 3); while (stand.buecher.length < 3) stand.buecher.push(8); deckVorschlag(); }
// Der Testspielstand der Lehrkraft beginnt mit allem, was es gibt.
if (platz === TESTPLATZ && platzLesen(platz) && !stand.frei) { stand.frei = true; alleKarten(); }
