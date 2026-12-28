// Der Märchenwettstreit: Startseite, Partie, Wunderbuch und Sammlung. Regeln: regeln.ts, Bild: tisch.ts, Texte: inhalte/kartenspiel.yaml
import * as THREE from 'three';
import './kartenspiel.css';
import { BILDER, WOERTER, wortNormal } from '../kern/code';
import { einstellungen, platzLesen } from '../kern/spielstand';
import { el, fett, knopf, mischen, wurzel } from '../ui/ui';
import { ZEICHEN } from '../ui/zeichen';
import { figurenLaden } from '../welt/modellfigur';
import { tiereLaden } from '../welt/tiere';
import { DECK, FRAGEN, GEGNER, GRADE, K, KARTEN, MAERCHEN, MERKMALE, NACH_STUFE, SEITEN, SELTEN, TEXTE, ZAUBERWORT, type Frage, type Karte, type Merkmal } from './karten';
import { bund, computerZug, FRAGEBONUS, gewonnen, kannLegen, KOMBO, komboMerkmale, kraefte, legen, neu, platzFrei, RUNDEN, summen, weiter, type Stand } from './regeln';
import { alleKarten, belohnen, deckVorschlag, hat, offen, packOeffnen, platz, sichern, spruch, spruchLaden, stand } from './sammlung';
import { Tisch, TON } from './tisch';

/** Probefassung zum Ausprobieren, ohne Schloss und Zauberwort. */
const PROBE = import.meta.env.VITE_PROBE === '1' || new URLSearchParams(location.search).has('probe');
let tisch: Tisch, bilder: Record<string, HTMLCanvasElement> = {}, ebene: HTMLElement;
const warte = (s: number) => new Promise<void>(ok => setTimeout(ok, (einstellungen.ruhig ? .5 : 1) * s * 1000));
const bild = (id: string) => { const c = el('canvas'); c.width = c.height = 300; c.getContext('2d')!.drawImage(bilder[id], 0, 0); c.setAttribute('aria-hidden', 'true'); return c; };
const merkmalText = (l: Merkmal[], lang = false) => l.map(m => `<span class="mm" title="${MERKMALE[m].name}">${MERKMALE[m].zeichen}${lang ? ' ' + MERKMALE[m].name : ''}</span>`).join('');

function karte(id: string, o: { kraft?: number; merkmale?: boolean; tun?: () => void; klasse?: string } = {}) {
  const k = K[id], b = el(o.tun ? 'button' : 'div', `karte-klein ${k.stufe} ${o.klasse ?? ''}`) as HTMLElement; b.append(bild(id)); b.insertAdjacentHTML('beforeend', `<b class="kraft">${o.kraft ?? k.kraft}</b>${o.merkmale ? `<i class="mleiste">${merkmalText(k.merkmale)}</i>` : ''}<span class="kname">${k.name}</span>${stand.gold.includes(id) ? '<em class="glanz"></em>' : ''}`);
  b.style.setProperty('--ton', TON[k.stufe][0]); b.setAttribute('aria-label', `${k.name}, Kraft ${k.kraft}, ${SELTEN[k.stufe].name}. ${k.regel}`); b.dataset.karte = id; if (o.tun) { (b as HTMLButtonElement).type = 'button'; b.addEventListener('click', o.tun); } return b;
}
const steckbrief = (id: string, merkmale = true) => { const k = K[id]; return `<h3>${k.name}</h3><p class="stufe" style="color:${TON[k.stufe][0]}">${SELTEN[k.stufe].zeichen} ${SELTEN[k.stufe].name} · Kraft ${k.kraft}</p><p class="kregel">${k.regel}</p>${merkmale ? `<p class="mzeile">${merkmalText(k.merkmale, true)}</p>` : ''}`; };
function kasten(klasse = '') { const o = el('div', 'overlay', '', ebene), k = el('div', 'kasten papier ' + klasse, '', o); k.setAttribute('role', 'dialog'); return { k, zu: () => o.remove() }; }
/** „Der verkleidete Wolf“ wird nach „gegen“ zu „den verkleideten Wolf“. */
const wen = (n: string) => n.replace(/^Der (\S+)e /, 'den $1en ').replace(/^Die /, 'die ').replace(/^Das /, 'das ');
const leeren = () => { ebene.replaceChildren(); tisch.beiBild = () => {}; };

