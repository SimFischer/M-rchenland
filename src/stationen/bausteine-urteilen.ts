// Bausteine zum Urteilen und Begründen: Behauptungen prüfen, Textstellen finden, Sätze ins Märchenhafte umschreiben.
import { merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, fuellen, knopf, mitWoerter, offen } from '../ui/ui';
import type { Kontext } from './bausteine';

const markiere = (wo: HTMLElement) => () => { const r = wo.querySelector('[data-antwort=richtig]:not(:disabled)'); r?.classList.add('tippHier'); r?.scrollIntoView({ block: 'nearest' }); };
const merksatz = (a: Aufgabe, regel?: string) => { if (regel) el('div', 'meldung hilfe', `<b>Merke dir:</b> ${mitWoerter(regel)}`, a.inhalt); };

/** Erst entscheiden: stimmt oder gelogen? Dann begründen. Nach einem Fehler kommt am Ende eine ähnliche Behauptung. */
export async function behauptungen(d: any, { id, b, schritt }: Kontext) {
  const B: any[] = d.behauptungen, merk = (i: number) => `${id}:${schritt.inhalt}${i}`, war = (i: number) => spiel.stand.gesehen.includes(merk(i)), luegen = () => B.filter((x, i) => !x.stimmt && war(i)).length;
  await b.ansicht(schritt.ansicht ?? 'erzaehlen', true); b.verkleidung?.(luegen()); const a = new Aufgabe(d.auftrag), stand = el('p', 'stand', '', a.inhalt), rede = el('div', 'geschichte', '', a.inhalt), platz = el('div', '', '', a.inhalt), nochmal: any[] = [];
  const runde = async (q: any, titel: string) => {
    const urteil = q.stimmt ? d.stimmt : d.gelogen; let fehler = 0; platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(d.auftrag); a.inhalt.scrollTop = 0; stand.innerHTML = `<b>${titel}</b>`; rede.innerHTML = `<p class="jetzt"><b>${d.sprecher}:</b><br>„${mitWoerter(q.text)}“</p>`; b.redet(d.sprecher);
    const o = el('div', 'optionen', '', platz); a.hilfe(d.hilfe.map((h: string) => fuellen(h, { tipp: q.tipp, regel: q.regel, urteil, grund: q.urteil })), markiere(platz));
    await offen<void>(ok => { for (const wahr of [true, false]) { const gut = wahr === q.stimmt, k = knopf(`${wahr ? '✓' : '✗'} ${wahr ? d.stimmt : d.gelogen}`, 'zeichen', () => { if (gut) return ok(); fehler++; k.classList.add('falsch'); k.disabled = true; a.melden(q.urteil, 'hm'); }, o); k.dataset.antwort = gut ? 'richtig' : 'falsch'; } }); if (a.hilfeBenutzt === 3) fehler++;
    o.querySelectorAll('button').forEach(x => { x.disabled = true; x.classList.remove('tippHier'); }); o.querySelector('[data-antwort=richtig]')!.classList.add('richtig'); await offen<void>(ok => { setTimeout(ok, 350); });
    platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(q.stimmt ? d.auftragGrund.ja : d.auftragGrund.nein); a.hilfe(d.hilfeGrund.map((h: string) => fuellen(h, { richtig: q.richtig })), markiere(platz)); const w = a.auswahl(q.richtig, q.falsch, q.lob, platz); platz.querySelector('.optionen')?.classList.add('saetze'); return fehler + (await w).fehler;
  };
  for (let i = 0; i < B.length; i++) {
    if (war(i)) continue; const fehler = await runde(B[i], fuellen(d.stand, { n: String(i + 1), alle: String(B.length) })); if (fehler && B[i].nochmal) nochmal.push(B[i].nochmal); merken.gesehen(merk(i)); await a.szene(() => B[i].stimmt ? b.wahr?.() : b.entlarvt?.(luegen() - 1), `„${mitWoerter(B[i].text)}“ <b>${B[i].stimmt ? d.stimmt : d.gelogen}</b>`); await a.weiter();
  }
  for (const q of nochmal) { await runde(q, d.standNochmal); await a.weiter(); }
  stand.innerHTML = rede.innerHTML = platz.innerHTML = ''; a.auftrag(d.fertig); a.fuss.querySelector('[data-hilfe]')?.remove(); merksatz(a, d.regel); await a.weiter(d.knopf ?? 'Weiter'); a.schliessen();
}

/** Ein Text in antippbaren Stücken. Gesucht sind mehrere Stellen, zum Beispiel alle genauen Zeitangaben. */
export async function stellen(d: any, { b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'erzaehlen', true); const a = new Aufgabe(d.auftrag), stand = el('p', 'stand', '', a.inhalt), p = el('div', 'tippsatz stellen', '', a.inhalt), offene = new Set<number>(d.richtig), alle = String(offene.size);
  const zaehlen = () => { stand.innerHTML = `<b>${fuellen(d.stand, { n: String(d.richtig.length - offene.size), alle })}</b>`; }, hilfe = () => a.hilfe(d.hilfe.map((h: string) => fuellen(h, { stelle: d.stuecke[[...offene][0] - 1] })), markiere(p)); zaehlen(); hilfe();
  await offen<void>(ok => (d.stuecke as string[]).forEach((s, i) => { const gut = offene.has(i + 1), k = knopf(s, '', () => { k.disabled = true; k.classList.remove('tippHier'); k.classList.add(gut ? 'richtig' : 'falsch'); a.melden(d.gruende[i], gut ? 'gut' : 'hm'); if (!gut) return; offene.delete(i + 1); zaehlen(); if (offene.size) hilfe(); else { p.querySelectorAll('button').forEach(x => (x.disabled = true)); ok(); } }, p); k.dataset.antwort = gut ? 'richtig' : 'falsch'; }));
  el('p', 'jetzt', `<b>${d.fertig}</b>`, a.inhalt); await a.weiter(); a.schliessen();
}

/** Einen Satz aus einem Bericht in einen Märchensatz verwandeln. */
export async function umschreiben(d: any, { b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'erzaehlen', true); const a = new Aufgabe(d.auftrag), stand = el('p', 'stand', '', a.inhalt), satz = el('div', 'geschichte', '', a.inhalt), platz = el('div', '', '', a.inhalt);
  for (const [i, s] of d.saetze.entries()) { stand.innerHTML = `<b>${fuellen(d.stand, { n: String(i + 1), alle: String(d.saetze.length) })}</b>`; satz.innerHTML = `<p class="jetzt">${s.satz}</p>`; platz.innerHTML = ''; a.melden('', 'gut'); a.hilfe(d.hilfe.map((h: string) => fuellen(h, { richtig: s.richtig, lob: s.lob })), markiere(platz)); const w = a.auswahl(s.richtig, s.falsch, s.lob, platz); platz.querySelector('.optionen')?.classList.add('saetze'); await w; await a.weiter(); }
  stand.innerHTML = platz.innerHTML = ''; satz.innerHTML = d.saetze.map((s: any) => `<p>${s.richtig}</p>`).join(''); a.auftrag(d.fertig); a.fuss.querySelector('[data-hilfe]')?.remove(); await a.weiter(); a.schliessen();
}
