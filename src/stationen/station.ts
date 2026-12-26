import type { Welt } from '../welt/welt';
/** Jede Station ist ein eigener Baustein mit dieser Schnittstelle. */
export interface Umgebung { welt: Welt | null; flach?: import('../welt/flach').Flach }
export interface Station {
  id: string;
  /** Figuren und Gegenstände aufstellen. gerettet = Ort ist schon farbig. */
  aufbauen(u: Umgebung, gerettet: boolean): void;
  /** Spielt die Station ab dem gespeicherten Teil. Liefert true, wenn sie gelöst ist. */
  spielen(): Promise<boolean>;
  /** Freiwillige goldene Zusatzaufgabe. */
  zusatz?(): Promise<void>;
  seite: { titel: string; merkregel: string[] };
}
