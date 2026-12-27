// Märchenmerkmale mit Textstellen belegen: Stufe für Stufe am Zopf hinauf (belege) und frei im ganzen Text (detektiv).
import { merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, fuellen, knopf, mitWoerter, offen } from '../ui/ui';
import type { Kontext } from './bausteine';

const zeig = (wo: HTMLElement) => () => { const r = wo.querySelector('[data-antwort=richtig]:not(:disabled)'); r?.classList.add('tippHier'); r?.scrollIntoView({ block: 'nearest' }); };
const merkmalHtml = (m: any) => `<span class="merkmal"><i>${m.zeichen}</i><b>${m.merkmal ?? m.name}</b></span>`;

/** Zeigt unten einen Pfeil, solange der Text noch weitergeht. */
function mehrText(i: HTMLElement) { const p = el('div', 'mehrtext', '<span>▼</span>', i), f = () => { p.style.display = i.scrollHeight - i.clientHeight - i.scrollTop > 12 ? '' : 'none'; }; i.addEventListener('scroll', f, { passive: true }); new ResizeObserver(f).observe(i); return () => { i.append(p); p.style.display = 'none'; f(); }; }

/** Jede Stufe steht für ein Merkmal. Erst wählt das Kind eine Textstelle aus, weiter oben tippt es sie selbst im Text an. */
export async function belege(d: any, { id, b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'zopf', true); const T: any[] = d.stufen, marke = (i: number) => `${id}:stufe${i}`; let start = 0; while (start < T.length && spiel.stand.gesehen.includes(marke(start))) start++; if (start >= T.length) start = 0; void b.stufe?.(start, true);
  const a = new Aufgabe(d.auftrag), leiste = el('div', 'zopfleiste', '', a.inhalt), stand = el('p', 'stand', '', a.inhalt), kopf = el('div', 'merkmalkopf', '', a.inhalt), platz = el('div', '', '', a.inhalt), nochmal: any[] = [], mehr = mehrText(a.inhalt), satz = (t: any) => t.text ? `„${t.text[t.richtig - 1]}“` : t.richtig as string;
  const leisten = (n: number) => { leiste.innerHTML = T.map((t, i) => `<span class="${i < n ? 'da' : i === n ? 'dran' : ''}" title="${t.merkmal}">${i < n ? '✓' : t.zeichen}</span>`).join(''); };
  const runde = async (t: any, q: any, titel: string, rutscht: boolean) => {
    let fehler = 0; a.inhalt.scrollTop = 0; a.melden('', 'gut'); a.auftrag(q.frage ?? q.auftrag ?? (q.text ? d.auftragText : d.auftrag)); stand.innerHTML = `<b>${titel}</b>`; kopf.innerHTML = `${merkmalHtml(t)}<p class="erklaert">${mitWoerter(q.frage ? '' : t.erklaert)}</p>`; platz.innerHTML = '';
    a.hilfe([q.tipp, t.regel, fuellen(d.hilfe[2], { richtig: satz(q) })], zeig(platz)); const daneben = () => { fehler++; if (rutscht) void b.rutscht?.(); };
    if (q.text) await offen<void>(ok => { el('p', 'aus', `Aus: ${q.aus}`, platz); const p = el('div', 'tippsatz stellen belegtext', '', platz); (q.text as string[]).forEach((s, i) => { const gut = i === q.richtig - 1, k = knopf(s, '', () => { k.classList.remove('tippHier'); k.classList.add(gut ? 'richtig' : 'falsch'); if (!gut) { k.disabled = true; daneben(); a.melden(q.gruende[i], 'hm'); k.scrollIntoView({ block: 'nearest' }); return; } p.querySelectorAll('button').forEach(x => (x.disabled = true)); a.melden(q.lob, 'gut'); k.scrollIntoView({ block: 'nearest' }); ok(); }, p); k.dataset.antwort = gut ? 'richtig' : 'falsch'; }); mehr(); });
    else { const w = a.auswahl(q.richtig, q.falsch, q.lob, platz); mehr(); const o = platz.querySelector('.optionen')!; o.classList.add('saetze'); o.querySelectorAll('[data-antwort=falsch]').forEach(k => k.addEventListener('click', daneben)); await w; }
    return fehler + (a.hilfeBenutzt === 3 ? 1 : 0);
  };
  for (let i = start; i < T.length; i++) { leisten(i); if (await runde(T[i], T[i], fuellen(d.stand, { n: String(i + 1), alle: String(T.length) }), true)) nochmal.push(T[i]); merken.gesehen(marke(i)); leisten(i + 1); await a.szene(() => b.stufe?.(i + 1, false), `${merkmalHtml(T[i])} ${satz(T[i])}`); await a.weiter(); }
  for (const t of nochmal.slice(0, 3)) { await runde(t, t.nochmal, d.standNochmal, false); await a.weiter(); }
  a.seite(); stand.innerHTML = kopf.innerHTML = ''; a.melden('', 'gut'); a.auftrag(d.fertig); a.fuss.querySelector('[data-hilfe]')?.remove(); leiste.remove(); platz.innerHTML = `<div class="beweise">${T.map(t => `<p>${merkmalHtml(t)}<br>${satz(t)}</p>`).join('')}</div>`; el('div', 'meldung hilfe', `<b>Merke dir:</b> ${mitWoerter(d.regel)}`, a.inhalt); a.inhalt.scrollTop = 0; await a.weiter(); a.schliessen();
}

