// Vertiefung zum Turm: Im Turmzimmer untersuchen die Kinder ein unbekanntes Märchen. Texte: inhalte/turmzimmer.yaml
import inhalt from '../inhalte/turmzimmer.yaml';
import { merken, spiel } from '../kern/spielstand';
import { BAUSTEINE } from '../stationen/bausteine';
import type { Buehne } from '../stationen/station';
import { setzeBeimSprechen, sprich, waehlen } from '../ui/ui';
export const TURMZIMMER: any = inhalt;
export const fallGeloest = () => spiel.stand.gesehen.includes('detektiv');
export interface Detektivort { ansicht(name: string, panel: boolean): Promise<void>; redet(wer: string): void; /** n Beweise sind gefunden. */ stufe(n: number): Promise<void> | void }
/** Liefert true, wenn das Kind den Fall zum ersten Mal gelöst hat. */
export async function turmzimmerBesuch(o: Detektivort): Promise<boolean> {
  const kennt = fallGeloest(); setzeBeimSprechen(w => o.redet(w)); await o.ansicht('erzaehlen', false); if (kennt && await waehlen('', inhalt.nochmal, [['ja', 'Ja, gern!'], ['nein', 'Nein, danke']]) !== 'ja') return false;
  await sprich(inhalt.einleitung); for (const art of ['lesen', 'detektiv']) await BAUSTEINE[art](inhalt[art], { id: 'turmzimmer', b: o as unknown as Buehne, schritt: { art, inhalt: art, ansicht: 'blatt' }, gerettet: kennt });
  await o.ansicht('erzaehlen', false); await sprich(inhalt.dank); merken.gesehen('detektiv'); return !kennt;
}
