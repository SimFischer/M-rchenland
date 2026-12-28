// Bereich für Lehrkräfte (lehrkraft.html): Anleitung, Klassenlink, Zaubersprüche, Lösungen. Nichts davon verlässt das Gerät.
import './lehrkraft.css';
import info from '../inhalte/stationen.yaml';
import texte from '../inhalte/lehrkraft.yaml';
import geschenke from '../inhalte/geschenke.yaml';
import { BILDER, codeErzeugen, codeLesen, WOERTER, wortNormal, type CodeStand } from '../kern/code';
import { klasseText, klasseWorte, type Klasse } from '../kern/klasse';
import { TESTPLATZ, testStandAnlegen } from '../kern/spielstand';
import { STATIONSLOESUNG, WEGLOESUNG, type Block } from './loesungen';

interface Info { id: string; nummer: number; titel: string; maerchen: string; thema: string }
const STATIONEN: Info[] = info.stationen, seite = document.getElementById('seite')!, spielAdresse = new URL('./', location.href).href;
const el = <K extends keyof HTMLElementTagNameMap>(art: K, html = '', eltern: HTMLElement = seite, klasse = '') => { const e = document.createElement(art); e.innerHTML = html; if (klasse) e.className = klasse; eltern.append(e); return e; };
const knopf = (t: string, f: () => void, eltern: HTMLElement, klasse = '') => { const b = el('button', t, eltern, klasse); b.type = 'button'; b.onclick = f; return b; };
const haken = (t: string, an: boolean, f: () => void, eltern: HTMLElement, name = '') => { const l = el('label', '', eltern, 'schalter'), i = el('input', '', l); i.type = name ? 'radio' : 'checkbox'; if (name) i.name = name; i.checked = an; i.onchange = f; el('span', t, l); return i; };
const abschnitt = (id: string, titel: string, text: string) => { const s = el('section'); s.id = id; el('h2', titel, s); el('p', text, s); return s; };
const fett = (t: string) => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'), ortName = (s: Info) => `<span><b>${s.nummer}. ${s.titel}</b><br><small>${s.maerchen}: ${s.thema}</small></span>`;

const kopf = el('header'); el('h1', texte.titel, kopf); el('p', texte.vorwort, kopf);

