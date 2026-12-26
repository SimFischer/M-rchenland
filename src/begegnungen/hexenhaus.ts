// Vertiefung zum Knusperhaus: Gretel überlistet die Hexe. Texte: inhalte/hexenhaus.yaml
import inhalt from '../inhalte/hexenhaus.yaml';
import { merken, spiel } from '../kern/spielstand';
import { BAUSTEINE } from '../stationen/bausteine';
import type { Buehne } from '../stationen/station';
import { setzeBeimSprechen, sprich, waehlen } from '../ui/ui';
export const HEXENHAUS: any = inhalt;
export interface Hexenort { ansicht(name: string, panel: boolean): Promise<void>; redet(wer: string): void; freut(): void; szene?(i: number): Promise<void> }
/** Liefert true, wenn das Kind die goldene Seite gerade gewonnen hat. */
export async function hexenhausBesuch(o: Hexenort): Promise<boolean> {
  const kennt = spiel.stand.seiten.includes(inhalt.seite); setzeBeimSprechen(w => o.redet(w)); await o.ansicht('erzaehlen', false);
  if (kennt && await waehlen('', inhalt.nochmal, [['ja', 'Ja, gern!'], ['nein', 'Nein, danke']]) !== 'ja') return false;
  for (const s of inhalt.ablauf[0]) if (!(kennt && s.inhalt === 'einleitung')) { await BAUSTEINE[s.art](inhalt[s.inhalt], { id: 'hexenhaus', b: o as unknown as Buehne, schritt: { ...s, ansicht: s.inhalt === 'mittel' ? 'danach' : 'erzaehlen' }, gerettet: kennt }); o.freut(); }
  await o.ansicht('danach', false); if (kennt) return false; merken.seite(inhalt.seite); await sprich(inhalt.dank); await waehlen(`✨ ${inhalt.goldseite.titel}`, inhalt.goldseite.text, [['ok', 'Ins Buch legen']]); return true;
}
