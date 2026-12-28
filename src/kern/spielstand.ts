// Der ganze Spielzustand liegt hier. Alle anderen Dateien dürfen ihn nur lesen und ändern ihn über „merken“.
import reihenfolge from '../inhalte/stationen.yaml';
import { codeErzeugen, codeLesen } from './code';
import { klasse } from './klasse';

export interface StationInfo { id: string; nummer: number; an: boolean; gebaut: boolean; titel: string; maerchen: string; thema: string }
export const STATIONEN: StationInfo[] = reihenfolge.stationen.map((s: StationInfo) => ({ ...s, an: s.an && klasse.an.includes(s.nummer) }));
export const VERTIEFUNGEN: boolean = reihenfolge.vertiefungen && !klasse.kurz;
export interface Aussehen { wer: '' | 'maedchen' | 'junge'; hut: string; kleid: string; licht?: string; seite?: string; pferd?: string; sattel?: string; zaum?: string }
/** Ein Baustein des eigenen Märchens: Bild und Stichwort. Bleibt nur auf diesem Gerät. */
export interface Faden { z: string; t: string; eigen?: boolean }
/** antworten: Stichwörter zu Rumpelstilzchens Rückfragen, „?“ heißt „überlege ich später“. */
export interface Plan { faeden: Record<string, Faden[]>; antworten: Record<string, string>; titel: string }
export interface Stand { figur: Aussehen; fertig: string[]; teil: Record<string, number>; stelle: Record<string, number>; sterne: string[]; seiten: number[]; kammern: number; ueben: Record<string, number>; gesehen: string[]; plan: Plan }
export interface Einstellungen { ruhig: boolean; knueppel: boolean; bildrate: boolean; qualitaet: 'auto' | 'niedrig' | 'mittel' | 'hoch' }
export const PLAETZE = [{ zeichen: '👑', name: 'Krone' }, { zeichen: '🐸', name: 'Frosch' }, { zeichen: '⭐', name: 'Stern' }];
/** Eigener Spielstand der Lehrkraft zum Ausprobieren. Er steht nicht auf der Startseite und berührt die drei Spielstände der Kinder nicht. */
export const TESTPLATZ = 9;

const leer = (): Stand => ({ figur: { wer: '', hut: 'ohne', kleid: 'bauer' }, fertig: [], teil: {}, stelle: {}, sterne: [], seiten: [], kammern: 0, ueben: {}, gesehen: [], plan: { faeden: {}, antworten: {}, titel: '' } });
const lesen = <T>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const schreiben = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const einstellungen: Einstellungen = {
  knueppel: false, bildrate: false, qualitaet: 'auto',
  ruhig: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  ...(lesen<Einstellungen>('maerchen.einstellungen') ?? {}),
};
export const einstellungenSichern = () => schreiben('maerchen.einstellungen', einstellungen);