// ---------- Fragen ----------
/** Eine Frage mit einer Antwort. Danach steht immer da, warum. */
function fragen(titel: string, text: string, antworten: string[], pruefen: (a: string) => { ok: boolean; grund: string }, gewinn: string): Promise<boolean> {
  return new Promise(ok => {
    const { k, zu } = kasten('frage'); k.innerHTML = `<h2>${titel}</h2><p class="fragetext">${text}</p>`; const o = el('div', 'optionen', '', k), m = el('div', 'meldeplatz', '', k); m.setAttribute('aria-live', 'polite');
    for (const a of antworten) { const b = knopf(a, 'zeichen', () => { const e = pruefen(a); o.querySelectorAll('button').forEach(x => { x.disabled = true; if (pruefen(x.dataset.antwort!).ok) x.classList.add('richtig'); }); if (!e.ok) b.classList.add('falsch'); el('p', 'meldung ' + (e.ok ? 'gut' : 'hm'), `<b>${e.ok ? '✓ Richtig! ' + gewinn : '✗ Leider nicht.'}</b> ${e.grund}`, m); const w = knopf('Weiter', 'haupt', () => { zu(); ok(e.ok); }, el('div', 'knoepfe', '', k)); w.dataset.weiter = ''; w.focus({ preventScroll: true }); }, o); b.dataset.antwort = a; }
  });
}
let gestellt: number[] = [];
function naechsteFrage(): [number, Frage] {
  if (gestellt.length >= FRAGEN.length) gestellt = []; const frei = FRAGEN.map((_, i) => i).filter(i => !gestellt.includes(i)), schwer = frei.filter(i => stand.schwer[FRAGEN[i].frage + i]);
  const l = schwer.length && Math.random() < .6 ? schwer : frei, i = l[Math.floor(Math.random() * l.length)]; gestellt.push(i); return [i, FRAGEN[i]];
}
async function zauberfrage() {
  const [i, f] = naechsteFrage(), key = f.frage + i, gut = await fragen(`Zauberfrage: ${f.thema}`, f.frage, mischen([f.richtig, ...f.falsch.map(x => x.form)]), a => a === f.richtig ? { ok: true, grund: f.lob } : { ok: false, grund: f.falsch.find(x => x.form === a)!.grund }, `Deine nächste Karte bekommt +${FRAGEBONUS}.`);
  if (gut) delete stand.schwer[key]; else stand.schwer[key] = (stand.schwer[key] ?? 0) + 1; sichern(); return gut;
}

