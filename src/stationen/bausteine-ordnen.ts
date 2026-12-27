// Bausteine rund um den Aufbau: Verstecke absuchen, Sätze ordnen, Karten Toren zuordnen, Stellen im Text finden.
import { merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, fuellen, knopf, mischen, mitWoerter, offen, schild, warte, weg, wurzel } from '../ui/ui';
import type { Kontext } from './bausteine';

const merksatz = (a: Aufgabe, regel?: string) => { if (regel) el('div', 'meldung hilfe', `<b>Merke dir:</b> ${mitWoerter(regel)}`, a.inhalt); };

/** Karten einem Tor oder Platz zuordnen. Mit „beweis“ folgt eine Frage nach der Begründung. Falsch gelöste Karten kommen am Ende noch einmal. */
export async function zuordnen(d: any, { b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'tore', true); const kennung = Object.keys(d.ziele), a = new Aufgabe(d.auftrag), stand = el('p', 'stand', '', a.inhalt), karte = el('div', 'geschichte', '', a.inhalt), platz = el('div', '', '', a.inhalt), gesamt = d.karten.length; let fertig = 0;
  const reihe: { k: any; nr: number; neu: boolean }[] = d.karten.map((k: any, nr: number) => ({ k, nr, neu: false })); const l = d.derReiheNach ? reihe : mischen(reihe);
  while (l.length) {
    const { k, nr, neu } = l.shift()!, tore: HTMLElement[] = []; let fehler = 0; a.melden('', 'gut'); a.auftrag(d.auftrag); platz.innerHTML = '';
    stand.innerHTML = `${!fertig && !neu && d.einleitung ? d.einleitung + '<br>' : ''}<b>${fertig} von ${gesamt}</b> geschafft${neu ? '. Diese Karte kommt noch einmal.' : ''}`; karte.innerHTML = `<p class="jetzt">${mitWoerter(k.text)}</p>`; a.inhalt.scrollTop = 0; await b.karteZeigen?.(nr);
    a.hilfe(d.hilfe.map((h: string) => fuellen(h, { ziel: d.ziele[k.ziel], grund: k.grund })), () => tore[kennung.indexOf(k.ziel)].classList.add('tippHier'));
    try {
      await offen<void>(ok => { let zu = false; kennung.forEach((z, i) => { const t = tore[i] = schild(d.ziele[z], 'eimer tor', b.torWo!(i), () => { if (zu) return; if (z === k.ziel) { zu = true; a.melden(k.grund, 'gut'); ok(); } else { fehler++; t.classList.add('falsch'); b.torZu?.(i); a.melden(d.nicht[z], 'hm'); } }); t.dataset.eimer = z === k.ziel ? 'richtig' : 'falsch'; }); });
    } finally { weg(...tore); }
    await a.szene(() => b.durchTor?.(nr, kennung.indexOf(k.ziel)), mitWoerter(k.text)); const hilfeTor = a.hilfeBenutzt === 3;
    if (k.beweis) { const q = k.beweis; a.auftrag(q.frage); a.hilfe(d.hilfeBeweis.map((h: string) => fuellen(h, { richtig: q.richtig })), () => platz.querySelector('[data-antwort=richtig]')?.classList.add('tippHier')); const w = a.auswahl(q.richtig, q.falsch, q.lob, platz); platz.querySelector('.optionen')!.classList.add('saetze'); fehler += (await w).fehler; b.karteFertig?.(nr); }
    if ((fehler || hilfeTor) && !neu) l.push({ k, nr, neu: true }); else fertig++; await a.weiter(!l.length && !d.regel && d.knopf || 'Weiter');
  }
  stand.innerHTML = `<b>${gesamt} von ${gesamt}</b> geschafft`; karte.innerHTML = platz.innerHTML = ''; if (d.regel) { a.auftrag('Geschafft!'); merksatz(a, d.regel); await a.weiter(d.knopf ?? 'Weiter'); } a.schliessen();
}

