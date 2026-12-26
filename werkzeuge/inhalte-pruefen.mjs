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
    if (typeof o.satz === 'string' && 'richtig' in o && !weg.startsWith('umschreiben')) pruefe(o.satz.includes('___'), `${weg}: Im Satz fehlt die Lücke ___.`);
    if (Array.isArray(o.karten)) for (const k of o.karten) { pruefe(o.ziele?.[k.ziel], `${weg}: Das Ziel „${k.ziel}“ bei „${k.text}“ gibt es nicht.`); pruefe(Object.keys(o.ziele).every(z => o.nicht?.[z]), `${weg}: Unter „nicht“ fehlt die Rückmeldung zu einem Ziel.`); pruefe(k.grund, `${weg}: Bei „${k.text}“ fehlt die Begründung.`); }
    if (Array.isArray(o.behauptungen)) for (const x of o.behauptungen) for (const q of [x, x.nochmal]) if (q) pruefe(typeof q.stimmt === 'boolean' && q.urteil && q.tipp && q.regel && q.lob && q.falsch, `${weg}: Bei „${q.text}“ fehlt „stimmt“, „urteil“, „tipp“, „regel“, „lob“ oder „falsch“.`);
    if (Array.isArray(o.stuecke) && o.auftrag) pruefe(o.gruende?.length === o.stuecke.length && o.gruende.every(Boolean) && o.richtig.every(n => n >= 1 && n <= o.stuecke.length), `${weg}: Zu jedem Stück gehört eine Rückmeldung.`);
    else if (Array.isArray(o.gruende)) pruefe(o.gruende.every((g, i) => g || i === o.richtig - 1), `${weg}: Zu einer falschen Stelle fehlt die Rückmeldung.`);
    if (Array.isArray(o.saetze) && 'auftragWeiter' in o) o.saetze.forEach((s, i) => pruefe(s.lob && (s.zufrueh || i === 0), `${weg}: Bei Satz ${i + 1} fehlt „lob“ oder „zufrueh“.`));
    for (const k of Object.keys(o)) lauf(o[k], weg ? `${weg} > ${k}` : k);
  };
  lauf(d, '');
  if (d?.ablauf) {
    const arten = ['dialog', 'lesen', 'auswahl', 'luecken', 'sortieren', 'tippen', 'umformen', 'fehlertext', 'zuordnen', 'verstecke', 'ordnen', 'satzfinden', 'behauptungen', 'stellen', 'umschreiben'];
    d.ablauf.forEach((teil, i) => teil.forEach((s, k) => {
      const wo = `ablauf, Abschnitt ${i + 1}, Schritt ${k + 1}`; pruefe(arten.includes(s.art), `${wo}: „${s.art}“ gibt es nicht. Möglich sind: ${arten.join(', ')}.`);
      pruefe(String(s.inhalt).split('.').reduce((o, n) => o?.[n], d) !== undefined, `${wo}: Der Textblock „${s.inhalt}“ fehlt.`);
    }));
    if (datei.startsWith('station')) for (const n of ['verwandeln', 'nachher', 'seite']) pruefe(d[n], `Der Textblock „${n}“ fehlt.`);
  }
  if (datei === 'tiermaerchen.yaml') for (const [id, t] of Object.entries(d.tiere)) for (const [i, fr] of t.fragen.entries()) for (const q of [fr, fr.nochmal]) if (q?.belegSeite) { const n = t.text[q.belegSeite - 1]?.flat().length ?? 0; pruefe([q.richtig].flat().every(r => r >= 1 && r <= n), `${id}, Frage ${i + 1}: Der Beleg nennt einen Satz, den es auf Seite ${q.belegSeite} nicht gibt.`); }
  if (datei === 'zauberwoerter.yaml') {
    const w = d.gruppen.flatMap(g => g.woerter);
    pruefe(d.gruppen.length === 8 && d.gruppen.every(g => g.woerter.length === 16), 'Es müssen 8 Gruppen mit je 16 Wörtern sein.');
    pruefe(new Set(w.map(x => x[0])).size === 128, 'Ein Zauberwort kommt doppelt vor.');
    pruefe(new Set(w.map(x => x[1])).size === 128, 'Ein Bild kommt doppelt vor.');
  }
  if (f.length) throw new Error(`\n\nFEHLER in der Inhaltsdatei „${datei}“:\n- ${f.join('\n- ')}\n`);
  return d;
}
