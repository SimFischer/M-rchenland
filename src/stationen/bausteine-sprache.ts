// Märchensprache: falsche Wörter mit einem Wisch aus der Hecke schneiden und ersetzen (hecke), ganze Sätze überarbeiten (aufwecken).
import { merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, fuellen, knopf, mischen, mitWoerter, offen, schild, weg, wurzel } from '../ui/ui';
import type { Kontext } from './bausteine';

const zeig = (wo: HTMLElement) => () => { const r = wo.querySelector('[data-antwort=richtig]:not(:disabled)'); r?.classList.add('tippHier'); r?.scrollIntoView({ block: 'nearest' }); };
const luecke = (satz: string) => mitWoerter(satz).replace('___', '<span class="luecke">&nbsp;?&nbsp;</span>'), voll = (satz: string, w: string) => mitWoerter(satz).replace('___', `<span class="eingesetzt">${w}</span>`);
const ab = <T>(l: T[], id: string, n: string) => { let i = 0; while (i < l.length && spiel.stand.gesehen.includes(`${id}:${n}${i}`)) i++; return i >= l.length ? 0 : i; };

/** Ein Fingerstrich quer über ein Schild schneidet es ab. Antippen geht genauso. Liefert eine Funktion zum Aufräumen. */
function wischen(schilder: HTMLButtonElement[], treffer: (i: number) => void) {
  const spur = el('div', 'wischspur', '<svg><polyline/></svg>', wurzel), linie = spur.querySelector('polyline')!; let p: [number, number][] = [], id = -1, weit = 0, schon = new Set<number>(); document.body.classList.add('wischt');
  const malen = () => linie.setAttribute('points', p.slice(-14).map(q => q.join(',')).join(' '));
  const start = (e: PointerEvent) => { if (id !== -1 || (e.target as HTMLElement).closest?.('.aufgabe,.leiste')) return; id = e.pointerId; p = [[e.clientX, e.clientY]]; weit = 0; schon = new Set(); };
  const zug = (e: PointerEvent) => {
    if (e.pointerId !== id) return; const [x0, y0] = p[p.length - 1], x1 = e.clientX, y1 = e.clientY, l = Math.hypot(x1 - x0, y1 - y0); if (l < 3) return; weit += l; p.push([x1, y1]); malen(); if (weit < 30) return;
    const teile = Math.ceil(l / 6); schilder.forEach((s, i) => { if (s.disabled || schon.has(i)) return; const r = s.getBoundingClientRect(); for (let k = 0; k <= teile; k++) { const x = x0 + (x1 - x0) * k / teile, y = y0 + (y1 - y0) * k / teile; if (x > r.left + 4 && x < r.right - 4 && y > r.top + 4 && y < r.bottom - 4) { schon.add(i); treffer(i); break; } } });
  };
  const ende = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; p = []; malen(); };
  const tipp = schilder.map((s, i) => { const f = () => { if (weit < 30 && !s.disabled) treffer(i); weit = 0; }; s.addEventListener('click', f); return f; });
  document.addEventListener('pointerdown', start); document.addEventListener('pointermove', zug); document.addEventListener('pointerup', ende); document.addEventListener('pointercancel', ende);
  return () => { spur.remove(); document.body.classList.remove('wischt'); schilder.forEach((s, i) => s.removeEventListener('click', tipp[i])); document.removeEventListener('pointerdown', start); document.removeEventListener('pointermove', zug); document.removeEventListener('pointerup', ende); document.removeEventListener('pointercancel', ende); };
}

