// Die Bühne der Wunderbücher: rufen, zusehen, aufdecken.
import { el, knopf } from '../ui/ui';
import { K, KARTEN, SELTEN } from './karten';
import { buchart, buchInhalt, leeren, spiel, stufenText, wege } from './oberflaeche';
import { packOeffnen, stand } from './sammlung';
import { buchZeichen, Z } from './zeichen';

export function buecher() {
  const tisch = spiel.tisch, ebene = spiel.ebene; leeren(); tisch.buehne('buch', stand.buecher.length ? buchart(stand.buecher[0]) : 0); const gr = () => { if (!oben.isConnected) return removeEventListener('resize', gr); tisch.groesse(100, 236); }, oben = el('div', 'spielkopf', '', ebene); gr(); addEventListener('resize', gr); knopf(Z.zu, 'rund', wege.start, oben).setAttribute('aria-label', 'Zur Startseite'); const zahl = el('div', 'buecherstand', '', oben), fuss = el('div', 'packfuss', '', ebene), namen: HTMLElement[] = [];
  const zaehlen = () => { const n = stand.buecher.length; zahl.innerHTML = `<span class="wimpel du">${n ? buchZeichen(buchart(stand.buecher[0])) : Z.buch}<b>${n === 1 ? 'Ein Wunderbuch' : n ? `${n} Wunderbücher` : 'Kein Wunderbuch'}</b><small>${stand.karten.length} von ${KARTEN.length} Karten gefunden</small></span>`; }; zaehlen(); let laeuft = false; const leinwand = tisch.r.domElement;
  tisch.beiBild = () => namen.forEach((e, i) => { const p = tisch.packPunkt(i); if (namen.length > 1) e.style.width = `${Math.min(270, Math.abs(tisch.packPunkt(1).x - tisch.packPunkt(0).x) - 10)}px`; e.style.transform = `translate(-50%,0) translate(${p.x}px,${p.y}px)`; });
  const oeffnen = async () => {
    if (laeuft || !stand.buecher.length) return; laeuft = true; fuss.replaceChildren(); const l = packOeffnen(); zaehlen(); if (!l.length) { leinwand.onpointerdown = null; el('p', 'packtext', 'Du hast hier jede Karte in Gold. Mehr geht nicht!', fuss); return; } leinwand.onpointerdown = () => { tisch.eilig = true; }; await tisch.packAuf(l); if (!fuss.isConnected) return; let auf = 0; const da = l.map(() => false);
    const decken = async (i: number) => { if (i < 0 || i >= l.length || da[i]) return; da[i] = true; await tisch.aufdecken(i); if (!fuss.isConnected) return; const k = K[l[i].id]; namen[i].innerHTML = `<b>${k.name}</b>${stufenText(k.stufe, l[i].gold ? 'Golden' : SELTEN[k.stufe].name)}<small>${k.regel}</small>`; namen[i].classList.add('an');
      if (++auf === l.length) { fuss.replaceChildren(); const r = el('div', 'knoepfe', '', fuss), noch = stand.buecher.length; if (noch) knopf(Z.buch + 'Nächstes Wunderbuch', 'haupt', buecher, r).dataset.packs = ''; knopf(Z.karten + 'Zu meinem Deck', noch ? '' : 'haupt', () => { tisch.buehne('start'); wege.sammlung(); }, r); } };
    l.forEach(() => namen.push(el('div', 'packname papier', '', ebene))); leinwand.onpointerdown = e => void decken(tisch.packTreffer(e.clientX, e.clientY)); knopf('Karte aufdecken', 'haupt', () => void decken(da.indexOf(false)), fuss).dataset.auf = '';
  };
  if (!stand.buecher.length) { el('p', 'packtext', 'Du hast gerade kein Wunderbuch. Spiele eine Partie, dann bekommst du eins.', fuss); return; }
  leinwand.onpointerdown = () => void oeffnen(); fuss.innerHTML = `<div class="packtext">${buchInhalt(stand.buecher[0])}</div>`; knopf(Z.buch + 'Wunderbuch rufen', 'haupt', () => void oeffnen(), fuss).dataset.oeffnen = '';
}
