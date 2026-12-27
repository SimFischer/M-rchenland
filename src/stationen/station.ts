// Was eine Station ausmacht: Inhalt (YAML) und eine Bühne (was man sieht). Den Ablauf übernimmt ablauf.ts.
import type { Punkt, Zeile } from '../ui/ui';
import type { SortBuehne } from '../ui/sortieren';
import type { Gegend } from '../welt/gegend';
import type { Welt } from '../welt/welt';

/** Die Bühne zeigt, was in den Aufgaben geschieht. Nur die ersten Punkte sind Pflicht. */
export interface Buehne {
  /** Die gemalte Karte zeigt keine Szenen. */
  readonly flach?: boolean;
  /** Kamera und Kulisse für einen Schritt. panel = rechts liegt das Pergament. */
  ansicht(name: string, panel: boolean): Promise<void>;
  /** Alles zurück in den Zustand zum Herumlaufen. */
  ende(): void;
  redet(wer: string): void;
  verwandeln(): Promise<void>;
  nachher(): void;
  sort?: SortBuehne;
  // Dinge zum Aussuchen (am Brunnen: goldene Kugeln)
  kugeln?(n: number, weg: number[]): void; kugelWo?(i: number): Punkt; heben?(i: number): void; befreit?(i: number): Promise<void>; zurueck?(i: number): void;
  // Verstecke zum Absuchen, Tore zum Zuordnen, Szenen zu geordneten Sätzen (Ziegenhof)
  /** Fliegt nah an Versteck i heran. Danach kann man die Kamera drehen und mit versteckZoom näher holen. */
  versteckNah?(i: number): Promise<void>; versteckZoom?(f: number): void;
  versteckWo?(i: number): Punkt; verstecke?(offen: number[]): void; gefunden?(i: number, satz: number | null): Promise<void>;
  torWo?(i: number): Punkt; durchTor?(karte: number, tor: number): Promise<void>; torZu?(tor: number): void; szene?(i: number): Promise<void>;
  // Figuren vor dem Zuordnen zeigen, Verkleidung des Wolfs (Waldweg)
  karteZeigen?(i: number): Promise<void>; karteFertig?(i: number): void; verkleidung?(gefallen: number): void; entlarvt?(i: number): Promise<void>; wahr?(): Promise<void>;
  // Kieselsteine leuchten lassen oder als Brot verfüttern (Knusperhaus)
  steineBisher?(n: number): void; stein?(i: number, gut: boolean): Promise<void>;
  /** n Tiere haben ihren Satz zurück und stehen aufeinander (Räuberhaus). */
  turm?(n: number, sofort: boolean): Promise<void> | void;
  /** Die Figur steht auf Stufe n des Zopfs oder rutscht ein Stück ab (Turm). */
  stufe?(n: number, sofort: boolean): Promise<void> | void; rutscht?(): Promise<void> | void;
  /** Vier Wörter hängen in der Hecke: Platz für die Schilder, zurückwachsen, abfallen, aufblühen. n Ranken sind frei (Dornenhecke). */
  wortWo?(i: number): Punkt; ranke?(n: number, sofort: boolean): void; waechst?(i: number): void; geschnitten?(i: number): void; ersetzt?(i: number): void; rankeFertig?(n: number): Promise<void> | void;
  /** Ein Goldfaden wird gesponnen, danach zeigt der Webstuhl den neuen Teppich (Schloss). */
  faden?(z: string): Promise<void> | void; teppich?(): void; kammerFertig?(n: number): Promise<void> | void; fest?(): Promise<void> | void;
  // Freiwillige Extras
  paar?(an: boolean): void; farbe?(r: number): void; geschichte?(i: number, gelungen: boolean): Promise<void>; geschichteEnde?(): void;
}
export interface Schritt { art: string; inhalt: string; ansicht?: string; vertiefung?: boolean }
export interface Inhalt { ablauf: Schritt[][]; verwandeln: Zeile[]; nachher: Zeile[]; seite: { titel: string; merkregel: string[] }; zusatz?: any; [block: string]: any }
export interface Station {
  id: string; inhalt: Inhalt;
  /** Wo die Station liegt und wo man beim Reisen ankommt. */
  gegend: string; ankunft: { x: number; z: number; blick: number };
  /** Platz auf der gemalten 2D-Karte (0 bis 1). */
  karte: { x: number; y: number; text: string };
  buehne(w: Welt, g: Gegend): Buehne;
}