// ---------- Partie ----------
async function partie(g: number, grad: number) {
  leeren(); tisch.packBuehne(false); tisch.leeren(); const gegner = GEGNER[g], st: Stand = neu(stand.deck, grad === 2 ? gegner.meister : gegner.deck), koennen = [.3, .75, .95][grad], zeigen = grad === 0; let frage = false, gewaehlt = 0, dran = false, weg = false, antwort: ((z: [number, number]) => void) | null = null;
  const kopf = el('div', 'spielkopf', '', ebene), rueck = knopf(ZEICHEN.zu, 'rund', () => { const { k, zu } = kasten(); k.innerHTML = '<h2>Partie beenden?</h2><p>Für eine abgebrochene Partie gibt es kein Wunderbuch.</p>'; const r = el('div', 'knoepfe', '', k); knopf('Weiterspielen', 'haupt', zu, r); knopf('Beenden', '', () => { weg = true; zu(); tisch.leeren(); start(); }, r); }, kopf); rueck.setAttribute('aria-label', 'Partie beenden');
  const wer = el('div', 'gegenueber papier', '', kopf); wer.append(bild(gegner.figur)); wer.insertAdjacentHTML('beforeend', `<span><b>${gegner.name}</b><small>${GRADE[grad].name}</small></span>`); const runde = el('div', 'runde papier', '', kopf), fk = knopf('✨ Zauberfrage', 'gold', () => void (async () => { if (!dran || frage) return; frage = true; fk.disabled = true; if (await zauberfrage()) { st.s[0].naechste += FRAGEBONUS; malen(); } })(), kopf); fk.dataset.zauberfrage = '';
  const schilder = SEITEN.map((n, i) => { const b = knopf(`<small>${n}</small><span class="stand"><b class="du">0</b><i>:</i><b class="er">0</b></span>`, 'seitenschild', () => setzen(i), ebene); b.dataset.seite = String(i); return b; }), marken = new Map<number, HTMLElement>(), leiste = el('div', 'handleiste', '', ebene), info = el('div', 'karteninfo papier', '', ebene), hand = el('div', 'hand', '', leiste); info.hidden = true; const ansage = el('div', 'ansage', '', ebene); ansage.setAttribute('aria-live', 'polite');
  const setzen = (i: number) => { if (dran && gewaehlt && platzFrei(st, 0, i)) antwort?.([gewaehlt, i]); };
  const lage = () => { SEITEN.forEach((_, i) => { const p = tisch.seitenMitte(i); schilder[i].style.transform = `translate(-50%,-50%) translate(${p.x}px,${p.y}px)`; }); for (const [nr, e] of marken) { const p = tisch.kartenPunkt(nr); if (p) e.style.transform = `translate(-50%,-50%) translate(${p.x}px,${p.y}px)`; } }; tisch.beiBild = lage;
  let alt = new Map<number, number>();
  function zahlen() {
    const m = kraefte(st), s = summen(st, m); s.forEach(([a, b], i) => { const e = schilder[i], d = e.querySelector('.du')!, r = e.querySelector('.er')!; d.textContent = String(a); r.textContent = String(b); e.classList.toggle('vorn', a >= b && a + b > 0); e.classList.toggle('hinten', a < b); e.setAttribute('aria-label', `${SEITEN[i]}: du ${a}, ${gegner.name} ${b}`); });
    for (const [w, x] of st.s.entries()) for (const l of x.tisch) for (const c of l) { const v = m.get(c.nr)!; let e = marken.get(c.nr); if (!e) { e = el('div', 'marke ' + (w ? 'er' : 'du'), '', ebene); marken.set(c.nr, e); } const v0 = alt.get(c.nr); if (v0 !== undefined && v0 !== v) { e.classList.remove('mehr', 'weniger'); void e.offsetWidth; e.classList.add(v > v0 ? 'mehr' : 'weniger'); } e.textContent = String(v); }
    alt = m; lage();
  }
  function malen() {
    runde.innerHTML = `Runde <b>${Math.min(st.runde, RUNDEN)}</b> von ${RUNDEN}`; hand.replaceChildren(); const n = st.s[0].hand.length; hand.style.setProperty('--n', String(n));
    for (const h of st.s[0].hand) { const c = karte(h.id, { merkmale: zeigen, klasse: h.nr === gewaehlt ? 'an' : '', tun: () => { gewaehlt = gewaehlt === h.nr ? 0 : h.nr; malen(); } }); c.setAttribute('aria-pressed', String(h.nr === gewaehlt)); hand.append(c); }
    leiste.classList.toggle('wartet', !dran); fk.disabled = frage || !dran; fk.innerHTML = st.s[0].naechste && dran ? `✨ Nächste Karte +${st.s[0].naechste}` : frage ? '✨ Schon gefragt' : '✨ Zauberfrage';
    const c = st.s[0].hand.find(h => h.nr === gewaehlt), ziele = c && dran ? [0, 1, 2].filter(i => platzFrei(st, 0, i)) : null; info.hidden = !c; if (c) info.innerHTML = `<b>${K[c.id].name}</b><span>${K[c.id].regel}</span>${zeigen ? `<span class="mm">📖 ${K[c.id].maerchen}</span>${merkmalText(K[c.id].merkmale, true)}` : ''}`; tisch.hervorheben(ziele);
    schilder.forEach((b, i) => { b.disabled = !ziele?.includes(i); b.classList.toggle('ziel', !!ziele?.includes(i)); b.querySelector('.vorschau')?.remove(); if (c && ziele?.includes(i)) { const t: Stand = JSON.parse(JSON.stringify(st)); legen(t, c.nr, i); const [x, y] = summen(t)[i]; el('em', 'vorschau', `→ ${x} : ${y}`, b); } });
  }
  const tipp = (e: PointerEvent) => { if (tisch.szeneLaeuft) { tisch.eilig = true; return; } const t = tisch.treffer(e.clientX, e.clientY); if (gewaehlt && dran && t.seite !== undefined) return setzen(t.seite); if (t.nr !== undefined) { const id = tisch.idVon(t.nr); if (id) { const { k, zu } = kasten('gross'); k.append(karte(id, { kraft: kraefte(st).get(t.nr), merkmale: zeigen })); el('div', 'steck', steckbrief(id, zeigen) + `<p class="spruchlein">${K[id].spruch}</p>`, k); knopf('Zurück', 'haupt', zu, k); } } };
  const leinwand = tisch.r.domElement; leinwand.onpointerdown = tipp;
  const groesse = () => { tisch.groesse(innerHeight < 640 ? 62 : 150, leiste.offsetHeight + (innerHeight < 640 ? 52 : 86)); lage(); }; const sagen = (t: string) => { ansage.textContent = t; ansage.classList.remove('an'); void ansage.offsetWidth; ansage.classList.add('an'); };

  async function ausfuehren(nr: number, seite: number) {
    const w = st.dran, e = legen(st, nr, seite)!; gewaehlt = 0; dran = false; malen(); const i = st.s[w].tisch[seite].length - 1; await tisch.legen(e.gelegt.nr, e.gelegt.id, w, seite, i, !w && stand.gold.includes(e.gelegt.id)); if (weg) return; zahlen(); await tisch.auftritt(e.gelegt.nr); if (weg) return;
    if (bund(e.gelegt, st.s[w].tisch[seite])) { st.s[w].tisch[seite].forEach((c, j) => { if (K[c.id].maerchen === K[e.gelegt.id].maerchen) tisch.funken(tisch.platzVon(w, seite, j), '#ffd75a', 26); }); sagen(`${w ? `${gegner.name} hat einen ` : ''}Märchen-Bund: ${K[e.gelegt.id].maerchen}!`); } await tisch.verwandeln(st); if (weg) return;
    if (e.zweite) { sagen('„Ick bün all hier!“'); await tisch.legen(e.zweite.g.nr, 'igel', w, e.zweite.seite, st.s[w].tisch[e.zweite.seite].length - 1); if (weg) return; zahlen(); }
    if (e.gezogen && !w) sagen(e.gezogen === 1 ? 'Du ziehst eine Karte.' : `Du ziehst ${e.gezogen} Karten.`); await tisch.wirkung(e.gelegt.id, w, seite, e.gelegt.nr); malen(); if (weg) return;
    for (let s = 0; s < 3; s++) { const m = komboMerkmale(st, w, s); if (!m.length) continue; st.s[w].geprueft[s] = true;
      if (w) { if (grad > 0) { st.s[1].kombo[s] = KOMBO; sagen(`${gegner.name} hat eine Merkmal-Kombo: ${MERKMALE[m[0]].name}, +${KOMBO}`); await warte(1.1); } }
      else { const namen = st.s[0].tisch[s].map(c => K[c.id].name), alle = (Object.keys(MERKMALE) as Merkmal[]); if (await fragen('Merkmal-Kombo!', `Welches Märchenmerkmal haben <b>${namen[0]}</b>, <b>${namen[1]}</b> und <b>${namen[2]}</b> gemeinsam?`, alle.map(x => `${MERKMALE[x].zeichen} ${MERKMALE[x].name}`), a => { const x = alle.find(x => a.endsWith(MERKMALE[x].name))!, ok = m.includes(x); return { ok, grund: ok ? `Alle drei gehören zu „${MERKMALE[x].name}“.` : `Gemeinsam ist ihnen „${m.map(y => MERKMALE[y].name).join('“ und „')}“.` }; }, `Diese Seite bekommt +${KOMBO}.`)) { st.s[0].kombo[s] = KOMBO; tisch.funken(tisch.platzVon(0, s, 1), '#ffd75a', 60, 'auf', 1.9); } }
      zahlen(); }
  }
  leiste.append(info); malen(); zahlen(); groesse(); addEventListener('resize', groesse); await warte(.3);
  if (!stand.erklaert) { stand.erklaert = true; sichern(); await regelnZeigen(); }
  while (!st.ende && !weg) {
    if (kannLegen(st)) {
      if (st.dran === 0) { dran = true; if (st.runde === 1) sagen('Wähle eine Karte.'); malen(); const [nr, s] = await new Promise<[number, number]>(ok => { antwort = ok; }); antwort = null; await ausfuehren(nr, s); }
      else { await warte(.7); if (weg) break; const z = computerZug(st, koennen); if (z) await ausfuehren(z.nr, z.seite); }
    }
    if (weg) break; weiter(st); if (st.dran === 0) { await tisch.verwandeln(st); if (weg) break; zahlen(); }
  }
  removeEventListener('resize', groesse); leinwand.onpointerdown = null; if (weg) return;
  dran = false; malen(); const s = summen(st), sieg = gewonnen(st) >= 2, meine = [0, 1, 2].filter(i => s[i][0] >= s[i][1]); tisch.jubeln(0, meine); tisch.jubeln(1, [0, 1, 2].filter(i => !meine.includes(i))); if (sieg) for (const i of meine) tisch.funken(tisch.platzVon(0, i, 1), '#ffd75a', 60, 'regen', 1.8); await warte(2);
  const n = belohnen(g, grad, sieg), { k } = kasten('ende'); k.innerHTML = `<h2>${sieg ? TEXTE.sieg : TEXTE.niederlage}</h2><div class="ergebnis">${SEITEN.map((x, i) => `<div class="${meine.includes(i) ? 'gut' : ''}"><small>${x}</small><b>${s[i][0]} : ${s[i][1]}</b><span>${meine.includes(i) ? '✓ deine Seite' : gegner.name}</span></div>`).join('')}</div><p>${sieg ? '' : TEXTE.trost + ' '}Du bekommst <b>${n === 1 ? 'ein Wunderbuch' : 'zwei Wunderbücher'}</b>.</p>`;
  const r = el('div', 'knoepfe', '', k); knopf('📖 Wunderbuch rufen', 'haupt', () => { tisch.leeren(); paeckchen(); }, r).dataset.packs = ''; knopf('Noch einmal', '', () => void partie(g, grad), r); knopf('Zur Startseite', '', () => { tisch.leeren(); start(); }, r);
}
function regelnZeigen() { return new Promise<void>(ok => { const { k, zu } = kasten('regeln'); k.innerHTML = `<h2>So geht es</h2><ul>${TEXTE.regeln.map((r: string) => `<li>${fett(r)}</li>`).join('')}</ul>`; const b = knopf('Verstanden', 'haupt', () => { zu(); ok(); }, el('div', 'knoepfe', '', k)); b.dataset.weiter = ''; }); }

