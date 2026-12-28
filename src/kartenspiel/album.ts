// Sammlung und Deck: alle Karten, was zusammenpasst, was im Deck steckt und Ideen für ein neues Deck.
import { el, knopf } from '../ui/ui';
import { grund, ideen, ueberblick, type Grund } from './deck';
import { DECK, ENDPREIS, GEGNER, GRADE, K, KARTEN, MAERCHEN, MERKMALE, NACH_STUFE, SELTEN, type Karte, type Merkmal } from './karten';
import { bild, karte, kasten, leeren, spiel, steckbrief, wege } from './oberflaeche';
import { fundort, hat, sichern, stand } from './sammlung';
import { TON } from './tisch';
import { MERKMALZEICHEN, STUFENZEICHEN, Z } from './zeichen';

const GRUND: Record<Grund, [string, string]> = { maerchen: ['gleiches Märchen', Z.buch], hilft: ['helfen einander', Z.rose], merkmal: ['gleiches Merkmal', Z.funkeln] };
/** Wo findet man eine Karte, die noch fehlt? */
const wo = (k: Karte): [string, string] => { if (k.id === ENDPREIS) return ['Der letzte Preis', `Diese Karte steckt in keinem Wunderbuch. Du bekommst sie, wenn du ${GEGNER.at(-1)!.name} als ${GRADE[2].name} besiegst.`]; const { g, grad } = fundort(k.stufe); return [`${GEGNER[g].kurz}, ${GRADE[grad].name}`, `${SELTEN[k.stufe].name}e Karten findest du in den Wunderbüchern ab dieser Stufe: <b>${GEGNER[g].name}, ${GRADE[grad].name}</b>. Je weiter du kommst, desto öfter sind sie dabei.`]; };

