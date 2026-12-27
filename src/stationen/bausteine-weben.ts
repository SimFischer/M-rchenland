// Die Märchenweberei: Ideen wählen, würfeln oder selbst erfinden, Rückfragen bedenken, ins Heft übertragen, dem Märchen einen Namen geben.
// Nichts davon wird bewertet. Das Spiel zeigt nur, welcher Baustein noch fehlt.
import inhalt from '../inhalte/station8-schloss.yaml';
import { codeZeigen } from '../buch/menue';
import { bausteine, sicher, wert } from '../buch/schreibplan';
import type { Feld } from '../buch/wandteppich';
import { einstellungen, merken, spiel, type Faden } from '../kern/spielstand';
import { Aufgabe, el, fett, fuellen, knopf, mischen, offen, waehlen, warte } from '../ui/ui';
import type { Kontext } from './bausteine';

const faeden = (id: string) => (spiel.stand.plan.faeden[id] ?? []) as readonly Faden[];
const eingabe = (platz: HTMLElement, name: string, text = '', lang = 60) => { const e = el('input', 'ideenfeld', '', platz); e.type = 'text'; e.maxLength = lang; e.value = text; e.placeholder = name; e.setAttribute('aria-label', name); e.autocomplete = 'off'; return e; };

/** Einen Baustein aussuchen. Liefert null, wenn das Kind es noch nicht weiß. */
async function aussuchen(d: any, f: Feld): Promise<Faden[] | null> {
  const n = f.anzahl ?? 1, a = new Aufgabe(f.frage), stand = el('p', 'stand', '', a.inhalt), gitter = el('div', 'ideen', '', a.inhalt), eigen = el('div', 'ideeneigen', '', a.inhalt), art = el('div', 'ideenart', '', a.inhalt);
  const karten: Faden[] = (f.faeden as Faden[]).map(({ z, t }) => ({ z, t })); let wahl: Faden[] = []; for (const x of faeden(f.id)) { let k = karten.find(q => q.t === x.t); if (!k) karten.push(k = { ...x }); wahl.push(k); }
  a.hilfe(f.hilfe, () => {}, 'Beispiel');
  return offen(ok => {
    const nehmen = knopf(d.nehmen, 'haupt', () => ok(wahl), a.fuss); nehmen.style.marginLeft = 'auto'; nehmen.dataset.nehmen = '';
    const malen = () => { stand.innerHTML = n > 1 && wahl.length < n && wahl.length ? `<b>${fuellen(d.nochEiner, { n: String(n - wahl.length) })}</b>` : fett(f.warum); nehmen.disabled = wahl.length < n; gitter.innerHTML = '';
      karten.forEach(k => { const i = wahl.indexOf(k), b = knopf(`<b>${/^\d+$/.test(k.z) ? `<u>${k.z}</u>` : k.z}</b><span>${sicher(k.t)}</span>${i >= 0 ? `<i>${n > 1 ? i + 1 : '✓'}</i>` : ''}`, i >= 0 ? 'an' : '', () => { a.melden('', 'gut'); if (i >= 0) wahl.splice(i, 1); else if (n === 1) wahl = [k]; else if (wahl.length >= n) { a.melden(d.zuViele, 'hilfe', 'Hinweis'); return; } else wahl.push(k); malen(); }, gitter); b.dataset.idee = ''; b.setAttribute('aria-pressed', String(i >= 0)); }); };
    let rollt = false; knopf(d.wuerfeln, 'klein', () => { if (rollt) return; rollt = true; let q = einstellungen.ruhig ? 1 : 9; const wurf = () => { wahl = mischen(karten).slice(0, n); malen(); if (--q > 0) setTimeout(wurf, 70 + (9 - q) * 14); else { rollt = false; a.melden(d.gewuerfelt, 'hilfe', 'Würfel'); } }; wurf(); }, art).dataset.wuerfeln = '';
    knopf(d.eigene, 'klein', () => { if (eigen.firstChild) { eigen.innerHTML = ''; return; } el('p', '', `<b>${d.eigeneFrage}</b><br><small>${d.eigeneHinweis}</small>`, eigen); const z = el('div', 'zeile', '', eigen), e = eingabe(z, f.name); const fertig = () => { const t = e.value.trim(); if (!t) return e.focus(); const k: Faden = karten.find(x => x.t === t) ?? { z: '🌟', t, eigen: true }; if (!karten.includes(k)) karten.push(k); if (!wahl.includes(k)) { if (wahl.length >= n) wahl.pop(); wahl.push(k); } eigen.innerHTML = ''; malen(); gitter.lastElementChild?.scrollIntoView({ block: 'nearest' }); }; e.addEventListener('keydown', x => { if (x.key === 'Enter') fertig(); }); knopf('OK', 'klein', fertig, z).dataset.eigenOk = ''; eigen.scrollIntoView({ block: 'nearest' }); e.focus(); }, art).dataset.eigene = '';
    knopf(d.offen, 'klein', () => ok(null), art).dataset.offen = ''; malen();
  });
}
/** Eine Kammer der Märchenweberei. */
export async function weben(d: any, { b, schritt, gerettet }: Kontext) {
  const felder: Feld[] = d.felder; if (d.nr === 1 && gerettet && Object.keys(spiel.stand.plan.faeden).length) { const q = inhalt.plan.neu; if (await waehlen(q.titel, q.text, [['weiter', q.weiter], ['neu', q.neu]]) === 'neu') merken.planLeeren(); }
  await b.ansicht(schritt.ansicht ?? 'weben', true); b.teppich?.();
  const eins = async (f: Feld) => { const vorher = JSON.stringify(faeden(f.id)), w = await aussuchen(d, f); if (!w || JSON.stringify(w) === vorher) return; merken.faden(f.id, w.map(x => ({ ...x }))); const a = new Aufgabe(`${f.name}: ${wert(f)}`); a.fuss.replaceChildren(); el('p', 'gesponnen', d.gesponnen, a.inhalt); await a.szene(async () => { for (const x of w) await b.faden?.(x.z); }, `<b>${f.name}: ${wert(f)}</b><br>${d.gesponnen}`); b.teppich?.(); await warte(einstellungen.ruhig ? .5 : .9); };
  for (const f of felder) if (!faeden(f.id).length) await eins(f);
  for (;;) { // Übersicht: ändern, ergänzen oder weitergehen
    const a = new Aufgabe(d.uebersicht), l = el('div', 'uebersicht', '', a.inhalt), fehlt = felder.filter(f => !faeden(f.id).length); a.seite(); a.fuss.replaceChildren(); a.melden(fehlt.length ? fuellen(d.fehltNoch, { liste: fehlt.map(f => f.name).join(', ') }) : d.alles, fehlt.length ? 'hilfe' : 'gut', fehlt.length ? 'Übersicht' : '');
    const wahl = await offen<Feld | null>(ok => { for (const f of felder) { const w = wert(f), q = knopf(`<b>${f.name}</b><span>${w || `… ${d.fehlt}`}</span>`, w ? '' : 'leer', () => ok(f), l); q.dataset.feld = f.id; } const v = knopf(d.weiter, 'haupt', () => ok(null), a.fuss); v.style.marginLeft = 'auto'; v.dataset.weiter = ''; });
    if (!wahl) { a.schliessen(); return; } await eins(wahl);
  }
}
/** Rumpelstilzchen fragt nach. Das Kind denkt nach und notiert freiwillig Stichwörter. */
export async function rueckfragen(d: any, { b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'weben', true); b.redet('Rumpelstilzchen');
  for (const [i, q] of d.fragen.entries()) {
    const f = [...inhalt.kammer1.felder, ...inhalt.kammer2.felder, ...inhalt.kammer3.felder].find((x: Feld) => x.id === q.feld), w = wert(f), alt = spiel.stand.plan.antworten[q.id] ?? '', a = new Aufgabe(d.auftrag); a.fuss.replaceChildren(); el('p', 'stand', `<b>Frage ${i + 1} von ${d.fragen.length}</b>`, a.inhalt);
    if (w) el('p', 'deinfaden', `<b>${f.name}:</b> ${w}`, a.inhalt); el('p', 'rueckfrage', `„${w ? q.text : q.ohne}“`, a.inhalt); const e = eingabe(a.inhalt, d.platz, alt.length > 1 ? alt : '', 90); el('p', 'klein', d.hinweis, a.inhalt);
    await offen<void>(ok => { const s = knopf(d.spaeter, '', () => { merken.antwort(q.id, '?'); ok(); }, a.fuss); s.dataset.spaeter = ''; const v = knopf(d.weiss, 'haupt', () => { merken.antwort(q.id, e.value.trim() || '!'); ok(); }, a.fuss); v.style.marginLeft = 'auto'; v.dataset.weiter = ''; }); a.schliessen();
  }
}
/** Eigene Ideen passen nicht in den Zauberspruch. Deshalb kommen sie jetzt ins Heft. */
export async function heft(d: any, { b, schritt, gerettet }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'weben', true); const a = new Aufgabe(fuellen(d.auftrag, { titel: d.titel })); a.fuss.replaceChildren(); el('div', 'planliste gross', `${d.nr === 3 && spiel.stand.plan.titel ? `<p><b>Überschrift:</b> „${sicher(spiel.stand.plan.titel)}“</p>` : ''}${bausteine(d.nr)}`, a.inhalt); el('p', 'klein', d.warum, a.inhalt); await a.weiter(d.knopf); a.schliessen();
  if (d.nr < 3 && !gerettet) { merken.kammern(d.nr); await b.kammerFertig?.(d.nr); await codeZeigen(); }
}
/** Das letzte Rätsel: Wie heißt das neue Märchen? */
export async function ueberschrift(d: any, { b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'weben', true); const a = new Aufgabe(d.auftrag), e = eingabe(a.inhalt, d.platz, spiel.stand.plan.titel, 48); a.hilfe(d.hilfe, () => vor.classList.add('tippHier'), 'Beispiel');
  el('div', 'bauarten', `<p><b>${d.bauarten}</b></p><ul>${d.arten.map((x: any) => `<li>${x.name}: <i>${x.beispiel}</i></li>`).join('')}</ul>`, a.inhalt);
  const karte = (n: number, id: string) => (inhalt['kammer' + n].felder.find((f: Feld) => f.id === id).faeden as any[]).find(x => x.t === faeden(id)[0]?.t), wer = karte(1, 'figur')?.kurz, l = [karte(1, 'problem')?.titel, karte(2, 'gegner')?.kurz].filter(Boolean).map(x => wer ? `${wer} und ${x}` : x[0].toUpperCase() + x.slice(1)), vor = el('div', 'vorschlaege', l.length ? `<p><b>${d.vorschlag}</b></p>` : '', a.inhalt); for (const t of l) knopf(t, 'klein', () => { e.value = t.slice(0, 48); a.melden('', 'gut'); e.focus(); }, vor).dataset.vorschlag = '';
  await offen<void>(ok => { const v = knopf(d.knopf, 'haupt', () => { const t = e.value.trim(); if (t.length < 2) { a.melden(d.leer, 'hilfe', 'Hinweis'); e.focus(); return; } merken.titel(t); ok(); }, a.fuss); v.style.marginLeft = 'auto'; v.dataset.titelOk = ''; });
  e.blur(); a.inhalt.innerHTML = ''; a.fuss.replaceChildren(); el('p', 'rueckfrage', fuellen(d.danach, { titel: sicher(spiel.stand.plan.titel) }), a.inhalt); b.teppich?.(); await b.faden?.('📜'); await a.weiter(); a.schliessen();
}