// ---------- Wunderbuch ----------
function paeckchen() {
  leeren(); tisch.packBuehne(true); const gr = () => tisch.groesse(100, 236); gr(); const oben = el('div', 'spielkopf', '', ebene); knopf('‹ Zurück', '', () => { tisch.packBuehne(false); start(); }, oben); const zahl = el('div', 'runde papier', '', oben), fuss = el('div', 'packfuss', '', ebene), namen: HTMLElement[] = [];
  const zaehlen = () => { zahl.innerHTML = `📖 <b>${stand.packs}</b> ${stand.packs === 1 ? 'Wunderbuch' : 'Wunderbücher'} · ${stand.karten.length} von ${KARTEN.length} Karten`; }; zaehlen(); let laeuft = false; const leinwand = tisch.r.domElement;
  tisch.beiBild = () => namen.forEach((e, i) => { const p = tisch.packPunkt(i); if (namen.length > 1) e.style.width = `${Math.min(250, Math.abs(tisch.packPunkt(1).x - tisch.packPunkt(0).x) - 10)}px`; e.style.transform = `translate(-50%,0) translate(${p.x}px,${p.y}px)`; });
  const oeffnen = async () => {
    if (laeuft || !stand.packs) return; laeuft = true; leinwand.onpointerdown = null; fuss.replaceChildren(); const l = packOeffnen(); zaehlen(); if (!l.length) { el('p', 'packtext', 'Du hast jede Karte in Gold. Mehr geht nicht!', fuss); return; } await tisch.packAuf(l); if (!fuss.isConnected) return; let auf = 0; const da = l.map(() => false);
    const decken = async (i: number) => { if (i < 0 || i >= l.length || da[i]) return; da[i] = true; await tisch.aufdecken(i); if (!fuss.isConnected) return; const k = K[l[i].id]; namen[i].innerHTML = `<b>${k.name}</b><span style="background:${TON[k.stufe][0]}">${SELTEN[k.stufe].zeichen} ${l[i].gold ? 'Golden' : SELTEN[k.stufe].name}</span><small>${k.regel}</small>`; namen[i].classList.add('an');
      if (++auf === l.length) { fuss.replaceChildren(); const r = el('div', 'knoepfe', '', fuss); if (stand.packs) knopf('📖 Nächstes Wunderbuch', 'haupt', () => paeckchen(), r).dataset.packs = ''; knopf('🎴 Zu meinem Deck', stand.packs ? '' : 'haupt', () => { tisch.packBuehne(false); sammlung(); }, r); } };
    l.forEach(() => namen.push(el('div', 'packname papier', '', ebene))); leinwand.onpointerdown = e => void decken(tisch.packTreffer(e.clientX, e.clientY)); knopf('Karte aufdecken', 'haupt', () => void decken(da.indexOf(false)), fuss).dataset.auf = '';
  };
  if (!stand.packs) { el('p', 'packtext', 'Du hast gerade kein Wunderbuch. Spiele eine Partie, dann bekommst du eins.', fuss); return; }
  leinwand.onpointerdown = () => void oeffnen(); knopf('📖 Wunderbuch rufen', 'haupt', () => void oeffnen(), fuss).dataset.oeffnen = ''; el('p', 'packtext', 'Über dir kreist ein Wunderbuch. Achte auf sein Licht: Es verrät, wie selten die Karten sind.', fuss);
}