{ // Anleitung
  const s = abschnitt('anleitung', texte.anleitung.titel, ''); s.querySelector('p')!.remove();
  for (const k of texte.anleitung.kapitel) { el('h3', k.titel, s); el('ul', k.punkte.map((p: string) => `<li>${fett(p)}</li>`).join(''), s); }
}
{ // Selbst ausprobieren: eigener Spielstand, in dem alles frei ist
  const t = texte.ausprobieren, s = abschnitt('ausprobieren', t.titel, t.text), z = el('div', '', s, 'zeile'), m = el('p', '', s); m.setAttribute('role', 'status');
  const nebenbei = [...JSON.stringify(geschenke).matchAll(/gesehen:([a-z]+)/g)].map(x => x[1]), los = (ziel: string) => {
    if (!testStandAnlegen([...new Set(['igel', 'lernen', 'tauben', ...nebenbei])])) { m.className = 'ergebnis hm'; m.textContent = t.speicher; return; }
    try { sessionStorage.setItem('maerchen.weiter', String(TESTPLATZ)); } catch { /* dann eben über die Startseite */ } location.href = spielAdresse + ziel;
  };
  knopf(t.buch, () => los(''), z, 'haupt').dataset.test = 'buch'; knopf(t.wettstreit, () => los(`kartenspiel.html?platz=${TESTPLATZ}`), z).dataset.test = 'wettstreit';
  el('ul', t.hinweise.map((x: string) => `<li>${fett(x)}</li>`).join(''), s);
}
{ // Klassenlink
  const t = texte.klassenlink, s = abschnitt('klassenlink', t.titel, t.text), w = el('div', '', s, 'wahl'), orte = STATIONEN.map(x => { const i = haken(ortName(x), true, () => malen(), w); i.dataset.ort = String(x.nummer); return i; });
  const kurz = haken(t.kurz, false, () => malen(), s), offen = haken(t.offen, false, () => malen(), s); kurz.dataset.kurz = ''; offen.dataset.offen = '';
  const z = el('div', '', s, 'zeile'), feld = el('input', '', z); feld.type = 'text'; feld.readOnly = true; feld.dataset.link = ''; feld.setAttribute('aria-label', t.titel); feld.onfocus = () => feld.select();
  const kopieren = knopf(t.kopieren, async () => { try { await navigator.clipboard.writeText(feld.value); kopieren.textContent = t.kopiert; } catch { feld.focus(); feld.select(); kopieren.textContent = t.markiert; } setTimeout(() => { kopieren.textContent = t.kopieren; }, 2500); }, z, 'haupt'); const m = el('p', '', s, 'ergebnis'); m.setAttribute('role', 'status');
  const malen = () => { const k: Klasse = { an: orte.flatMap((o, i) => o.checked ? [STATIONEN[i].nummer] : []), kurz: kurz.checked, offen: offen.checked }, leer = !k.an.length; m.classList.toggle('hm', leer); m.textContent = leer ? t.leer : klasseWorte(k) ? `Eingestellt: ${klasseWorte(k)}` : t.alles; feld.value = leer ? '' : `${spielAdresse}?klasse=${klasseText(k)}`; kopieren.disabled = leer; }; malen();
  el('ul', t.hinweise.map((x: string) => `<li>${fett(x)}</li>`).join(''), s);
}
{ // Zauberspruch erzeugen und lesen
  const t = texte.zauberspruch, s = abschnitt('zauberspruch', t.titel, t.text), v = el('div', '', s, 'zeile'), w = el('div', '', s, 'wahl'), orte = STATIONEN.filter(x => x.nummer < 8).map(x => { const i = haken(ortName(x), false, () => malen(), w); i.dataset.geschafft = String(x.nummer); return i; });
  el('h3', t.kammern, s); const kz = el('div', '', s, 'zahlen'), kammern = t.kammerstand.map((n: string, i: number) => { const r = haken(n, !i, () => { if (i) orte.forEach(o => { o.checked = true; }); malen(); }, kz, 'kammer'); r.dataset.kammer = String(i); return r; }) as HTMLInputElement[];
  el('h3', t.seiten, s); const sz = el('div', '', s, 'zahlen'), seiten = Array.from({ length: 12 }, (_, i) => haken(String(i + 1), false, () => malen(), sz));
  const aus = el('div', '', s); aus.setAttribute('role', 'status');
  const setzen = (c: CodeStand) => { orte.forEach((o, i) => { o.checked = !!(c.stationen & 1 << i); }); kammern[c.kammern].checked = true; seiten.forEach((o, i) => { o.checked = !!(c.seiten & 1 << i); }); malen(); };
  const bits = (l: HTMLInputElement[]) => l.reduce((n, o, i) => o.checked ? n | 1 << i : n, 0), malen = () => { const c = codeErzeugen({ stationen: bits(orte), kammern: kammern.findIndex(k => k.checked), seiten: bits(seiten) }); aus.innerHTML = `<div class="spruch" data-spruch="${c.join(' ')}">${c.map(x => `<div><b>${BILDER[WOERTER.indexOf(x)]}</b>${x}</div>`).join('')}</div>`; };
  for (const [n, bis] of t.vorgaben as [string, number][]) knopf(n, () => setzen({ stationen: (1 << bis) - 1, kammern: 0, seiten: 0 }), v); malen();
  el('h3', t.lesen, s); el('p', t.lesenText, s); const z = el('div', '', s, 'zeile'), feld = el('input', '', z), m = el('p', '', s); feld.type = 'text'; feld.dataset.lesen = ''; feld.placeholder = t.beispiel; feld.autocomplete = 'off'; feld.setAttribute('aria-label', t.lesen);
  const lesen = () => { const l = feld.value.split(/[\s,;–—-]+/).filter(Boolean), c = codeLesen(l); m.className = 'ergebnis' + (c.stand ? '' : ' hm'); if (c.stand) { setzen(c.stand); m.textContent = t.gelesen; } else m.textContent = l.length !== 4 ? t.vier : c.unbekannt ? t.unbekannt.replace('{wort}', wortNormal(c.unbekannt)) : t.falsch; m.setAttribute('role', 'status'); };
  knopf(t.lesenKnopf, lesen, z).dataset.lesenKnopf = ''; feld.onkeydown = e => { if (e.key === 'Enter') lesen(); };
}
{ // Lösungen
  const t = texte.loesungen, s = abschnitt('loesungen', t.titel, t.text), z = el('div', '', s, 'zeile'), auf = (an: boolean) => s.querySelectorAll('details').forEach(d => { d.open = an; });
  knopf(t.drucken, () => { auf(true); document.body.classList.add('loesungendruck'); print(); document.body.classList.remove('loesungendruck'); }, z); knopf(t.auf, () => auf(true), z); knopf(t.zu, () => auf(false), z);
  const zeigen = (titel: string, l: Block[], text = '') => { const d = el('details', `<summary>${titel}</summary>`, s); if (text) el('p', text, d); for (const b of l) { el('h3', b.titel, d); el('table', b.zeilen.map(([a, c]) => `<tr><td>${fett(a)}</td><td>${fett(c)}</td></tr>`).join(''), d, b.zeilen.every(([a]) => /^\d+\.$/.test(a)) ? 'schmal' : ''); } };
  for (const x of STATIONEN) zeigen(`${x.nummer}. ${x.titel}: ${x.thema}`, STATIONSLOESUNG[x.id], x.nummer === 8 ? t.schloss : ''); el('h3', t.weg, s); for (const [n, l] of WEGLOESUNG) zeigen(n, l);
}