/** In jeder Ranke hängen vier Wörter. Was nicht ins Märchen passt, wird abgeschnitten und ersetzt. */
export async function hecke(d: any, { id, b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'hecke', true); const R: any[] = d.runden, start = ab(R, id, 'ranke'), a = new Aufgabe(d.auftrag), stand = el('p', 'stand', '', a.inhalt), platz = el('div', '', '', a.inhalt), nochmal: any[] = [], schwer = (w: any) => { if (!nochmal.includes(w)) nochmal.push(w); };
  for (let r = start; r < R.length; r++) {
    const W: any[] = R[r].woerter, ort = mischen(W.map((_, i) => i)), offene = new Set(W.map((_, i) => i).filter(i => !W[i].passt)); b.ranke?.(r, r === start);
    const schilder = W.map((w, i) => { const s = schild(w.wort, 'ranke', b.wortWo!(ort[i]), () => {}) as HTMLButtonElement; s.dataset.antwort = w.passt ? 'falsch' : 'richtig'; s.dataset.wortlaut = w.wort; return s; }), fertig = new Set<number>();
    while (offene.size) {
      const erstes = [...offene][0]; a.melden('', 'gut'); a.auftrag(d.auftrag); platz.innerHTML = ''; stand.innerHTML = `<b>${fuellen(d.stand, { n: String(r + 1), alle: String(R.length) })}</b> · ${offene.size === 1 ? d.nochEins : fuellen(d.noch, { zahl: String(offene.size) })}`;
      schilder.forEach((s, i) => { s.disabled = fertig.has(i); }); a.hilfe(d.hilfe.map((h: string) => fuellen(h, { wort: W[erstes].wort, warum: W[erstes].warum })), () => schilder[erstes].classList.add('tippHier'));
      let ab = () => {}; const i = await offen<number>(ok => { ab = wischen(schilder, k => {
        const w = W[k], s = schilder[k]; s.disabled = true; s.classList.remove('tippHier'); if (!w.passt) return ok(k);
        fertig.add(k); s.classList.add('falsch'); schwer(w); b.waechst?.(ort[k]); a.melden(`${d.waechst} ${w.bedeutung}`, 'hm');
      }); }).finally(() => ab());
      const w = W[i], s = schilder[i]; if (a.hilfeBenutzt === 3) schwer(w); offene.delete(i); fertig.add(i); stand.innerHTML = `<b>${fuellen(d.stand, { n: String(r + 1), alle: String(R.length) })}</b> · ${offene.size ? d.nochEins : d.beideAb}`; s.classList.add('richtig', 'ab'); schilder.forEach(x => (x.disabled = true)); b.geschnitten?.(ort[i]);
      a.auftrag(fuellen(d.auftragErsatz, { wort: w.wort })); a.melden(w.warum, 'gut'); platz.innerHTML = `<div class="geschichte"><p class="jetzt">${luecke(w.satz)}</p></div>`; a.hilfe(d.hilfeErsatz.map((h: string) => fuellen(h, { tipp: w.tipp, regel: d.arten[w.art], richtig: w.richtig, lob: w.lob })), zeig(platz));
      const { fehler } = await a.auswahl(w.richtig, w.falsch, w.lob, platz); if (fehler) schwer(w); platz.querySelector('.jetzt')!.innerHTML = voll(w.satz, w.richtig); s.textContent = w.richtig; s.classList.remove('ab', 'richtig'); s.classList.add('neu'); await a.szene(() => b.ersetzt?.(ort[i]), voll(w.satz, w.richtig)); await a.weiter();
    }
    platz.innerHTML = `<p style="margin:0 0 6px"><b>${d.bleibt}</b></p>${W.filter(w => w.passt).map(w => `<div class="geschichte"><p class="bleibt"><b>${w.wort}</b><br>${w.bedeutung}</p></div>`).join('')}`; a.auftrag(''); a.fuss.querySelector<HTMLButtonElement>('[data-hilfe]')!.style.display = 'none'; stand.innerHTML = `<b>${fuellen(d.stand, { n: String(r + 1), alle: String(R.length) })}</b> ✓`; merken.gesehen(`${id}:ranke${r}`); void b.rankeFertig?.(r + 1); await a.weiter(); a.fuss.querySelector<HTMLButtonElement>('[data-hilfe]')!.style.display = ''; weg(...schilder);
  }
  for (const w of nochmal.slice(0, 3)) {
    const q = w.nochmal; stand.innerHTML = `<b>${d.standNochmal}</b>`; a.melden('', 'gut'); a.auftrag(q.frage ?? d.auftragNochmal); platz.innerHTML = q.satz ? `<div class="geschichte"><p class="jetzt">${luecke(q.satz)}</p></div>` : '';
    a.hilfe(d.hilfeErsatz.map((h: string) => fuellen(h, { tipp: q.tipp, regel: w.passt ? d.regelFrage : d.arten[w.art], richtig: q.richtig, lob: q.lob })), zeig(platz)); const f = a.auswahl(q.richtig, q.falsch, q.lob, platz); if (q.frage) platz.querySelector('.optionen')!.classList.add('saetze'); await f; if (q.satz) platz.querySelector('.jetzt')!.innerHTML = voll(q.satz, q.richtig); await a.weiter();
  }
  a.seite(); stand.innerHTML = ''; a.melden('', 'gut'); a.auftrag(d.fertig); a.fuss.querySelector('[data-hilfe]')?.remove(); platz.innerHTML = `<div class="beweise nachlese">${R.flatMap(r => r.woerter).filter(w => !w.passt).map(w => `<p><s>${w.wort}</s> → ${voll(w.satz, w.richtig)}</p>`).join('')}</div>`; el('div', 'meldung hilfe', `<b>Merke dir:</b> ${mitWoerter(d.regel)}`, a.inhalt); a.inhalt.scrollTop = 0; await a.weiter(); a.schliessen();
}