// ---------- Sammlung und Deck ----------
function sammlung() {
  leeren(); const o = el('div', 'overlay voll', '', ebene), b = el('div', 'album papier', '', o), kopf = el('div', 'albumkopf', '', b), links = el('div', 'gitter', '', b), rechts = el('div', 'detail', '', b); let an = stand.deck[0] ?? 'esel', nachMaerchen = false;
  const malen = () => {
    kopf.innerHTML = `<h2>Meine Märchenkarten</h2><span class="zahl ${stand.deck.length === DECK ? 'gut' : ''}">Deck: <b>${stand.deck.length}</b> von ${DECK}</span>`; const sorte = knopf(nachMaerchen ? '★ Nach Seltenheit' : ZEICHEN.buch + 'Nach Märchen', 'klein', () => { nachMaerchen = !nachMaerchen; links.scrollTop = 0; malen(); }, kopf); sorte.dataset.sorte = ''; knopf('Deck vorschlagen', 'klein', () => { deckVorschlag(); malen(); }, kopf); const f = knopf('Fertig', 'haupt', () => { stand.neu = []; sichern(); start(); }, kopf); f.disabled = stand.deck.length !== DECK; f.dataset.fertig = '';
    const oben = links.scrollTop; links.replaceChildren(); const zeige = (k: Karte) => { if (!hat(k.id)) { const x = el('div', `karte-klein fehlt ${k.stufe}`, `<span class="ratsel">?</span><span class="kname">${SELTEN[k.stufe].name}</span>`, links); x.style.setProperty('--ton', TON[k.stufe][0]); return; } const c = karte(k.id, { merkmale: true, klasse: (k.id === an ? 'an ' : '') + (stand.deck.includes(k.id) ? 'imdeck' : ''), tun: () => { an = k.id; malen(); } }); if (stand.neu.includes(k.id)) el('i', 'neu', 'Neu', c); links.append(c); }; if (nachMaerchen) for (const [m, l] of MAERCHEN) { const n = l.filter(k => hat(k.id)).length; el('h3', 'mtitel' + (n === l.length ? ' ganz' : ''), `${m} <small>${n} von ${l.length}${n === l.length ? ' ✓' : ''}</small>`, links); l.forEach(zeige); } else NACH_STUFE.forEach(zeige); links.scrollTop = oben;
    const k = K[an], im = stand.deck.includes(an); rechts.replaceChildren(); rechts.append(bild(an)); rechts.insertAdjacentHTML('beforeend', steckbrief(an) + `<p class="spruchlein">${k.spruch}</p><p class="aus">Aus: ${k.maerchen}</p>`); const t = knopf(im ? 'Aus dem Deck nehmen' : stand.deck.length >= DECK ? 'Das Deck ist voll' : 'Ins Deck legen', im ? '' : 'haupt', () => { stand.deck = im ? stand.deck.filter(x => x !== an) : [...stand.deck, an]; sichern(); malen(); }, rechts); t.disabled = !im && stand.deck.length >= DECK; t.dataset.deck = '';
  }; malen();
}

