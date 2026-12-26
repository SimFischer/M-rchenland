// Vertiefung zum Räuberhaus: Die Räuber streiten im Dunkeln, danach erschrecken die Tiere sie. Texte: inhalte/raeuberhaus.yaml
import inhalt from '../inhalte/raeuberhaus.yaml';
import { merken, spiel } from '../kern/spielstand';
import { BAUSTEINE } from '../stationen/bausteine';
import type { Buehne } from '../stationen/station';
import { setzeBeimSprechen, sprich, waehlen } from '../ui/ui';
export const RAEUBERNACHT: any = inhalt;
export const nachtVorbei = () => spiel.stand.gesehen.includes('raeubernacht');
export interface Nachtort { ansicht(name: string, panel: boolean): Promise<void>; redet(wer: string): void; /** 0 Räuber am Herd, 1 großer Schreck, 2 alle sind fort. */ szene(i: number): Promise<void> }
/** Liefert true, wenn das Kind die Aufgabe zum ersten Mal gelöst hat. */
export async function raeubernachtBesuch(o: Nachtort): Promise<boolean> {
  const kennt = nachtVorbei(); setzeBeimSprechen(w => o.redet(w)); await o.ansicht('erzaehlen', false); if (kennt && await waehlen('', inhalt.nochmal, [['ja', 'Ja, gern!'], ['nein', 'Nein, danke']]) !== 'ja') return false;
  for (const s of inhalt.ablauf[0]) await BAUSTEINE[s.art](inhalt[s.inhalt], { id: 'raeubernacht', b: o as unknown as Buehne, schritt: { ...s, ansicht: 'streit' }, gerettet: kennt }); merken.nochmal('raeubernacht', 0);
  await o.ansicht('nacht', false); await o.szene(0); await sprich(inhalt.nacht[0]); await o.szene(1); await sprich(inhalt.nacht[1]); await o.szene(2); merken.gesehen('raeubernacht'); await o.ansicht('danach', false); await sprich(inhalt.dank); return !kennt;
}
