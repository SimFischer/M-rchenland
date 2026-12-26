// Vertiefung zur Dornenhecke: Satz für Satz wecken die Kinder den Schlosshof auf. Texte: inhalte/schlosshof.yaml
import inhalt from '../inhalte/schlosshof.yaml';
import { merken, spiel } from '../kern/spielstand';
import { BAUSTEINE } from '../stationen/bausteine';
import type { Buehne } from '../stationen/station';
import { setzeBeimSprechen, sprich, waehlen } from '../ui/ui';
export const SCHLOSSHOF: any = inhalt;
export const hofWach = () => spiel.stand.gesehen.includes('schlosshof');
export interface Hofort { ansicht(name: string, panel: boolean): Promise<void>; redet(wer: string): void; /** n Sätze sind verwandelt, so viele Gruppen sind wach. */ stufe(n: number, sofort: boolean): Promise<void> | void }
/** Liefert true, wenn das Kind den Hof zum ersten Mal geweckt hat. */
export async function schlosshofBesuch(o: Hofort): Promise<boolean> {
  const kennt = hofWach(), N = inhalt.nochmal; setzeBeimSprechen(w => o.redet(w)); await o.ansicht('erzaehlen', false); if (kennt && await waehlen('', N.text, [['ja', N.ja], ['nein', N.nein]]) !== 'ja') return false;
  if (!kennt) await sprich(inhalt.einleitung); await BAUSTEINE.aufwecken(inhalt.aufwecken, { id: 'schlosshof', b: o as unknown as Buehne, schritt: { art: 'aufwecken', inhalt: 'aufwecken', ansicht: 'hof' }, gerettet: kennt });
  await o.ansicht('schluss', false); await sprich(inhalt.dank); merken.gesehen('schlosshof'); return !kennt;
}
