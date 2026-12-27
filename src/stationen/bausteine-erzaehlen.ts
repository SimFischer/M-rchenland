// Bausteine zum Erzählen: Satzanfänge legen, Sätze umstellen, einen spannenden Absatz bauen. Oft sind mehrere Lösungen richtig.
import { merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, fuellen, knopf, mischen, mitWoerter, offen, sprich } from '../ui/ui';
import type { Kontext } from './bausteine';

/** Hebt die Lösung hervor, die auch im Hilfetext steht. */
const markiere = (wo: HTMLElement) => () => { const r = wo.querySelector('[data-beispiel]') ?? wo.querySelector('[data-antwort=richtig]:not(:disabled)'); r?.classList.add('tippHier'); r?.scrollIntoView({ block: 'nearest' }); };
const merksatz = (a: Aufgabe, regel?: string) => { if (regel) el('div', 'meldung hilfe', `<b>Merke dir:</b> ${mitWoerter(regel)}`, a.inhalt); };
const neu = (t: string) => `<span class="eingesetzt">${t}</span>`;
const sperren = (o: HTMLElement) => o.querySelectorAll('button').forEach(x => { x.disabled = true; x.classList.remove('tippHier'); });
const ohneHilfe = (a: Aufgabe) => a.fuss.querySelector('[data-hilfe]')?.remove();

/** Satzanfänge als Kieselsteine. Mehrere dürfen passen, aber keiner zweimal hintereinander. Falsche werden zu Brotkrumen. */
export async function steine(d: any, { id, b, schritt }: Kontext) {
  const A: Record<string, { text: string; sagt: string }> = d.anfaenge, S: any[] = d.saetze, marke = (i: number) => `${id}:stein${i}:`, gelegt = (i: number) => spiel.stand.gesehen.find(x => x.startsWith(marke(i)))?.slice(marke(i).length), anzahl = () => { let n = 0; while (n < S.length && gelegt(n)) n++; return n; };
  await b.ansicht(schritt.ansicht ?? 'steine', true); b.steineBisher?.(anzahl()); const a = new Aufgabe(d.auftrag), stand = el('p', 'stand', '', a.inhalt), text = el('div', 'geschichte', '', a.inhalt), platz = el('div', '', '', a.inhalt), rueck = el('div', 'geschichte', '', a.inhalt), ueben = [...d.ueben]; let schwer = 0;
  const satz = (s: any, k: string) => s.satz.replace('___', neu(A[k].text)), absatz = (n: number) => S.slice(0, n).map((s, i) => `<p class="alt">${mitWoerter(s.davor)} ${satz(s, gelegt(i)!)}</p>`).join('');
  const runde = async (s: any, titel: string, vorher: string | undefined, nr: number | null) => {
    let fehler = 0; platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(d.auftrag); stand.innerHTML = `<b>${titel}</b>`; text.innerHTML = `<p>${mitWoerter(s.davor)}</p><p class="jetzt">${mitWoerter(s.satz).replace('___', '<s>Und dann</s>')}</p>`; a.inhalt.scrollTop = 0;
    const o = el('div', 'optionen anfaenge', '', platz), beispiel = s.passt.find((k: string) => k !== vorher); a.hilfe(d.hilfe.map((h: string) => fuellen(h, { braucht: s.braucht, richtig: s.satz.replace('___', A[beispiel].text) })), markiere(platz));
    const wahl = await offen<string>(ok => { /* Sechs Steine zur Wahl: alle passenden, dazu unpassende */ const falsche = mischen(Object.keys(A).filter(k => !s.passt.includes(k))); for (const k of mischen([...s.passt, ...falsche.slice(0, Math.max(2, 6 - s.passt.length))])) { const gut = s.passt.includes(k) && k !== vorher, t = knopf(A[k].text, 'zeichen', () => { if (gut) { sperren(o); t.classList.add('richtig'); return ok(k); } fehler++; t.classList.add('falsch'); t.disabled = true; a.melden(k === vorher && s.passt.includes(k) ? fuellen(d.doppelt, { anfang: A[k].text }) : `${A[k].sagt} ${s.braucht}`, 'hm'); void b.stein?.(nr ?? -1, false); }, o); t.dataset.antwort = gut ? 'richtig' : 'falsch'; if (k === beispiel) t.dataset.beispiel = ''; } });
    text.querySelector('.jetzt')!.innerHTML = satz(s, wahl); const andere = s.passt.filter((k: string) => k !== wahl && k !== vorher).map((k: string) => `„${A[k].text}“`); a.melden(fuellen(d.lob, { sagt: A[wahl].sagt }) + (andere.length ? ' ' + fuellen(d.mehrere, { andere: andere.join(', ') }) : ''), 'gut'); if (nr !== null) { merken.gesehen(marke(nr) + wahl); await a.szene(() => b.stein?.(nr, true), satz(s, wahl)); } return fehler + (a.hilfeBenutzt === 3 ? 1 : 0);
  };
  for (let i = anzahl(); i < S.length; i++) { rueck.innerHTML = i ? absatz(i) : ''; if (await runde(S[i], fuellen(d.stand, { n: String(i + 1), alle: String(S.length) }), i ? gelegt(i - 1) : undefined, i)) schwer++; await a.weiter(); }
  rueck.innerHTML = ''; for (const s of ueben.slice(0, schwer)) { await runde(s, d.standNochmal, undefined, null); await a.weiter(); }
  a.seite(); stand.innerHTML = platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(d.fertig); ohneHilfe(a); text.innerHTML = absatz(S.length).replaceAll(' class="alt"', ''); a.inhalt.scrollTop = 0; merksatz(a, d.regel); await a.weiter(); a.schliessen();
}