/** Orte in der Welt absuchen. Jeder Fund bringt einen Satz mit. */
export async function verstecke(d: any, { id, b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'suchen', true); const O: any[] = d.orte, merk = (i: number) => `${id}:versteck${i}`, war = (i: number) => spiel.stand.gesehen.includes(merk(i)), saetze: any[] = spiel.stand && d.saetze, ziel = O.filter(o => o.satz).length;
  const a = new Aufgabe(d.auftrag), stand = el('p', 'stand', '', a.inhalt), neu = el('div', 'geschichte', '', a.inhalt), g = el('div', 'geschichte', '', a.inhalt); const da = () => O.map((_, i) => i).filter(i => O[i].satz && war(i));
  const zeigen = (jetzt = -1) => { stand.innerHTML = `<b>${fuellen(d.stand, { n: String(da().length) })}</b>`; neu.innerHTML = jetzt >= 0 ? `<p class="jetzt">${mitWoerter(saetze[O[jetzt].satz - 1].text)}</p>` : ''; g.innerHTML = da().filter(i => i !== jetzt).map(i => `<p class="alt">${mitWoerter(saetze[O[i].satz - 1].text)}</p>`).join(''); a.inhalt.scrollTop = 0; };
  zeigen();
  // In der 3D-Welt geht man von Versteck zu Versteck und schaut es sich aus der Nähe an.
  if (b.versteckNah) {
    a.auftrag(d.nah.auftrag); const RUNDE: number[] = d.nah.runde.map((x: string) => O.findIndex(o => o.name === x)), panel = () => a.e.getBoundingClientRect().left, leiste = el('div', 'suchleiste', '', wurzel), zoom = el('div', 'zoomleiste', '', wurzel); let ort = RUNDE.find(i => !war(i))!;
    for (const [t, f, n] of [['＋', .8, 'Näher heran'], ['−', 1.25, 'Weiter weg']] as [string, number, string][]) knopf(t, '', () => b.versteckZoom?.(f), zoom).setAttribute('aria-label', n);
    const naechstes = (s: number) => { let k = RUNDE.indexOf(ort); do k = (k + s + RUNDE.length) % RUNDE.length; while (war(RUNDE[k])); return RUNDE[k]; };
    try {
      while (da().length < ziel) {
        const frei = O.map((_, i) => i).filter(i => !war(i)); leiste.style.width = panel() + 'px'; leiste.innerHTML = ''; b.verstecke?.(frei); await b.versteckNah(ort); const tipp = O[ort].satz ? ort : RUNDE.find(i => !war(i) && O[i].satz)!;
        const wahl = await offen<string>(ok => {
          el('div', 'suchtext', fuellen(d.nah.drehen, { ort: O[ort].name }), leiste); const links = knopf('◀', 'rund', () => ok('links'), leiste), mitte = knopf(`🔎 ${O[ort].name} absuchen`, 'haupt', () => ok('suchen'), leiste), rechts = knopf('▶', 'rund', () => ok('rechts'), leiste);
          links.setAttribute('aria-label', 'Vorheriges Versteck'); rechts.setAttribute('aria-label', 'Nächstes Versteck'); links.dataset.suche = 'links'; rechts.dataset.suche = 'rechts'; mitte.dataset.suche = O[ort].satz ? 'richtig' : 'leer'; mitte.dataset.kugel = O[ort].name;
          a.hilfe(d.nah.hilfe.map((h: string) => fuellen(h, { ort: O[tipp].name })), () => { if (tipp === ort) mitte.classList.add('tippHier'); else ok('zu'); });
        });
        if (wahl === 'zu') { ort = tipp; continue; } if (wahl !== 'suchen') { a.melden('', 'gut'); ort = naechstes(wahl === 'links' ? -1 : 1); continue; }
        leiste.innerHTML = ''; const i = ort; merken.gesehen(merk(i)); await b.gefunden?.(i, O[i].satz ? O[i].satz - 1 : null); zeigen(O[i].satz ? i : -1); a.melden(O[i].satz ? O[i].fund : O[i].leer, O[i].satz ? 'gut' : 'hilfe');
        if (da().length < ziel) { ort = naechstes(1); await a.weiter(d.nah.weiter); }
      }
    } finally { leiste.remove(); zoom.remove(); }
    await warte(1.6); await b.ansicht(schritt.ansicht ?? 'suchen', true);
  } else while (da().length < ziel) {
    const frei = O.map((_, i) => i).filter(i => !war(i)), tipp = frei.find(i => O[i].satz)!, s = new Map<number, HTMLElement>(); b.verstecke?.(frei); a.hilfe(d.hilfe.map((h: string) => fuellen(h, { ort: O[tipp].name })), () => s.get(tipp)?.classList.add('tippHier'));
    const i = await offen<number>(ok => { for (const i of frei) { const e = schild(`🔎 ${O[i].name}`, 'kugelschild versteck', b.versteckWo!(i), () => ok(i)); e.dataset.kugel = O[i].name; s.set(i, e); } }).finally(() => weg(...s.values()));
    merken.gesehen(merk(i)); await b.gefunden?.(i, O[i].satz ? O[i].satz - 1 : null); zeigen(O[i].satz ? i : -1); a.melden(O[i].satz ? O[i].fund : O[i].leer, O[i].satz ? 'gut' : 'hilfe');
  }
  b.verstecke?.([]); await warte(1.2); a.auftrag(d.fertigAuftrag); a.hilfe(d.hilfe.map(() => d.fertigAuftrag)); a.fuss.querySelector<HTMLButtonElement>('[data-hilfe]')?.remove(); zeigen(); await a.weiter(); a.schliessen();
}