export function sammlung() {
  leeren(); const o = el('div', 'overlay voll', '', spiel.ebene), b = el('div', 'album papier', '', o), kopf = el('div', 'albumkopf', '', b), streifen = el('div', 'deckstreifen', '', b), links = el('div', 'gitter', '', b), rechts = el('div', 'detail', '', b); let an = '', nachMaerchen = false;
  const fertig = () => { stand.neu = []; sichern(); wege.start(); };
  const malen = () => {
    const gewaehlt = an && hat(an) ? an : ''; kopf.innerHTML = `<h2>Meine Märchenkarten <small>${stand.karten.length} von ${KARTEN.length}</small></h2>`;
    const sorte = knopf((nachMaerchen ? Z.stern : Z.buch) + (nachMaerchen ? 'Nach Seltenheit' : 'Nach Märchen'), 'klein', () => { nachMaerchen = !nachMaerchen; links.scrollTop = 0; malen(); }, kopf); sorte.dataset.sorte = ''; knopf(Z.idee + 'Idee holen', 'klein gold', () => ideenZeigen(malen), kopf).dataset.idee = ''; const f = knopf('Fertig', 'haupt', fertig, kopf); f.disabled = stand.deck.length !== DECK; f.dataset.fertig = '';
    const { maerchen, merkmale } = ueberblick(stand.deck); streifen.innerHTML = `<b class="zahl ${stand.deck.length === DECK ? 'gut' : ''}">Dein Deck: ${stand.deck.length} von ${DECK}</b>${maerchen.slice(0, 4).map(([m, n]) => `<span>${Z.buch}${m}: ${n} Karten</span>`).join('')}${merkmale.filter(([m]) => m !== 'gut').slice(0, 3).map(([m, n]) => `<span>${MERKMALZEICHEN[m as Merkmal]}${MERKMALE[m as Merkmal].name}: ${n} Karten</span>`).join('')}`;
    const oben = links.scrollTop; links.replaceChildren();
    const zeige = (k: Karte) => {
      const klasse = k.id === an ? 'an ' : ''; if (!hat(k.id)) { const x = knopf(`<span class="ratsel">${STUFENZEICHEN[k.stufe]}</span><span class="fundort">${wo(k)[0]}</span><span class="kname">${SELTEN[k.stufe].name}</span>`, `karte-klein fehlt ${k.stufe} ${klasse}`, () => { an = k.id; malen(); }, links); x.style.setProperty('--ton', TON[k.stufe][0]); x.setAttribute('aria-label', `Noch nicht gefunden: ${SELTEN[k.stufe].name}, ${wo(k)[0]}`); return; }
      const g = gewaehlt ? grund(gewaehlt, k.id) : null, c = karte(k.id, { merkmale: true, klasse: klasse + (stand.deck.includes(k.id) ? 'imdeck ' : '') + (g ? 'passt p-' + g : gewaehlt && k.id !== gewaehlt ? 'fremd' : ''), tun: () => { an = an === k.id ? '' : k.id; malen(); } }); if (g) { el('i', 'grundzeichen', GRUND[g][1], c); c.setAttribute('aria-label', c.getAttribute('aria-label') + ` Passt: ${GRUND[g][0]}.`); } if (stand.neu.includes(k.id)) el('i', 'neu', 'Neu', c); links.append(c);
    };
    if (nachMaerchen) for (const [m, l] of MAERCHEN) { const n = l.filter(k => hat(k.id)).length; el('h3', 'mtitel' + (n === l.length ? ' ganz' : ''), `${m} <small>${n} von ${l.length}${n === l.length ? Z.haken : ''}</small>`, links); l.forEach(zeige); } else NACH_STUFE.forEach(zeige); links.scrollTop = oben;
    rechts.replaceChildren();
    if (!an) { rechts.innerHTML = `<h3>Dein Deck</h3><p>Tippe eine Karte an. Dann leuchten alle Karten, die zu ihr passen.</p><p class="legende">${Object.values(GRUND).map(([t, z]) => `<span>${z}${t}</span>`).join('')}</p><p>Karten aus <b>demselben Märchen</b> bilden auf einer Seite einen Märchen-Bund. Drei Karten mit <b>demselben Merkmal</b> ergeben eine Merkmal-Kombo.</p><p>Keine Lust zu tüfteln? Dann hole dir eine Idee.</p>`; return; }
    const k = K[an]; if (!hat(an)) { rechts.innerHTML = `<div class="ratselbild" style="--ton:${TON[k.stufe][0]}">${STUFENZEICHEN[k.stufe]}</div><h3>Noch nicht gefunden</h3><p>${wo(k)[1]}</p>`; return; }
    const im = stand.deck.includes(an); const b0 = bild(an); b0.style.background = TON[k.stufe][1]; rechts.append(b0); const gruende = (['maerchen', 'hilft', 'merkmal'] as Grund[]).map(g => [g, stand.karten.filter(x => grund(an, x) === g).length] as const).filter(([, n]) => n);
    rechts.insertAdjacentHTML('beforeend', steckbrief(an) + `<p class="spruchlein">${k.spruch}</p><p class="aus">Aus: ${k.maerchen}</p>${gruende.length ? `<p class="legende"><b>Es passen dazu:</b>${gruende.map(([g, n]) => `<span>${GRUND[g][1]}${n}-mal ${GRUND[g][0]}</span>`).join('')}</p>` : ''}`);
    const t = knopf(im ? 'Aus dem Deck nehmen' : stand.deck.length >= DECK ? 'Das Deck ist voll' : 'Ins Deck legen', im ? '' : 'haupt', () => { stand.deck = im ? stand.deck.filter(x => x !== an) : [...stand.deck, an]; sichern(); malen(); }, rechts); t.disabled = !im && stand.deck.length >= DECK; t.dataset.deck = '';
  }; malen();
}
/** Drei Wege zu einem Deck. Jeder sagt, warum er gut ist. */
function ideenZeigen(danach: () => void) {
  const { k, zu } = kasten('deckideen'); k.innerHTML = '<h2>Drei Ideen für dein Deck</h2><p>Jede Idee benutzt nur Karten, die du schon hast. Danach kannst du sie weiter verändern.</p>'; const l = el('div', 'ideenliste', '', k), zeichen = [Z.buch, Z.funkeln, Z.krone];
  ideen(stand.karten).forEach((x, i) => { const e = el('section', 'idee', `<h3>${zeichen[i]}${x.name}</h3><p>${x.warum}</p>`, l), r = el('div', 'minis', '', e); x.deck.forEach(id => { const c = bild(id); c.title = K[id].name; c.style.borderColor = TON[K[id].stufe][0]; r.append(c); }); knopf('Dieses Deck nehmen', 'haupt klein', () => { stand.deck = x.deck; sichern(); zu(); danach(); }, e).dataset.nimm = String(i); }); knopf('Zurück', '', zu, el('div', 'knoepfe', '', k));
}
