// Speichercode aus vier Märchenwörtern.
// Drei Wörter (3 × 7 Bit) tragen den Spielstand, das vierte ist die Prüfung.
// Die Prüfung rechnet im Körper GF(128). So wird jedes einzelne falsche Wort
// und jede Vertauschung von zwei Wörtern sicher erkannt.
import daten from '../inhalte/zauberwoerter.yaml';

export interface CodeStand { stationen: number; kammern: number; seiten: number } // Bitmasken: 7 Bit, 0 bis 3, 12 Bit
export const WOERTER: string[] = daten.gruppen.flatMap((g: any) => g.woerter.map((w: any) => w[0]));
export const BILDER: string[] = daten.gruppen.flatMap((g: any) => g.woerter.map((w: any) => w[1]));
export const GRUPPEN: string[] = daten.gruppen.map((g: any) => g.name);

const mal = (a: number, b: number) => {
  let r = 0;
  for (; b; b >>= 1) { if (b & 1) r ^= a; a <<= 1; if (a & 128) a ^= 0x83; }
  return r;
};
const pruefwort = (w: number[]) => mal(2, w[0]) ^ mal(3, w[1]) ^ mal(4, w[2]) ^ 77;
const MASKE = [0b0110101, 0b1010011, 0b0011110];

export function codeErzeugen(s: CodeStand): string[] {
  const n = (s.stationen & 127) | ((s.kammern & 3) << 7) | ((s.seiten & 4095) << 9);
  const w = [n & 127, (n >> 7) & 127, (n >> 14) & 127].map((x, i) => x ^ MASKE[i]);
  return [...w, pruefwort(w)].map(i => WOERTER[i]);
}
export const wortNormal = (t: string) => t.trim().toUpperCase().replace(/AE/g, 'Ä').replace(/OE/g, 'Ö').replace(/UE/g, 'Ü').replace(/ß/g, 'SS');
const NORMAL = WOERTER.map(wortNormal);
export function codeLesen(woerter: string[]): { stand?: CodeStand; unbekannt?: string } {
  const w: number[] = [];
  for (const t of woerter) { const i = NORMAL.indexOf(wortNormal(t)); if (i < 0) return { unbekannt: t }; w.push(i); }
  if (w.length !== 4 || pruefwort(w) !== w[3]) return {};
  const [a, b, c] = w.slice(0, 3).map((x, i) => x ^ MASKE[i]);
  const n = a | (b << 7) | (c << 14);
  return { stand: { stationen: n & 127, kammern: (n >> 7) & 3, seiten: (n >> 9) & 4095 } };
}
