// Das Mahlwerk in Gang setzen: Reihenfolge aus Sätzen mit „bevor“ und „nachdem“ erschließen. Texte: inhalte/mahlwerk.yaml
import d from '../inhalte/mahlwerk.yaml';
import { merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, fuellen, mitWoerter, sprich, waehlen } from '../ui/ui';
export const mahlwerkLaeuft = () => spiel.stand.gesehen.includes('muehlwerk');
export interface Mahlort { sicht(panel: boolean): Promise<void>; /** Zeigt am Mahlwerk, was gerade getan wurde (0 bis 4). */ schritt(i: number): Promise<void>; freut(): void }
/** Liefert true, wenn das Mahlwerk zum ersten Mal läuft. */
export async function mahlwerkBesuch(o: Mahlort): Promise<boolean> {
  const schon = mahlwerkLaeuft(); if (!schon) await sprich(d.gruss.map((text: string) => ({ wer: d.wer, text })));
  if (await waehlen('', schon ? d.nochmal : d.angebot, [['ja', d.ja], ['nein', d.nein]]) !== 'ja') return false; await o.sicht(true); const a = new Aufgabe('');
  const runde = async (r: any, amWerk: boolean) => {
    let fehler = 0; const n = r.schritte.length; for (let i = 0; i < n - 1; i++) {
      const s = r.schritte[i]; a.auftrag(i ? d.auftrag : d.auftragErster); a.inhalt.innerHTML = `<div class="buchzettel"><b>${r.titel}</b> <small>${d.hinweis}</small><ul>${r.saetze.map((t: string) => `<li>${mitWoerter(t)}</li>`).join('')}</ul></div>${i ? `<p class="stand">${d.fertigBisher}: ${r.schritte.slice(0, i).map((x: any, k: number) => `<b>${k + 1}.</b> ${x.text}`).join(' · ')}</p>` : ''}`; const platz = el('div', 'zweispaltig dreispaltig', '', a.inhalt); a.inhalt.scrollTop = 0;
      a.hilfe([s.tipp, d.regel, fuellen(d.loesung, { richtig: s.text, lob: s.lob })], () => platz.querySelector('[data-antwort=richtig]')?.classList.add('tippHier'));
      fehler += (await a.auswahl(s.text, r.schritte.slice(i + 1).map((x: any) => ({ form: x.text, grund: x.zuFrueh })), s.lob, platz)).fehler; if (amWerk) await o.schritt(i); await a.weiter();
    }
    a.auftrag(r.titel); a.inhalt.innerHTML = `<ol class="buchzettel">${r.schritte.map((x: any) => `<li>${x.text}</li>`).join('')}</ol>`; a.hilfe([d.regel, d.regel, d.regel]); a.melden(r.schluss, 'gut'); if (amWerk) await o.schritt(n - 1); else o.freut(); await a.weiter(); return fehler;
  };
  if (await runde(d.runden[0], true)) await runde(d.runden[1], false);
  a.schliessen(); merken.gesehen('muehlwerk'); await o.sicht(false); await waehlen(`📜 ${d.merksatz.titel}`, d.merksatz.text, [['ok', 'Verstanden']]); return !schon;
}