type Nur<T> = T extends (infer U)[] ? readonly Nur<U>[] : T extends object ? { readonly [K in keyof T]: Nur<T[K]> } : T;
const intern = { platz: 0, stand: leer() };
/** Nur lesen! Geändert wird über „merken“. */
export const spiel: { readonly platz: number; readonly stand: Nur<Stand> } = intern;
export const platzLesen = (i: number) => { const s = lesen<Stand>(`maerchen.stand${i}`); return s ? { ...leer(), ...s } : null; };
export function platzWaehlen(i: number) { intern.platz = i; intern.stand = platzLesen(i) ?? leer(); melden(); }
export const sichern = () => schreiben(`maerchen.stand${intern.platz}`, intern.stand);
const horcher = new Set<() => void>(), melden = () => { for (const h of horcher) h(); };
/** Wird nach jeder Änderung gerufen. Liefert eine Funktion zum Abmelden. */
export const beiAenderung = (f: () => void) => { horcher.add(f); return () => { horcher.delete(f); }; };
const aendern = (f: (s: Stand) => void) => { f(intern.stand); sichern(); melden(); };
const einmal = <T>(l: T[], x: T) => { if (!l.includes(x)) l.push(x); };
/** Alles, was sich im Spiel ändern kann. Jede Änderung wird sofort gespeichert. */
export const merken = {
  /** Abschnitt n einer Station ist geschafft. */
  teil: (id: string, n: number) => aendern(s => { s.teil[id] = Math.max(s.teil[id] ?? 0, n); s.stelle[id] = 0; }),
  /** Schritt n im laufenden Abschnitt ist geschafft, zum Beispiel ein Gespräch. */
  stelle: (id: string, n: number) => aendern(s => { s.stelle[id] = n; }),
  /** Eine gerettete Station noch einmal üben: ab Abschnitt „ab“. */
  nochmal: (id: string, ab: number) => aendern(s => { s.teil[id] = ab; s.stelle[id] = 0; s.gesehen = s.gesehen.filter(x => !x.startsWith(id + ':')); }),
  fertig: (id: string) => aendern(s => { einmal(s.fertig, id); if (id === 'schloss') s.kammern = 3; }), stern: (id: string) => aendern(s => einmal(s.sterne, id)), seite: (n: number) => aendern(s => einmal(s.seiten, n)),
  gesehen: (x: string) => aendern(s => einmal(s.gesehen, x)), schwierig: (wort: string) => aendern(s => { s.ueben[wort] = (s.ueben[wort] ?? 0) + 1; }),
  /** Kammer n der Märchenweberei steht im Heft (1 oder 2; die dritte zählt mit dem geretteten Schloss). */
  kammern: (n: number) => aendern(s => { s.kammern = Math.max(s.kammern, n); }),
  faden: (feld: string, l: Faden[]) => aendern(s => { s.plan.faeden[feld] = l; }), antwort: (id: string, t: string) => aendern(s => { s.plan.antworten[id] = t; }), titel: (t: string) => aendern(s => { s.plan.titel = t; }), planLeeren: () => aendern(s => { s.plan = leer().plan; }),
  figur: (f: Partial<Aussehen>) => aendern(s => { Object.assign(s.figur, f); }),
};
/** Legt den Testspielstand frisch an: alle Orte, alle goldenen Seiten und die genannten Nebenaufgaben. Meldet, ob das Gerät speichern kann. */
export const testStandAnlegen = (gesehen: string[]) => {
  try { localStorage.removeItem(`maerchen.karten${TESTPLATZ}`); } catch { /* ohne Speicher */ }
  return schreiben(`maerchen.stand${TESTPLATZ}`, { ...leer(), figur: { wer: 'maedchen', hut: 'ohne', kleid: 'bauer' }, fertig: reihenfolge.stationen.map((s: StationInfo) => s.id), seiten: Array.from({ length: 12 }, (_, i) => i + 1), kammern: 3, gesehen } satisfies Stand);
};
export function neuBeginnen(i: number) { try { localStorage.removeItem(`maerchen.stand${i}`); } catch { /* ohne Speicher */ } if (i === intern.platz) { intern.stand = leer(); melden(); } }

const AUS = new Set(STATIONEN.filter(s => !s.an).map(s => s.id));
/** Vom Kind selbst gerettet. */
export const gerettet = (id: string) => spiel.stand.fertig.includes(id);
/** Gerettet oder von der Lehrkraft ausgeschaltet. Beides heißt: Der Ort ist bunt und der Weg dahinter frei. */
export const istFertig = (id: string) => gerettet(id) || AUS.has(id);
export const wieVieleGerettet = (s: { fertig: readonly string[] }) => s.fertig.filter(id => !AUS.has(id)).length;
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
  s.kammern = c.kammern; if (c.kammern === 1 || c.kammern === 2) s.teil.schloss = c.kammern + 1; // weiter mit der nächsten Kammer
  for (let n = 1; n <= 12; n++) if (c.seiten & (1 << (n - 1))) s.seiten.push(n);
  intern.stand = s; melden();
  return { ok: true };
}
