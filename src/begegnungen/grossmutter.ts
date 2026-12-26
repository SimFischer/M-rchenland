// Vertiefung zum Waldweg: Bericht oder Märchen? Texte: inhalte/grossmutter.yaml
import inhalt from '../inhalte/grossmutter.yaml';
import { merken, spiel } from '../kern/spielstand';
import { BAUSTEINE } from '../stationen/bausteine';
import type { Buehne } from '../stationen/station';
import { setzeBeimSprechen, sprich, waehlen } from '../ui/ui';
inhalt.welcher.nachlesen = inhalt.blaetter.text;
export const GROSSMUTTER: any = inhalt;
export interface Grossmutterort { ansicht(name: string, panel: boolean): Promise<void>; redet(wer: string): void; freut(): void }
/** Liefert true, wenn das Kind die goldene Seite gerade gewonnen hat. */
export async function grossmutterBesuch(o: Grossmutterort): Promise<boolean> {
  const kennt = spiel.stand.seiten.includes(inhalt.seite); setzeBeimSprechen(w => o.redet(w)); await o.ansicht('erzaehlen', false);
  if (kennt && await waehlen('', inhalt.nochmal, [['ja', 'Ja, gern!'], ['nein', 'Nein, danke']]) !== 'ja') return false;
  for (const s of inhalt.ablauf[0]) if (!(kennt && s.inhalt === 'einleitung')) { await BAUSTEINE[s.art](inhalt[s.inhalt], { id: 'grossmutter', b: o as unknown as Buehne, schritt: s, gerettet: kennt }); o.freut(); }
  await o.ansicht('erzaehlen', false); if (kennt) return false; merken.seite(inhalt.seite); await sprich({ wer: 'Großmutter', text: inhalt.dank }); await waehlen(`✨ ${inhalt.goldseite.titel}`, inhalt.goldseite.text, [['ok', 'Ins Buch legen']]); return true;
}
