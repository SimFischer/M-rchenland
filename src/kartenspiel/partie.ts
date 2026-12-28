// Eine Partie von der ersten Karte bis zum Fest: Handkarten, Zahlen, Fragen, Auswertung Seite für Seite.
import { einstellungen } from '../kern/spielstand';
import { el, fett, knopf } from '../ui/ui';
import { ENDPREIS, FRAGEN, GEGNER, GRADE, K, MAERCHENFRAGEN, MERKMALE, SEITEN, SELTEN, TEXTE, type Merkmal } from './karten';
import { aussuchen, bild, buchInhalt, fragen, karte, kasten, leeren, merkmalText, spiel, steckbrief, stufenText, warte, wege, wissensfrage, zahlwort } from './oberflaeche';
import { bund, bundFrage, bundLohn, computerZug, FRAGEBONUS, kannLegen, KOENNEN, KOMBO, komboMerkmale, kraefte, legen, neu, platzFrei, RUNDEN, summen, weiter, WISSEN, type Stand } from './regeln';
import { belohnen, hat, offen, sichern, stand, type Lohn } from './sammlung';
import { MERKMALZEICHEN, WAPPEN, Z } from './zeichen';

const gestellt = new Set<string>();
export function regelnZeigen() { return new Promise<void>(ok => { const { k, zu } = kasten('regeln'); k.innerHTML = `<h2>So geht es</h2><ul>${TEXTE.regeln.map((r: string) => `<li>${fett(r)}</li>`).join('')}</ul>`; const b = knopf('Verstanden', 'haupt', () => { zu(); ok(); }, el('div', 'knoepfe', '', k)); b.dataset.weiter = ''; }); }