// ---------- Sammelspruch ----------
function spruchSeite() {
  const { k, zu } = kasten('sprueche'), w = spruch(); k.innerHTML = `<h2>Dein Sammelspruch</h2><p>${TEXTE.spruch}</p><div class="spruch">${w.map(x => `<div><b>${BILDER[WOERTER.indexOf(x)]}</b>${x}</div>`).join('')}</div><h3>Einen Spruch eingeben</h3>`; const z = el('div', 'eingabe sieben', '', k), f = [1, 2, 3, 4, 5, 6, 7].map(i => { const e = el('input', '', '', z); e.placeholder = `${i}. Wort`; e.autocomplete = 'off'; e.spellcheck = false; e.setAttribute('aria-label', `${i}. Wort`); return e; }), m = el('p', 'fehler', '', k); m.setAttribute('aria-live', 'polite'); const r = el('div', 'knoepfe', '', k);
  knopf('Spruch sprechen', 'haupt', () => { if (spruchLaden(f.map(x => x.value))) { zu(); start(); } else m.textContent = TEXTE.spruchFalsch; }, r); knopf('Zurück', '', zu, r);
}

// ---------- Startseite ----------
function start() {
  leeren(); tisch.packBuehne(false); tisch.groesse(40, 40); tisch.r.domElement.onpointerdown = null; const s = el('main', 'startseite', '', ebene), t = el('header', 'titel', `<h1>${TEXTE.titel}</h1><p>${TEXTE.einladung}</p>`, s), l = el('div', 'gegnerliste', '', s);
  if (!PROBE) { const z = knopf(ZEICHEN.buch + 'Zurück ins Märchenbuch', 'klein zurueck', () => { try { sessionStorage.setItem('maerchen.weiter', String(platz)); } catch { /* dann eben über die Startseite */ } location.href = './index.html'; }, s); s.prepend(z); }
  const voll = stand.deck.length === DECK;
  GEGNER.forEach((g, i) => { const auf = offen(i, 0), c = el('section', 'gegner papier' + (auf ? '' : ' zu'), '', l); c.append(bild(g.figur)); c.insertAdjacentHTML('beforeend', `<div class="gtext"><h2>${g.name}</h2><p>${auf ? g.sagt : `Gewinne zuerst gegen ${wen(GEGNER[i - 1].name)}.`}</p></div>`); const r = el('div', 'grade', '', c); GRADE.forEach((q, n) => { const geschafft = stand.siege[i] > n, b = knopf(`${geschafft ? '⭐' : offen(i, n) ? '' : '🔒'} ${q.name}`, offen(i, n) && !geschafft ? 'haupt' : '', () => vorher(i, n), r); b.disabled = !offen(i, n) || !voll; b.dataset.spiel = `${i}${n}`; }); });
  const f = el('nav', 'startleiste', '', s); knopf(`📖 Wunderbücher <b class="punkt">${stand.packs}</b>`, stand.packs ? 'gold' : '', paeckchen, f).dataset.packs = ''; knopf(`🎴 Sammlung und Deck <small>${stand.karten.length}/${KARTEN.length}</small>`, '', sammlung, f).dataset.sammlung = ''; knopf('❓ Regeln', '', () => void regelnZeigen(), f); knopf(ZEICHEN.schluessel + 'Sammelspruch', '', spruchSeite, f); if (PROBE) knopf('Zum Testen: alle Karten', 'klein', () => { alleKarten(); start(); }, f).dataset.alle = ''; if (!voll) el('p', 'hinweis', `Dein Deck braucht ${DECK} Karten.`, s); void t;
}
function vorher(g: number, grad: number) { const x = GEGNER[g], { k, zu } = kasten('gross'); k.append(bild(x.figur)); el('div', 'steck', `<h2>${x.name}</h2><p>${x.sagt}</p><p><b>${GRADE[grad].name}:</b> ${GRADE[grad].text}</p><p><b>Tipp:</b> ${x.tipp}</p>`, k); const r = el('div', 'knoepfe', '', k); knopf('Los geht es', 'haupt', () => { zu(); void partie(g, grad); }, r).dataset.los = ''; knopf('Zurück', '', zu, r); }

