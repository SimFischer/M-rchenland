// Der Märchenwettstreit: Startseite, Sammelspruch und Laden. Partie: partie.ts, Wunderbücher: buecher.ts, Sammlung: album.ts, Regeln: regeln.ts, Bild: tisch.ts, Texte: inhalte/kartenspiel.yaml
import * as THREE from 'three';
import './kartenspiel.css';
import { BILDER, WOERTER, wortNormal } from '../kern/code';
import { einstellungen, platzLesen } from '../kern/spielstand';
import { el, knopf, wurzel } from '../ui/ui';
import { figurenLaden } from '../welt/modellfigur';
import { tiereLaden } from '../welt/tiere';
import { sammlung } from './album';
import { buecher } from './buecher';
import { DECK, GEGNER, GRADE, KARTEN, TEXTE, ZAUBERWORT } from './karten';
import { buchInhalt, ganzeFigur, kasten, leeren, spiel, wege, wen } from './oberflaeche';
import { ende, partie, regelnZeigen } from './partie';
import { alleKarten, offen, platz, sichern, spruch, spruchLaden, stand } from './sammlung';
import { Tisch } from './tisch';
import { DORNEN, WAPPEN, Z } from './zeichen';

/** Probefassung zum Ausprobieren, ohne Schloss und Zauberwort. */
const PROBE = import.meta.env.VITE_PROBE === '1' || new URLSearchParams(location.search).has('probe');

// ---------- Sammelspruch ----------
function spruchSeite() {
  const { k, zu } = kasten('sprueche'), w = spruch(); k.innerHTML = `<h2>Dein Sammelspruch</h2><p>${TEXTE.spruch}</p><div class="spruch">${w.map(x => `<div><b>${BILDER[WOERTER.indexOf(x)]}</b>${x}</div>`).join('')}</div><h3>Einen Spruch eingeben</h3>`; const z = el('div', 'eingabe sieben', '', k), f = [1, 2, 3, 4, 5, 6, 7].map(i => { const e = el('input', '', '', z); e.placeholder = `${i}. Wort`; e.autocomplete = 'off'; e.spellcheck = false; e.setAttribute('aria-label', `${i}. Wort`); return e; }), m = el('p', 'fehler', '', k); m.setAttribute('aria-live', 'polite'); const r = el('div', 'knoepfe', '', k);
  knopf('Spruch sprechen', 'haupt', () => { if (spruchLaden(f.map(x => x.value))) { zu(); start(); } else m.textContent = TEXTE.spruchFalsch; }, r); knopf('Zurück', '', zu, r);
}

// ---------- Startseite ----------
function start() {
  const tisch = spiel.tisch; leeren(); tisch.buehne('start'); tisch.groesse(0, 0); tisch.r.domElement.onpointerdown = null; const s = el('main', 'startseite', '', spiel.ebene); el('header', 'titel', `<h1>${TEXTE.titel}</h1><p>${TEXTE.einladung}</p>`, s); const l = el('div', 'gegnerliste', '', s);
  const gr = () => { if (s.isConnected) tisch.groesse(0, 0); else removeEventListener('resize', gr); }; addEventListener('resize', gr);
  if (!PROBE) { const z = knopf(Z.buch + 'Zurück ins Märchenbuch', 'klein zurueck', () => { try { sessionStorage.setItem('maerchen.weiter', String(platz)); } catch { /* dann eben über die Startseite */ } location.href = './index.html'; }, s); s.prepend(z); }
  const voll = stand.deck.length === DECK;
  GEGNER.forEach((g, i) => {
    const auf = offen(i, 0), frisch = auf && i > (stand.enthuellt ?? 0), c = el('section', 'gegner' + (auf ? '' : ' zu') + (frisch ? ' frisch' : ''), '', l), b = el('div', 'bogen', '', c); b.append(ganzeFigur(g.figur)); if (!auf || frisch) b.insertAdjacentHTML('beforeend', DORNEN);
    c.insertAdjacentHTML('beforeend', `<h2 class="band er">${auf ? WAPPEN[g.id] : Z.schloss}${g.name}</h2>${auf ? '' : `<p class="zettel">Gewinne zuerst gegen ${wen(GEGNER[i - 1].name)} als ${GRADE[1].name}.</p>`}`); if (!auf) return;
    const r = el('div', 'grade', '', c); GRADE.forEach((q, n) => { const da = offen(i, n), geschafft = stand.siege[i] > n, x = knopf(`<span class="sterne">${geschafft ? Z.krone : da ? Z.stern : Z.schloss}</span>${q.name}`, geschafft ? 'geschafft' : da ? 'haupt' : '', () => vorher(i, n), r); x.disabled = !da || !voll; x.dataset.spiel = `${i}${n}`; x.setAttribute('aria-label', `${g.name}, ${q.name}${geschafft ? ', geschafft' : da ? '' : ', noch verschlossen'}`); });
  });
  stand.enthuellt = GEGNER.reduce((n, _, i) => (offen(i, 0) ? i : n), 0); sichern();
  const f = el('nav', 'startleiste', '', s), schild = (zeichen: string, text: string, tun: () => void, klasse = '') => knopf(`<span class="medaillon">${zeichen}</span><span class="holz">${text}</span>`, 'wegweiser ' + klasse, tun, f), n = stand.buecher.length;
  schild(Z.buch + (n ? `<b class="punkt">${n}</b>` : ''), 'Wunderbücher', buecher, n ? 'lockt' : '').dataset.packs = ''; schild(Z.karten, `Karten und Deck <small>${stand.karten.length} von ${KARTEN.length}</small>`, sammlung).dataset.sammlung = ''; schild(Z.frage, 'Regeln', () => void regelnZeigen()); schild(Z.schluessel, 'Sammelspruch', spruchSeite); if (PROBE) knopf('Zum Testen: alles', 'klein testen', () => { alleKarten(); start(); }, s).dataset.alle = '';
  if (!voll) el('p', 'zettel hinweis', `Dein Deck braucht ${DECK} Karten. Öffne „Karten und Deck“.`, s);
}
function vorher(g: number, grad: number) { const x = GEGNER[g], { k, zu } = kasten('gross vorher'); const b = el('div', 'bogen', '', k); b.append(ganzeFigur(x.figur)); el('div', 'steck', `<h2>${x.name}</h2><p class="spruchlein">${x.sagt}</p><p><b>${GRADE[grad].name}:</b> ${GRADE[grad].text}</p><p><b>Tipp:</b> ${x.tipp}</p><p class="preis"><b>Das kannst du gewinnen:</b></p>${buchInhalt(g * 3 + grad)}${g === GEGNER.length - 1 && grad === 2 && stand.siege[g] < 3 ? `<p class="letzterpreis">${Z.krone}<span>Dazu wartet eine Karte, die es nur hier gibt.</span></p>` : ''}`, k); const r = el('div', 'knoepfe', '', k); knopf('Los geht es', 'haupt', () => { zu(); void partie(g, grad); }, r).dataset.los = ''; knopf('Zurück', '', zu, r); }

