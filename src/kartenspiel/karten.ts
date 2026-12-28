// Karten und Texte aus der Inhaltsdatei, mit festen Typen.
import d from '../inhalte/kartenspiel.yaml';
export type Merkmal = 'tier' | 'zauber' | 'zahl' | 'gut' | 'boese';
export type Stufe = 'gewoehnlich' | 'selten' | 'episch' | 'legendaer';
export interface Karte { id: string; name: string; maerchen: string; kraft: number; stufe: Stufe; start?: boolean; merkmale: Merkmal[]; regel: string; spruch: string }
export interface Gegner { id: string; figur: string; name: string; kurz: string; hilfe: { id: string; text: string }[]; sagt: string; tipp: string; deck: string[]; meister: string[] }
export interface Frage { thema?: string; frage: string; richtig: string; lob: string; falsch: { form: string; grund: string }[] }
export const KARTEN: Karte[] = d.blaetter, K: Record<string, Karte> = Object.fromEntries(KARTEN.map(k => [k.id, k]));
export const MERKMALE: Record<Merkmal, { name: string }> = d.merkmale, SELTEN: Record<Stufe, { name: string }> = d.seltenheiten;
export const GEGNER: Gegner[] = d.gegner, FRAGEN: Frage[] = d.fragen, SEITEN: string[] = d.seiten, GRADE: { name: string; text: string }[] = d.schwierigkeit, TEXTE = d.texte, ZAUBERWORT: string = d.zauberwort;
export const DECK = 10, STARTDECK = KARTEN.filter(k => k.start).map(k => k.id), ZIEHBAR = KARTEN.filter(k => !k.start);
/** Fragen zu einem Märchen: leicht bei zwei Karten daraus, schwer bei drei. */
export const MAERCHENFRAGEN: Record<string, { leicht: Frage[]; schwer: Frage[] }> = d.maerchenfragen;
/** Was in den Wunderbüchern steckt, je Stufe (Gegner × 3 + Schwierigkeit). */
export type Buch = Partial<Record<Stufe, number>> & { sicher?: Stufe }; export const BUECHER: Buch[] = d.wunderbuecher;
/** Diese Karte gibt es nur für den Sieg über den letzten Gegner als Meister. */ export const ENDPREIS = 'du';
/** Alle Märchen mit ihren Karten. Die mit den meisten Figuren stehen vorn. */
export const MAERCHEN: [string, Karte[]][] = [...new Set(KARTEN.map(k => k.maerchen))].map((m): [string, Karte[]] => [m, KARTEN.filter(k => k.maerchen === m)]).sort((a, b) => b[1].length - a[1].length);
/** Nach Seltenheit geordnet, für das Album. */
export const NACH_STUFE = Object.keys(SELTEN).flatMap(s => KARTEN.filter(k => k.stufe === s));
