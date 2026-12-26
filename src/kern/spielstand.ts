import reihenfolge from '../inhalte/stationen.yaml';
import { codeErzeugen, codeLesen } from './code';

export interface StationInfo { id: string; nummer: number; an: boolean; gebaut: boolean; titel: string; maerchen: string; thema: string }
export const STATIONEN: StationInfo[] = reihenfolge.stationen;
export const VERTIEFUNGEN: boolean = reihenfolge.vertiefungen;
export interface Aussehen { wer: '' | 'maedchen' | 'junge'; hut: string; kleid: string }
export interface Stand { figur: Aussehen; fertig: string[]; teil: Record<string, number>; sterne: string[]; seiten: number[]; kammern: number; ueben: Record<string, number>; gesehen: string[] }
export interface Einstellungen { ruhig: boolean; knueppel: boolean; bildrate: boolean; qualitaet: 'auto' | 'niedrig' | 'mittel' | 'hoch' }
export const PLAETZE = [{ zeichen: '👑', name: 'Krone' }, { zeichen: '🐸', name: 'Frosch' }, { zeichen: '⭐', name: 'Stern' }];

const leer = (): Stand => ({ figur: { wer: '', hut: 'ohne', kleid: 'bauer' }, fertig: [], teil: {}, sterne: [], seiten: [], kammern: 0, ueben: {}, gesehen: [] });
const lesen = <T>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const schreiben = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const einstellungen: Einstellungen = {
  knueppel: false, bildrate: false, qualitaet: 'auto',
  ruhig: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  ...(lesen<Einstellungen>('maerchen.einstellungen') ?? {}),
};
export const einstellungenSichern = () => schreiben('maerchen.einstellungen', einstellungen);

export const spiel = { platz: 0, stand: leer() };
export const platzLesen = (i: number) => { const s = lesen<Stand>(`maerchen.stand${i}`); return s ? { ...leer(), ...s } : null; };
export function platzWaehlen(i: number) { spiel.platz = i; spiel.stand = platzLesen(i) ?? leer(); }
export const sichern = () => schreiben(`maerchen.stand${spiel.platz}`, spiel.stand);
export function neuBeginnen(i: number) { try { localStorage.removeItem(`maerchen.stand${i}`); } catch { /* ohne Speicher */ } if (i === spiel.platz) spiel.stand = leer(); }

export const istFertig = (id: string) => spiel.stand.fertig.includes(id);
export const meinCode = () => codeErzeugen({
  stationen: STATIONEN.filter(s => s.nummer <= 7 && istFertig(s.id)).reduce((b, s) => b | (1 << (s.nummer - 1)), 0),
  kammern: spiel.stand.kammern,
  seiten: spiel.stand.seiten.reduce((b, n) => b | (1 << (n - 1)), 0),
});
export function codeLaden(woerter: string[]): { ok: boolean; unbekannt?: string } {
  const e = codeLesen(woerter);
  if (!e.stand) return { ok: false, unbekannt: e.unbekannt };
  const s = leer(), c = e.stand; s.figur = { ...spiel.stand.figur };
  s.fertig = STATIONEN.filter(x => x.nummer <= 7 && c.stationen & (1 << (x.nummer - 1))).map(x => x.id);
  if (c.kammern === 3) s.fertig.push('schloss');
  s.kammern = c.kammern;
  for (let n = 1; n <= 12; n++) if (c.seiten & (1 << (n - 1))) s.seiten.push(n);
  spiel.stand = s;
  return { ok: true };
}