/** Erst das Schloss, dann das Zauberwort. Beides merkt sich die Sammlung. */
function schranke() {
  if (PROBE || stand.frei) return start(); leeren(); const { k } = kasten(), schloss = !!platzLesen(platz)?.fertig.includes('schloss'); k.innerHTML = `<h1>${TEXTE.titel}</h1>`; const r = () => el('div', 'knoepfe', '', k), zurueck = (e: HTMLElement) => { knopf(ZEICHEN.buch + 'Zum Märchenbuch', schloss ? '' : 'haupt', () => { location.href = './index.html'; }, e); knopf(ZEICHEN.schluessel + 'Sammelspruch', '', spruchSeite, e); };
  if (!schloss) { el('p', '', TEXTE.gesperrtSchloss, k); zurueck(r()); return; } if (!ZAUBERWORT) { stand.frei = true; sichern(); return start(); }
  el('p', '', TEXTE.gesperrtWort, k); const e = el('input', 'wortfeld', '', k); e.placeholder = 'Zauberwort'; e.autocomplete = 'off'; e.spellcheck = false; e.setAttribute('aria-label', 'Zauberwort'); const m = el('p', 'fehler', '', k); m.setAttribute('aria-live', 'polite'); const p = r(), los = () => { if (wortNormal(e.value) === wortNormal(ZAUBERWORT)) { stand.frei = true; sichern(); start(); } else m.textContent = TEXTE.wortFalsch; }; knopf('Öffnen', 'haupt', los, p); e.addEventListener('keydown', x => { if (x.key === 'Enter') los(); }); zurueck(p);
}

