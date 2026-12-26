// Prüft die Inhaltsdateien. Wird bei jedem Bauen automatisch benutzt.
import { load } from 'js-yaml';
import path from 'node:path';
export function inhaltLesen(text, id) {
  const datei = path.basename(id);
  let d;
  try { d = load(text); } catch (e) {
    const z = e.mark ? ` in Zeile ${e.mark.line + 1}` : '';
    throw new Error(`\n\nFEHLER in der Inhaltsdatei „${datei}“${z}:\n${e.reason ?? e.message}\nTipp: Achte auf Einrückung (nur Leerzeichen) und auf die geraden Anführungszeichen am Anfang und Ende des Textes.\n`);
  }
  const f = [];
  const pruefe = (b, t) => { if (!b) f.push(t); };
  const lauf = (o, weg) => {
    if (Array.isArray(o)) return o.forEach((x, i) => lauf(x, `${weg}[${i + 1}]`));
    if (o === null) return f.push(`${weg} ist leer.`);
    if (typeof o !== 'object') return;
    if ('hilfe' in o) pruefe(Array.isArray(o.hilfe) && o.hilfe.length === 3, `${weg}: „hilfe“ braucht genau drei Stufen.`);
    if ('falsch' in o && 'richtig' in o && Array.isArray(o.falsch)) {
      pruefe(o.falsch.length >= 1, `${weg}: Es fehlen falsche Antworten.`);
      for (const x of o.falsch) { pruefe(x.form !== o.richtig, `${weg}: „${x.form}“ steht als richtig UND als falsch da.`); pruefe(x.grund, `${weg}: Bei „${x.form}“ fehlt die Begründung.`); }
    }
    if (typeof o.satz === 'string' && 'richtig' in o) pruefe(o.satz.includes('___'), `${weg}: Im Satz fehlt die Lücke ___.`);
    for (const k of Object.keys(o)) lauf(o[k], weg ? `${weg} > ${k}` : k);
  };
  lauf(d, '');
  if (d?.ablauf) {
    const arten = ['dialog', 'lesen', 'auswahl', 'luecken', 'sortieren', 'tippen', 'umformen', 'fehlertext'];
    d.ablauf.forEach((teil, i) => teil.forEach((s, k) => {
      const wo = `ablauf, Abschnitt ${i + 1}, Schritt ${k + 1}`; pruefe(arten.includes(s.art), `${wo}: „${s.art}“ gibt es nicht. Möglich sind: ${arten.join(', ')}.`);
      pruefe(String(s.inhalt).split('.').reduce((o, n) => o?.[n], d) !== undefined, `${wo}: Der Textblock „${s.inhalt}“ fehlt.`);
    }));
    for (const n of ['verwandeln', 'nachher', 'seite']) pruefe(d[n], `Der Textblock „${n}“ fehlt.`);
  }
  if (datei === 'zauberwoerter.yaml') {
    const w = d.gruppen.flatMap(g => g.woerter);
    pruefe(d.gruppen.length === 8 && d.gruppen.every(g => g.woerter.length === 16), 'Es müssen 8 Gruppen mit je 16 Wörtern sein.');
    pruefe(new Set(w.map(x => x[0])).size === 128, 'Ein Zauberwort kommt doppelt vor.');
    pruefe(new Set(w.map(x => x[1])).size === 128, 'Ein Bild kommt doppelt vor.');
  }
  if (f.length) throw new Error(`\n\nFEHLER in der Inhaltsdatei „${datei}“:\n- ${f.join('\n- ')}\n`);
  return d;
}
