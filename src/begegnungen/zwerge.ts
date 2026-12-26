// Die sieben Zwerge und ihre vier Zahlenrätsel. Texte: inhalte/zwerge.yaml
import d from '../inhalte/zwerge.yaml';
import { merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, mitWoerter, sprich, waehlen } from '../ui/ui';
import type { Erzaehlort } from './tiermaerchen';
export const ZWERGE: any = d;
/** Liefert true beim ersten Mal. */
export async function zwergeBesuch(o: Erzaehlort): Promise<boolean> {
  const schon = spiel.stand.gesehen.includes('zwerge'); await o.sicht(false); if (!schon) await sprich(d.gruss.map((text: string) => ({ wer: d.wer, text })));
  if (await waehlen('', schon ? d.nochmal : d.angebot, [['ja', d.ja], ['nein', d.nein]]) !== 'ja') return false; await o.sicht(true); const a = new Aufgabe(''), offen = [...d.raetsel]; let n = 0;
  while (offen.length) { const r = offen.shift(); a.auftrag('Ein Zahlenrätsel der Zwerge'); a.inhalt.innerHTML = `<div class="geschichte"><p class="jetzt">${mitWoerter(r.frage).replace('___', '<span class="luecke">&nbsp;?&nbsp;</span>')}</p></div>`; a.hilfe(r.hilfe, () => a.inhalt.querySelector('[data-antwort=richtig]')?.classList.add('tippHier')); const w = a.auswahl(r.richtig, r.falsch, r.lob, el('div', '', '', a.inhalt)); a.inhalt.querySelector('.optionen')!.classList.add('saetze'); const { fehler } = await w; if (fehler && n < 4) offen.push(r); n++; o.freut(); await a.weiter(); }
  a.schliessen(); await o.sicht(false); await sprich({ wer: d.wer, text: d.schluss }); merken.gesehen('zwerge'); return !schon;
}