/** Ein ganzes Märchen untersuchen: Satz antippen, Merkmal dazu wählen. Viele Wege führen zum Ziel. */
export async function detektiv(d: any, { b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'erzaehlen', true); const a = new Aufgabe(d.auftragSatz), stand = el('p', 'stand', '', a.inhalt), platz = el('div', '', '', a.inhalt), M: Record<string, any> = d.merkmale, S: any[] = d.saetze, da = new Map<string, number>(), mehr = mehrText(a.inhalt), alle = Object.keys(M), offeneVon = (i: number) => alle.filter(m => m in S[i].beweist && !da.has(m));
  const zaehlen = () => { stand.innerHTML = `<b>${fuellen(da.size >= d.ziel ? d.standMehr : d.stand, { n: String(da.size), ziel: String(d.ziel) })}</b> ${[...da.keys()].map(m => `<span title="${M[m].name}">${M[m].zeichen}</span>`).join(' ')}`; };
  const hilfe = (i = -1) => { const satz = i >= 0 ? i : S.findIndex((_, k) => offeneVon(k).length), m = offeneVon(satz)[0]; a.hilfe(d.hilfe.map((h: string) => fuellen(h, { tipp: M[m].tipp, satz: S[satz].text, merkmal: M[m].name, grund: S[satz].beweist[m] })), zeig(platz)); };
  let genug = false;
  while (!genug && da.size < alle.length) {
    zaehlen(); a.auftrag(da.size === d.ziel ? d.genugFrage : d.auftragSatz); platz.innerHTML = ''; a.inhalt.scrollTop = 0; hilfe(); let fertigKnopf: HTMLButtonElement | null = null;
    const i = await offen<number>(ok => { const p = el('div', 'tippsatz stellen belegtext', '', platz); S.forEach((s, k) => { const gut = offeneVon(k).length > 0, x = knopf(s.text, '', () => { if (gut) return ok(k); x.classList.add('falsch'); a.melden(d.allesDa, 'hm'); }, p); x.dataset.antwort = gut ? 'richtig' : 'falsch'; }); mehr(); if (da.size >= d.ziel) { fertigKnopf = knopf(d.genug, 'haupt', () => ok(-1), a.fuss); fertigKnopf.style.marginLeft = 'auto'; fertigKnopf.dataset.weiter = ''; } }).finally(() => fertigKnopf?.remove());
    if (i < 0) { genug = true; break; }
    a.melden('', 'gut'); a.auftrag(d.auftragMerkmal); platz.innerHTML = `<div class="geschichte"><p class="jetzt">${mitWoerter(S[i].text)}</p></div>`; hilfe(i); a.inhalt.scrollTop = 0;
    const m = await offen<string>(ok => { const g = el('div', 'merkmale', '', platz); for (const k of alle) { const gut = k in S[i].beweist, x = knopf(`<i>${da.has(k) ? '✓' : M[k].zeichen}</i>${M[k].name}`, da.has(k) ? 'da' : '', () => { if (da.has(k)) return a.melden(d.schon, 'hilfe', 'Hinweis'); if (!gut) { x.classList.add('falsch'); x.disabled = true; a.melden(M[k].nicht, 'hm'); return; } g.querySelectorAll('button').forEach(y => (y.disabled = true)); x.classList.remove('tippHier'); x.classList.add('richtig'); ok(k); }, g); if (!da.has(k)) x.dataset.antwort = gut ? 'richtig' : 'falsch'; } const z = knopf(`↩ ${d.zurueck}`, 'andererSatz', () => ok(''), platz); z.dataset.zurueck = ''; mehr(); });
    platz.querySelector('.andererSatz')?.remove(); if (!m) continue; da.set(m, i); zaehlen(); a.melden(S[i].beweist[m], 'gut'); void b.stufe?.(da.size, false); await a.weiter();
  }
  a.fuss.querySelector('[data-hilfe]')?.remove(); a.auftrag(d.fertig); zaehlen(); platz.innerHTML = `<div class="beweise">${[...da].map(([m, i]) => `<p>${merkmalHtml(M[m])}<br>${S[i].text}</p>`).join('')}</div>`; a.inhalt.scrollTop = 0; a.melden('', 'gut'); await a.weiter(); a.schliessen();
}