async function los() {
  ebene = el('div', 'ebene', '', wurzel); el('div', 'drehen', 'Drehe dein iPad ins Querformat.<br>Dann passt der ganze Tisch aufs Bild.', wurzel); const l = el('div', 'laden kartenladen', `<h1>${TEXTE.titel}</h1><p>Die Figuren ziehen ihre Kostüme an …</p><div class="balken"><i></i></div>`, wurzel), b = l.querySelector('i') as HTMLElement;
  const leinwand = document.getElementById('bild') as HTMLCanvasElement; let r: THREE.WebGLRenderer; try { r = new THREE.WebGLRenderer({ canvas: leinwand, antialias: devicePixelRatio < 2, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch { l.innerHTML = '<p>Dieses Gerät kann keine 3D-Bilder zeigen. Der Märchenwettstreit braucht sie leider.</p>'; return; }
  r.setPixelRatio(Math.min(devicePixelRatio, 1.6)); document.body.classList.toggle('ruhig', einstellungen.ruhig); const basis = import.meta.env.BASE_URL; await Promise.all([figurenLaden(basis), tiereLaden(basis), ...['700 34px Andika', '400 20px Andika', '700 40px Almendra'].map(f => document.fonts.load(f).catch(() => []))]); b.style.width = '35%';
  tisch = new Tisch(r); tisch.ruhig = einstellungen.ruhig; bilder = await tisch.portraets(v => { b.style.width = `${35 + v * 65}%`; }); if (new URLSearchParams(location.search).has('pruefung')) Object.assign(window, { tisch, stand }); schranke(); l.remove();
}
void los().catch(e => { console.error(e); const l = document.querySelector('.kartenladen'); if (l) l.innerHTML = '<p>Das Kartenspiel klemmt. Bitte lade die Seite neu.</p>'; });