/** Sätze Schritt für Schritt in die richtige Reihenfolge bringen. Zur Wahl stehen der nächste und zwei spätere Sätze. */
export async function ordnen(d: any, { b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'erzaehlen', true); const S: any[] = d.saetze, a = new Aufgabe(d.auftrag), platz = el('div', 'saetze', '', a.inhalt), g = el('div', 'geschichte', '', a.inhalt);
  for (let i = 0; i < S.length; i++) {
    platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(i ? d.auftragWeiter : d.auftrag); a.inhalt.scrollTop = 0; const spaeter = mischen(S.slice(i + 1)).slice(0, 2);
    if (spaeter.length) { a.hilfe(d.hilfe.map((h: string) => fuellen(h, { satz: S[i].text, lob: S[i].lob })), () => platz.querySelector('[data-antwort=richtig]')?.classList.add('tippHier')); await a.auswahl(S[i].text, spaeter.map(s => ({ form: s.text, grund: s.zufrueh })), S[i].lob, platz); } else a.melden(S[i].lob, 'gut');
    platz.innerHTML = ''; g.innerHTML = S.slice(0, i + 1).map((s, k) => `<p class="${k === i ? 'jetzt' : 'alt'}">${k + 1}. ${mitWoerter(s.text)}</p>`).reverse().join(''); await a.szene(() => b.szene?.(schritt.ansicht === 'stall' ? 10 + i : i), mitWoerter(S[i].text)); await a.weiter(); g.innerHTML = S.slice(0, i + 1).map((s, k) => `<p class="alt">${k + 1}. ${mitWoerter(s.text)}</p>`).reverse().join('');
  }
  a.seite(); g.innerHTML = S.map((s, k) => `<p>${k + 1}. ${mitWoerter(s.text)}</p>`).join(''); a.auftrag(d.geschafft); a.hilfe(d.hilfeLesen); await a.weiter(); a.schliessen();
}

/** In einer fertigen Geschichte die richtige Stelle antippen, zum Beispiel den Höhepunkt. */
export async function satzfinden(d: any, k: Kontext) {
  await k.b.ansicht(k.schritt.ansicht ?? 'erzaehlen', true); const a = new Aufgabe('');
  for (const f of d.fragen) {
    a.auftrag(f.auftrag); a.melden('', 'gut'); a.inhalt.innerHTML = ''; const o = el('div', 'optionen saetze', '', a.inhalt); a.hilfe(f.hilfe, () => { const r = o.querySelector('[data-antwort=richtig]'); r?.classList.add('tippHier'); r?.scrollIntoView({ block: 'nearest' }); });
    await offen<void>(ok => (d.saetze as any[]).forEach((s, i) => { const t = knopf(`${i + 1}. ${s.text}`, '', () => { if (i === f.richtig - 1) { t.classList.remove('tippHier'); t.classList.add('richtig'); o.querySelectorAll('button').forEach(x => (x.disabled = true)); a.melden(f.lob, 'gut'); ok(); } else { t.classList.add('falsch'); t.disabled = true; a.melden(f.gruende[i], 'hm'); } }, o); t.dataset.antwort = i === f.richtig - 1 ? 'richtig' : 'falsch'; })); await a.weiter();
  }
  a.inhalt.innerHTML = ''; a.auftrag('Gut erforscht!'); merksatz(a, d.regel); a.fuss.querySelector('[data-hilfe]')?.remove(); await a.weiter(); a.schliessen();
}