/** Erst das Schloss, dann das Zauberwort. Beides merkt sich die Sammlung. */
function schranke() {
  if (PROBE || stand.frei) return start(); leeren(); const { k } = kasten(), schloss = !!platzLesen(platz)?.fertig.includes('schloss'); k.innerHTML = `<h1>${TEXTE.titel}</h1>`; const r = () => el('div', 'knoepfe', '', k), zurueck = (e: HTMLElement) => { knopf(Z.buch + 'Zum Märchenbuch', schloss ? '' : 'haupt', () => { location.href = './index.html'; }, e); knopf(Z.schluessel + 'Sammelspruch', '', spruchSeite, e); };
  if (!schloss) { el('p', '', TEXTE.gesperrtSchloss, k); zurueck(r()); return; } if (!ZAUBERWORT) { stand.frei = true; sichern(); return start(); }
  el('p', '', TEXTE.gesperrtWort, k); const e = el('input', 'wortfeld', '', k); e.placeholder = 'Zauberwort'; e.autocomplete = 'off'; e.spellcheck = false; e.setAttribute('aria-label', 'Zauberwort'); const m = el('p', 'fehler', '', k); m.setAttribute('aria-live', 'polite'); const p = r(), los = () => { if (wortNormal(e.value) === wortNormal(ZAUBERWORT)) { stand.frei = true; sichern(); start(); } else m.textContent = TEXTE.wortFalsch; }; knopf('Öffnen', 'haupt', los, p); e.addEventListener('keydown', x => { if (x.key === 'Enter') los(); }); zurueck(p);
}

async function los() {
  spiel.ebene = el('div', 'ebene', '', wurzel); el('div', 'drehen', 'Drehe dein iPad ins Querformat.<br>Dann passt der ganze Tisch aufs Bild.', wurzel); const l = el('div', 'laden kartenladen', `<h1>${TEXTE.titel}</h1><p>Die Figuren ziehen ihre Kostüme an …</p><div class="balken"><i></i></div>`, wurzel), b = l.querySelector('i') as HTMLElement;
  const leinwand = document.getElementById('bild') as HTMLCanvasElement; let r: THREE.WebGLRenderer; try { r = new THREE.WebGLRenderer({ canvas: leinwand, antialias: devicePixelRatio < 2, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch { l.innerHTML = '<p>Dieses Gerät kann keine 3D-Bilder zeigen. Der Märchenwettstreit braucht sie leider.</p>'; return; }
  r.setPixelRatio(Math.min(devicePixelRatio, 1.6)); document.body.classList.toggle('ruhig', einstellungen.ruhig); const basis = import.meta.env.BASE_URL; await Promise.all([figurenLaden(basis), tiereLaden(basis), ...['700 34px Andika', '400 20px Andika', '700 40px Almendra'].map(f => document.fonts.load(f).catch(() => []))]); b.style.width = '35%';
  const tisch = spiel.tisch = new Tisch(r); tisch.ruhig = einstellungen.ruhig; spiel.bilder = await tisch.portraets(v => { b.style.width = `${35 + v * 65}%`; }); if (new URLSearchParams(location.search).has('pruefung')) Object.assign(window, { tisch, stand, ende }); spiel.gross = {}; for (const g of GEGNER) spiel.gross[g.figur] = tisch.freigestellt(g.figur); Object.assign(wege, { start, sammlung, buecher }); schranke(); l.remove();
}
void los().catch(e => { console.error(e); const l = document.querySelector('.kartenladen'); if (l) l.innerHTML = '<p>Das Kartenspiel klemmt. Bitte lade die Seite neu.</p>'; });