export async function partie(g: number, grad: number) {
  const tisch = spiel.tisch, ebene = spiel.ebene; leeren(); tisch.buehne('tisch'); tisch.leeren(); const gegner = GEGNER[g], st: Stand = neu(stand.deck, grad === 2 ? gegner.meister : gegner.deck), koennen = KOENNEN[g][grad], zeigen = grad === 0, ichW = WAPPEN.du, erW = WAPPEN[gegner.id]; tisch.gegner(erW);
  let frage = false, gewaehlt = 0, dran = false, weg = false, antwort: ((z: [number, number]) => void) | null = null;
  const kopf = el('div', 'spielkopf', '', ebene), rueck = knopf(Z.zu, 'rund', () => { const { k, zu } = kasten(); k.innerHTML = '<h2>Partie beenden?</h2><p>Für eine abgebrochene Partie gibt es kein Wunderbuch.</p>'; const r = el('div', 'knoepfe', '', k); knopf('Weiterspielen', 'haupt', zu, r); knopf('Beenden', '', () => { weg = true; zu(); tisch.leeren(); wege.start(); }, r); }, kopf); rueck.setAttribute('aria-label', 'Partie beenden');
  const wer = el('div', 'gegenueber', '', kopf); wer.append(bild(gegner.figur)); wer.insertAdjacentHTML('beforeend', `<span class="wimpel er">${erW}<b>${gegner.name}</b><small>${GRADE[grad].name}</small></span>`); const siegel = el('div', 'siegel', '', kopf);
  const fk = knopf('', 'gold zauber', () => void (async () => { if (!dran || frage) return; frage = true; fk.disabled = true; const f = aussuchen(FRAGEN, gestellt); if (await wissensfrage(`Zauberfrage: ${f.thema}`, f, `Deine nächste Karte bekommt +${FRAGEBONUS}.`)) st.s[0].naechste += FRAGEBONUS; if (!weg) malen(); })(), kopf); fk.dataset.zauberfrage = '';
  const schilder = SEITEN.map((n, i) => { const b = knopf(`<small>${n}</small><span class="stand"><span class="du">${ichW}Du <b>0</b></span><span class="er"><b>0</b> ${gegner.kurz}${erW}</span></span>`, 'seitenschild', () => setzen(i), ebene); b.dataset.seite = String(i); return b; }), marken = new Map<number, HTMLElement>(), leiste = el('div', 'handleiste', '', ebene), info = el('div', 'karteninfo papier', '', ebene), hand = el('div', 'hand', '', leiste); info.hidden = true; const ansage = el('div', 'ansage', '', ebene); ansage.setAttribute('aria-live', 'polite');
  const setzen = (i: number) => { if (dran && gewaehlt && platzFrei(st, 0, i)) antwort?.([gewaehlt, i]); };
  const lage = () => { SEITEN.forEach((_, i) => { const p = tisch.seitenMitte(i); schilder[i].style.transform = `translate(-50%,-50%) translate(${p.x}px,${p.y}px)`; }); for (const [nr, e] of marken) { const p = tisch.kartenPunkt(nr); if (p) e.style.transform = `translate(-50%,-50%) translate(${p.x}px,${p.y}px)`; } }; tisch.beiBild = lage;
  let alt = new Map<number, number>();
  function zahlen() {
    const m = kraefte(st), s = summen(st, m); s.forEach(([a, b], i) => { const e = schilder[i], vorn = a + b === 0 ? null : a >= b ? 0 : 1; e.querySelector('.du b')!.textContent = String(a); e.querySelector('.er b')!.textContent = String(b); e.classList.toggle('vorn', vorn === 0); e.classList.toggle('hinten', vorn === 1); e.setAttribute('aria-label', `${SEITEN[i]}: du ${a}, ${gegner.name} ${b}`); tisch.fuehrung(i, vorn); });
    for (const [w, x] of st.s.entries()) for (const l of x.tisch) for (const c of l) { const v = m.get(c.nr)!; let e = marken.get(c.nr); if (!e) { e = el('div', 'marke ' + (w ? 'er' : 'du'), '<b></b>', ebene); marken.set(c.nr, e); } const v0 = alt.get(c.nr); if (v0 !== undefined && v0 !== v) { e.classList.remove('mehr', 'weniger'); void e.offsetWidth; e.classList.add(v > v0 ? 'mehr' : 'weniger'); } e.firstElementChild!.textContent = String(v); }
    alt = m; lage();
  }
  function malen() {
    const gelegt = Math.min(RUNDEN, st.runde - (st.dran === 0 ? 1 : 0)), rest = st.ende ? 0 : RUNDEN - gelegt; siegel.innerHTML = `<span class="siegelreihe" aria-hidden="true">${Array.from({ length: RUNDEN }, (_, i) => `<i class="${i < rest ? '' : 'aus'}">${ichW}</i>`).join('')}</span><b>${rest > 1 ? `Noch ${zahlwort(rest)} Karten` : rest ? 'Deine letzte Karte!' : 'Alle Karten liegen'}</b>`; siegel.classList.toggle('letzte', rest === 1 && dran);
    hand.replaceChildren(); const n = st.s[0].hand.length; hand.style.setProperty('--n', String(n));
    for (const h of st.s[0].hand) { const c = karte(h.id, { merkmale: zeigen, klasse: h.nr === gewaehlt ? 'an' : '', tun: () => { gewaehlt = gewaehlt === h.nr ? 0 : h.nr; malen(); } }); c.setAttribute('aria-pressed', String(h.nr === gewaehlt)); hand.append(c); }
    leiste.classList.toggle('wartet', !dran); fk.disabled = frage || !dran; fk.innerHTML = Z.funkeln + (st.s[0].naechste && dran ? `Nächste Karte +${st.s[0].naechste}` : frage ? 'Schon gefragt' : 'Zauberfrage');
    const c = st.s[0].hand.find(h => h.nr === gewaehlt), ziele = c && dran ? [0, 1, 2].filter(i => platzFrei(st, 0, i)) : null; info.hidden = !c; if (c) info.innerHTML = `<b>${K[c.id].name}</b><span>${K[c.id].regel}</span>${zeigen ? `<span class="mm">${Z.buch}${K[c.id].maerchen}</span>${merkmalText(K[c.id].merkmale, true)}` : ''}`; tisch.hervorheben(ziele);
    schilder.forEach((b, i) => { b.disabled = !ziele?.includes(i); b.classList.toggle('ziel', !!ziele?.includes(i)); b.querySelector('.vorschau')?.remove(); if (c && ziele?.includes(i)) { const t: Stand = JSON.parse(JSON.stringify(st)); legen(t, c.nr, i); const [x, y] = summen(t)[i]; el('em', 'vorschau', `dann ${x} : ${y}`, b); } });
  }
  /** Beim Auswerten überspringt ein Tipp die Pause. */
  let schneller: (() => void) | null = null; const pause = (s: number) => new Promise<void>(ok => { const t = setTimeout(() => { schneller = null; ok(); }, (einstellungen.ruhig ? .6 : 1) * s * 1000); schneller = () => { clearTimeout(t); schneller = null; ok(); }; });
  const tipp = (e: PointerEvent) => { if (schneller) return schneller(); if (tisch.szeneLaeuft) { tisch.eilig = true; return; } if (st.ende) return; const t = tisch.treffer(e.clientX, e.clientY); if (gewaehlt && dran && t.seite !== undefined) return setzen(t.seite); if (t.nr !== undefined) { const id = tisch.idVon(t.nr); if (id) { const { k, zu } = kasten('gross'); k.append(karte(id, { kraft: kraefte(st).get(t.nr), merkmale: zeigen })); el('div', 'steck', steckbrief(id, zeigen) + `<p class="spruchlein">${K[id].spruch}</p>`, k); knopf('Zurück', 'haupt', zu, k); } } };
  const leinwand = tisch.r.domElement; leinwand.onpointerdown = tipp;
  const groesse = () => { tisch.groesse(innerHeight < 640 ? 62 : 150, leiste.getBoundingClientRect().height + (innerHeight < 640 ? 52 : 86)); lage(); }; const sagen = (t: string) => { ansage.textContent = t; ansage.classList.remove('an'); void ansage.offsetWidth; ansage.classList.add('an'); };

  async function komboFrage(w: number, s: number, m: Merkmal[]) {
    st.s[w].geprueft[s] = true;
    if (w) { if (grad > 0) { st.s[1].kombo[s] = KOMBO; sagen(`${gegner.name} hat eine Merkmal-Kombo: ${MERKMALE[m[0]].name}, +${KOMBO}`); await warte(1.4); } }
    else { const namen = st.s[0].tisch[s].map(c => K[c.id].name), alle = Object.keys(MERKMALE) as Merkmal[]; if (await fragen('Merkmal-Kombo!', `Welches Märchenmerkmal haben <b>${namen[0]}</b>, <b>${namen[1]}</b> und <b>${namen[2]}</b> gemeinsam?`, alle.map(x => [x, MERKMALZEICHEN[x] + MERKMALE[x].name]), a => { const x = a as Merkmal, ok = m.includes(x); return { ok, grund: ok ? `Alle drei gehören zu „${MERKMALE[x].name}“.` : `Gemeinsam ist ihnen „${m.map(y => MERKMALE[y].name).join('“ und „')}“.` }; }, `Diese Seite bekommt +${KOMBO}.`)) { st.s[0].kombo[s] = KOMBO; tisch.funken(tisch.platzVon(0, s, 1), '#ffd75a', 60, 'auf', 1.9); } }
    zahlen();
  }
  async function maerchenFrage(w: number, f: NonNullable<ReturnType<typeof bundFrage>>) {
    const l = MAERCHENFRAGEN[f.maerchen]?.[f.stufe === 1 ? 'leicht' : 'schwer'], funkeln = () => st.s[w].tisch[f.seite].forEach((c, j) => { if (K[c.id].maerchen === f.maerchen) tisch.funken(tisch.platzVon(w, f.seite, j), '#ffd75a', 30, 'auf', .5); }); let gut = false;
    if (w) gut = Math.random() < WISSEN[grad]; else if (l?.length) gut = await wissensfrage(`Märchenfrage: ${f.maerchen}`, aussuchen(l, gestellt), `Deine ${zahlwort(f.stufe + 1)} Karten aus diesem Märchen bekommen je +1.`, ' Dein Märchen-Bund bleibt trotzdem bestehen.');
    bundLohn(st, w, f, gut); if (weg || !gut) return; funkeln(); if (w) { sagen(`${gegner.name} kennt sein Märchen: je +1`); await warte(1.2); } zahlen();
  }
  async function ausfuehren(nr: number, seite: number) {
    const w = st.dran, e = legen(st, nr, seite)!; gewaehlt = 0; dran = false; malen(); const i = st.s[w].tisch[seite].length - 1; await tisch.legen(e.gelegt.nr, e.gelegt.id, w, seite, i, !w && stand.gold.includes(e.gelegt.id)); if (weg) return; zahlen(); await tisch.auftritt(e.gelegt.nr); if (weg) return;
    if (bund(e.gelegt, st.s[w].tisch[seite])) { st.s[w].tisch[seite].forEach((c, j) => { if (K[c.id].maerchen === K[e.gelegt.id].maerchen) tisch.funken(tisch.platzVon(w, seite, j), '#ffd75a', 26); }); sagen(`${w ? `${gegner.name} hat einen ` : ''}Märchen-Bund: ${K[e.gelegt.id].maerchen}!`); await warte(.8); } await tisch.verwandeln(st); if (weg) return;
    if (e.zweite) { sagen('„Ick bün all hier!“'); await tisch.legen(e.zweite.g.nr, 'igel', w, e.zweite.seite, st.s[w].tisch[e.zweite.seite].length - 1); if (weg) return; zahlen(); }
    if (e.gezogen && !w) sagen(e.gezogen === 1 ? 'Du ziehst eine Karte.' : `Du ziehst ${zahlwort(e.gezogen)} Karten.`); await tisch.wirkung(e.gelegt.id, w, seite, e.gelegt.nr); if (weg) return; malen();
    // Höchstens eine Frage je Zug. Eine zweite wartet bis zum nächsten Zug, nur nach der letzten Karte kommt sie gleich.
    let gefragt = false; const darf = () => w === 1 || !gefragt || st.runde === RUNDEN;
    for (let s = 0; s < 3; s++) { const m = komboMerkmale(st, w, s); if (!m.length || !darf()) continue; gefragt = true; await komboFrage(w, s, m); if (weg) return; }
    for (let f = bundFrage(st, w); f && darf(); f = bundFrage(st, w)) { gefragt = true; await maerchenFrage(w, f); if (weg) return; }
  }
  leiste.append(info); malen(); zahlen(); groesse(); addEventListener('resize', groesse); await warte(.3);
  if (!stand.erklaert) { stand.erklaert = true; sichern(); await regelnZeigen(); }
  while (!st.ende && !weg) {
    if (kannLegen(st)) {
      if (st.dran === 0) { dran = true; if (st.runde === 1) sagen('Wähle eine Karte.'); if (st.runde === RUNDEN) sagen('Deine letzte Karte! Welche Seite brauchst du noch?'); malen(); const [nr, s] = await new Promise<[number, number]>(ok => { antwort = ok; }); antwort = null; await ausfuehren(nr, s); }
      else { await warte(.7); if (weg) break; const z = computerZug(st, koennen); if (z) await ausfuehren(z.nr, z.seite); }
    }
    if (weg) break; weiter(st); if (st.dran === 0) { await tisch.verwandeln(st); if (weg) break; zahlen(); }
  }
  if (weg) { removeEventListener('resize', groesse); leinwand.onpointerdown = null; return; }
  // Auswertung: Das Buch zeigt eine Seite nach der anderen.
  dran = false; malen(); ebene.classList.add('wertung'); const s = summen(st), meine = [0, 1, 2].filter(i => s[i][0] >= s[i][1]), sieg = meine.length >= 2, urteil = el('div', 'urteil', '', ebene); urteil.setAttribute('aria-live', 'polite');
  urteil.innerHTML = '<b>Alle Karten liegen.</b><span>Nun entscheidet das Märchenbuch.</span>'; await pause(2); if (weg) return;
  for (const i of [0, 1, 2]) {
    const ich = meine.includes(i), [a, b] = s[i]; tisch.hervorheben([i]); tisch.blick(i); schilder.forEach((x, j) => x.classList.toggle('jetzt', j === i)); urteil.className = 'urteil'; urteil.innerHTML = `<b>${SEITEN[i]}</b><span class="zahlen"><i class="du">${ichW}Du ${a}</i><i class="er">${b} ${gegner.kurz}${erW}</i></span>`; await pause(1.3); if (weg) return;
    urteil.classList.add(ich ? 'du' : 'er'); el('span', '', a === b ? 'Gleichstand! Dann gehört die Seite dir.' : ich ? 'Diese Seite gehört dir!' : `${gegner.name} gewinnt diese Seite.`, urteil); schilder[i].classList.add(ich ? 'mein' : 'sein'); tisch.jubeln(ich ? 0 : 1, [i]); tisch.funken(tisch.platzVon(ich ? 0 : 1, i, 1), ich ? '#8fd0ff' : '#ffb27a', 60, 'auf', 1.8); await pause(2.1); if (weg) return;
  }
  tisch.blick(null); removeEventListener('resize', groesse); leinwand.onpointerdown = null; ende(g, grad, sieg, meine, s, belohnen(g, grad, sieg));
}

