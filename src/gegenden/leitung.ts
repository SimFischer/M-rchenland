// Was Gegenden vom Spiel brauchen, und was jede Gegend mitbringt.
import type { Gegend, Ziel } from '../welt/gegend';
import type { Welt } from '../welt/welt';
export interface Leitung {
  w: Welt; beschaeftigt(): boolean;
  /** Führt ein Erlebnis aus. Solange kann man nicht laufen, aber jederzeit Pause machen. */
  erleben(f: () => Promise<void>, danach?: () => void): void;
  /** Kleine Entdeckung: ein paar Sätze am Wegrand. */
  entdeckung(zeilen: () => any): () => void;
  igel(ort: string): Promise<void>; reisen(gegend: string, eingang: string): void; tauben: { besuch(): Promise<void>; ende(): void; anmelden(g: Gegend): void };
}
export interface Bauplan {
  /** Landschaft, Räume und feste Körper. Hängt nicht vom Spielstand ab. */
  bauen(): Promise<Gegend>;
  /** Figuren, Ziele und Bühnen passend zum Spielstand. */
  beleben(g: Gegend, l: Leitung): void;
}
export const zielBauer = (g: Gegend, l: Leitung) => (id: string, x: number, z: number, text: Ziel['text'], naehe: number, radius: number, y: number, aktion: () => void, aktiv = () => true, boden = g.hoehe(x, z)) => { const p = g.gruppe.position.clone().set(x, boden + y, z); g.ziele.push({ id, pos: () => p, radius, naehe, text, aktiv: () => !l.beschaeftigt() && aktiv(), aktion }); };