/** Ein Absatz in Alltagssprache: erst die störenden Stellen finden, dann die beste Fassung wählen. Mit jedem Satz erwacht jemand. */
export async function aufwecken(d: any, { id, b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'hof', true); const S: any[] = d.saetze, start = ab(S, id, 'satz'), a = new Aufgabe(''), stand = el('p', 'stand', '', a.inhalt), satz = el('div', '', '', a.inhalt), platz = el('div', '', '', a.inhalt); await b.stufe?.(start, true); let schwer = 0;
  const waehlen = async (q: any) => { platz.innerHTML = ''; a.hilfe(d.hilfeNeu.map((h: string) => fuellen(h, { richtig: q.richtig })), zeig(platz)); const w = a.auswahl(q.richtig, q.falsch, q.lob, platz); platz.querySelector('.optionen')!.classList.add('saetze'); return (await w).fehler; };
  for (let i = start; i < S.length; i++) {
    const s = S[i], offene = new Set<number>(s.stoert), titel = `<b>${fuellen(d.stand, { n: String(i + 1), alle: String(S.length) })}</b>`; let fehler = 0; a.melden('', 'gut'); a.auftrag(d.auftragFinden); stand.innerHTML = titel; satz.innerHTML = platz.innerHTML = ''; a.inhalt.scrollTop = 0; const p = el('div', 'tippsatz stellen', '', satz), hilfe = () => a.hilfe(d.hilfeFinden.map((h: string) => fuellen(h, { stelle: s.stuecke[[...offene][0] - 1] })), zeig(p)); hilfe();
    await offen<void>(ok => (s.stuecke as string[]).forEach((t, k) => { const gut = offene.has(k + 1), x = knopf(t, '', () => { x.disabled = true; x.classList.remove('tippHier'); x.classList.add(gut ? 'richtig' : 'falsch'); a.melden(s.gruende[k] + (gut && offene.size > 1 ? ' ' + d.noch : ''), gut ? 'gut' : 'hm'); if (!gut) { fehler++; return; } offene.delete(k + 1); if (offene.size) hilfe(); else { p.querySelectorAll('button').forEach(q => (q.disabled = true)); ok(); } }, p); x.dataset.antwort = gut ? 'richtig' : 'falsch'; }));
    await a.weiter(); a.auftrag(d.auftragNeu); satz.innerHTML = `<div class="geschichte"><p class="alltag">${(s.stuecke as string[]).map((t, k) => s.stoert.includes(k + 1) ? `<s>${t}</s>` : t).join(' ')}</p></div>`; fehler += await waehlen(s); if (fehler) schwer++;
    merken.gesehen(`${id}:satz${i}`); stand.innerHTML = `${titel} · 🌹 ${s.wer}`; await a.szene(() => b.stufe?.(i + 1, false), mitWoerter(s.richtig)); await a.weiter();
  }
  for (const q of (d.ueben as any[]).slice(0, schwer)) { stand.innerHTML = `<b>${d.standNochmal}</b>`; a.melden('', 'gut'); a.auftrag(d.auftragNeu); satz.innerHTML = `<div class="geschichte"><p class="alltag">${q.alltag}</p></div>`; await waehlen(q); await a.weiter(); }
  a.seite(); stand.innerHTML = satz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(d.fertig); a.fuss.querySelector('[data-hilfe]')?.remove(); platz.innerHTML = `<div class="geschichte">${S.map(s => `<p>${mitWoerter(s.richtig)}</p>`).join('')}</div>`; el('div', 'meldung hilfe', `<b>Merke dir:</b> ${mitWoerter(d.regel)}`, a.inhalt); a.inhalt.scrollTop = 0; await a.weiter(); a.schliessen();
}