/** Nach dem Sieg feiern die eigenen Figuren vor dem Schloss. Nach einer Niederlage sitzen alle am Feuer. */
export function ende(g: number, grad: number, sieg: boolean, meine: number[], s: [number, number][], lohn: Lohn) {
  const tisch = spiel.tisch, gegner = GEGNER[g]; leeren(); tisch.leeren(); spiel.ebene.classList.remove('wertung'); tisch.buehne('fest'); tisch.fest(sieg, stand.deck, gegner.figur); const o = el('main', 'festseite ' + (sieg ? 'sieg' : 'trost'), '', spiel.ebene), gr = () => tisch.groesse(o.querySelector<HTMLElement>('.festkopf')!.offsetHeight + 24, o.querySelector<HTMLElement>('.festfuss')!.offsetHeight + 20);
  el('header', 'festkopf', `<h2 class="band">${sieg ? TEXTE.sieg : TEXTE.niederlage}</h2><div class="ergebnis">${SEITEN.map((x, i) => { const ich = meine.includes(i); return `<div class="${ich ? 'du' : 'er'}">${ich ? WAPPEN.du : WAPPEN[gegner.id]}<small>${x}</small><b>${s[i][0]} : ${s[i][1]}</b><span>${ich ? 'deine Seite' : gegner.name}</span></div>`; }).join('')}</div>`, o);
  const fuss = el('footer', 'festfuss', '', o), naechster = lohn.erster && grad >= 1 && GEGNER[g + 1] && offen(g + 1, 0) && stand.siege[g + 1] === 0 && grad === 1 ? GEGNER[g + 1] : null, zeilen: string[] = [];
  if (lohn.neu) zeilen.push(`<p class="neuigkeit">${stufenText(lohn.neu, `Ab jetzt kannst du ${SELTEN[lohn.neu].name.toLowerCase()}e Karten finden!`)}</p>`);
  if (naechster) zeilen.push(`<p class="neuigkeit">${WAPPEN[naechster.id]}Die Dornen weichen: ${naechster.name} nimmt deine Herausforderung an.</p>`);
  if (lohn.preis) zeilen.push(`<p class="neuigkeit">${stufenText('legendaer', `Der letzte Preis gehört dir: die Karte „${K[ENDPREIS].name}“!`)}</p>`);
  if (!sieg) { const h = gegner.hilfe.find(x => hat(x.id) && !stand.deck.includes(x.id)) ?? gegner.hilfe.find(x => stand.deck.includes(x.id)); zeilen.push(`<p>${TEXTE.trost}</p><p class="rat">${Z.idee}<span><b>Tipp:</b> ${h ? h.text + (stand.deck.includes(h.id) ? '' : ' Die Karte liegt schon in deiner Sammlung.') : gegner.tipp}</span></p>`); }
  fuss.innerHTML = zeilen.join('') + buchInhalt(lohn.buch); const r = el('div', 'knoepfe', '', fuss); knopf(Z.buch + 'Wunderbuch rufen', 'haupt', wege.buecher, r).dataset.packs = ''; if (!sieg) knopf(Z.karten + 'Deck ändern', '', () => { tisch.buehne('start'); wege.sammlung(); }, r); knopf('Noch einmal', '', () => void partie(g, grad), r); knopf('Zur Startseite', '', wege.start, r);
  gr(); addEventListener('resize', gr); tisch.beiBild = () => { if (!o.isConnected) removeEventListener('resize', gr); };
}