/** Ein Satzglied nach vorn stellen. Das Verb bleibt an der zweiten Stelle. */
export async function umstellen(d: any, { b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'erzaehlen', true); const a = new Aufgabe(d.auftrag), stand = el('p', 'stand', '', a.inhalt), platz = el('div', '', '', a.inhalt), rueck = el('div', 'geschichte', '', a.inhalt), fertig: string[] = [];
  for (const [n, s] of d.saetze.entries()) {
    rueck.innerHTML = fertig.map(t => `<p class="alt">${t}</p>`).join(''); platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(d.auftrag); stand.innerHTML = `<b>${fuellen(d.stand, { n: String(n + 1), alle: String(d.saetze.length) })}</b>`; a.inhalt.scrollTop = 0;
    const p = el('div', 'tippsatz stellen', '', platz), erster = Number(Object.keys(s.neu)[0]); a.hilfe(d.hilfe.map((h: string) => fuellen(h, { teil: s.teile[erster - 1], richtig: s.neu[erster] })), markiere(p));
    const wahl = await offen<number>(ok => (s.teile as string[]).forEach((t, i) => { const gut = !!s.neu[i + 1], k = knopf(t + (i === s.teile.length - 1 ? '.' : ''), '', () => { if (gut) { sperren(p); k.classList.add('richtig'); return ok(i + 1); } k.disabled = true; k.classList.add('falsch'); a.melden(s.gruende[i + 1], 'hm'); }, p); k.dataset.antwort = gut ? 'richtig' : 'falsch'; }));
    const vorn = s.teile[wahl - 1].length, t: string = s.neu[wahl], fett = neu(t.slice(0, vorn)) + t.slice(vorn).replace(s.teile[1], `<b>${s.teile[1]}</b>`); el('div', 'geschichte', `<p class="jetzt">${fett}</p>`, platz); fertig.push(t); a.melden(s.lob, 'gut'); await a.szene(() => b.szene?.(n), fett); await a.weiter();
  }
  a.seite(); stand.innerHTML = platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(d.fertig); ohneHilfe(a); rueck.innerHTML = fertig.map(t => `<p>${t}</p>`).join(''); merksatz(a, d.regel); await a.weiter(); a.schliessen();
}

/** Einen Absatz aus Bausteinen bauen. Danach spielt die Bühne ihn Satz für Satz vor. */
export async function absatz(d: any, { b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'erzaehlen', true); const a = new Aufgabe(d.auftrag), stand = el('p', 'stand', '', a.inhalt), platz = el('div', '', '', a.inhalt), blatt = el('div', 'geschichte', '', a.inhalt), text: string[] = [];
  for (const [n, t] of d.teile.entries()) {
    stand.innerHTML = `<b>${fuellen(d.stand, { n: String(n + 1), alle: String(d.teile.length), name: t.name })}</b>`; blatt.innerHTML = text.length ? `<p class="jetzt">${text.join(' ')}</p>` : ''; platz.innerHTML = ''; a.melden('', 'gut'); a.inhalt.scrollTop = 0;
    const o = el('div', 'optionen saetze', '', platz); a.hilfe(d.hilfe.map((h: string) => fuellen(h, { tipp: t.tipp, regel: t.regel, richtig: t.wahl.find((x: any) => x.lob).text })), markiere(platz));
    const w = await offen<any>(ok => { for (const x of mischen<any>(t.wahl)) { const k = knopf(x.text, 'zeichen', () => { if (x.lob) { sperren(o); k.classList.add('richtig'); return ok(x); } k.classList.add('falsch'); k.disabled = true; a.melden(x.grund, 'hm'); }, o); k.dataset.antwort = x.lob ? 'richtig' : 'falsch'; if (x === t.wahl.find((y: any) => y.lob)) k.dataset.beispiel = ''; } });
    text.push(w.text); a.melden(w.lob, 'gut'); blatt.innerHTML = `<p class="jetzt">${text.join(' ')}</p>`; await a.weiter();
  }
  stand.innerHTML = platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(d.fertig); ohneHilfe(a); blatt.innerHTML = `<p class="jetzt">${text.join(' ')}</p>`; await a.weiter(d.zusehen); a.schliessen();
  await b.ansicht('vorstellung', false); for (const [i, t] of text.entries()) { void b.szene?.(i); await sprich({ wer: 'Dein Absatz', text: t }); }
}
