// Was das iPad sich merkt: Karten, Deck, Wunderbücher, Siege. Je Spielstand des Märchenbuchs eine eigene Sammlung.
import { WOERTER, wortNormal } from '../kern/code';
import { DECK, GEGNER, K, KARTEN, SELTEN, STARTDECK, ZIEHBAR, type Stufe } from './karten';

export interface Sammlung { karten: string[]; gold: string[]; deck: string[]; packs: number; siege: number[]; frei: boolean; erklaert: boolean; schwer: Record<string, number>; neu: string[] }
const frisch = (): Sammlung => ({ karten: [...STARTDECK], gold: [], deck: [...STARTDECK], packs: 1, siege: GEGNER.map(() => 0), frei: false, erklaert: false, schwer: {}, neu: [] });
export const platz = Math.min(2, Math.max(0, Number(new URLSearchParams(location.search).get('platz')) || 0));
const FACH = `maerchen.karten${platz}`;
export let stand = frisch();
try { const s = JSON.parse(localStorage.getItem(FACH) ?? 'null'); if (s) { stand = { ...frisch(), ...s }; stand.karten = stand.karten.filter(k => K[k]); stand.deck = stand.deck.filter(k => K[k]); } } catch { /* ohne Speicher */ }
export const sichern = () => { try { localStorage.setItem(FACH, JSON.stringify(stand)); } catch { /* ohne Speicher gilt es nur für diese Sitzung */ } };
export const hat = (id: string) => stand.karten.includes(id);
/** Grad 1 bis 3 ist offen, wenn der vorige geschafft ist. Ein Gegner öffnet sich, sobald der vorige einmal besiegt ist. */
export const offen = (g: number, grad: number) => (g === 0 || stand.siege[g - 1] > 0) && stand.siege[g] >= grad;

/** So viele Karten fliegen aus einem Wunderbuch. */
export const PRO_BUCH = 5;
/** Schlägt ein Wunderbuch auf. Solange etwas fehlt, ist jede neu. Danach werden Karten golden. */
export function packOeffnen(z: () => number = Math.random): { id: string; gold: boolean }[] {
  if (stand.packs < 1) return []; stand.packs--; const l: { id: string; gold: boolean }[] = [];
  for (let i = 0; i < PRO_BUCH; i++) {
    const fehlt = ZIEHBAR.filter(k => !hat(k.id)), gold = !fehlt.length, topf = gold ? KARTEN.filter(k => !stand.gold.includes(k.id)) : fehlt; if (!topf.length) break;
    // Erst entscheidet die Seltenheit, dann das Los.
    const da = (Object.keys(SELTEN) as Stufe[]).filter(s => topf.some(k => k.stufe === s)); let r = z() * da.reduce((n, s) => n + SELTEN[s].gewicht, 0), stufe = da[0]; for (const s of da) { stufe = s; if ((r -= SELTEN[s].gewicht) < 0) break; }
    const wahl = topf.filter(k => k.stufe === stufe), k = wahl[Math.floor(z() * wahl.length)]; (gold ? stand.gold : stand.karten).push(k.id); if (!gold) stand.neu.push(k.id); l.push({ id: k.id, gold });
  }
  // Das Beste zuletzt
  const rang = Object.keys(SELTEN); l.sort((a, b) => rang.indexOf(K[a.id].stufe) - rang.indexOf(K[b.id].stufe)); sichern(); return l;
}
export function belohnen(g: number, grad: number, sieg: boolean) { const erster = sieg && stand.siege[g] === grad; if (erster) stand.siege[g]++; const n = erster ? 2 : 1; stand.packs += n; sichern(); return n; }
/** Ein brauchbares Deck: seltene und starke Karten zuerst, dazu passende Freunde. */
export function deckVorschlag() {
  const rang = Object.keys(SELTEN), wert = (id: string, l: string[]) => rang.indexOf(K[id].stufe) * 2 + K[id].kraft * .4 + l.filter(x => K[x].maerchen === K[id].maerchen).length * 1.6; const l: string[] = [], rest = [...stand.karten];
  // Jede Wahl berücksichtigt, was schon da ist: Figuren aus demselben Märchen helfen einander.
  while (l.length < DECK && rest.length) { rest.sort((a, b) => wert(b, l) - wert(a, l)); l.push(rest.shift()!); } stand.deck = l; sichern();
}

// ---------- Sammelspruch aus sieben Märchenwörtern: 33 Karten, 3 × 2 Bit Siege, 2 Bit Wunderbücher. Das siebte Wort prüft. ----------
const mal = (a: number, b: number) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a <<= 1; if (a & 128) a ^= 0x83; } return r; };
const pruef = (w: number[]) => w.reduce((n, x, i) => n ^ mal(i + 2, x), 29), MASKE = [0b1010110, 0b0110011, 0b1001101, 0b0101010, 0b1100101, 0b0011011], N = ZIEHBAR.length, WORTE = 6;
export function spruch(s: Sammlung = stand): string[] {
  let bits: number[] = ZIEHBAR.map(k => +s.karten.includes(k.id)); for (const x of s.siege) bits.push(x & 1, x >> 1); const p = Math.min(3, s.packs); bits.push(p & 1, p >> 1);
  const w = MASKE.map((_, i) => bits.slice(i * 7, i * 7 + 7).reduce((n, b, j) => n | (b << j), 0) ^ MASKE[i]); return [...w, pruef(w)].map(i => WOERTER[i]);
}
export function spruchLaden(t: string[]): boolean {
  const alle = WOERTER.map(wortNormal), w = t.map(x => alle.indexOf(wortNormal(x))); if (w.length !== WORTE + 1 || w.includes(-1) || pruef(w.slice(0, WORTE)) !== w[WORTE]) return false;
  const bits = w.slice(0, WORTE).flatMap((x, i) => Array.from({ length: 7 }, (_, j) => ((x ^ MASKE[i]) >> j) & 1)), alt = stand;
  stand = { ...frisch(), frei: true, erklaert: true, schwer: alt.schwer, karten: [...STARTDECK, ...ZIEHBAR.filter((_, i) => bits[i]).map(k => k.id)], siege: GEGNER.map((_, i) => bits[N + i * 2] | (bits[N + 1 + i * 2] << 1)), packs: bits[N + 6] | (bits[N + 7] << 1) };
  deckVorschlag(); sichern(); return true;
}
/** Nur zum Ausprobieren. */
export function alleKarten() { stand.karten = KARTEN.map(k => k.id); stand.siege = GEGNER.map(() => 3); stand.packs = Math.max(3, stand.packs); deckVorschlag(); }
