// Prüft die Inhaltsdateien. Wird bei jedem Bauen automatisch benutzt.
import { load } from 'js-yaml';
import path from 'node:path';
/** „<<: *name“ übernimmt einen Block. Eigene Angaben gehen vor. */
const uebernehmen = o => { if (!o || typeof o !== 'object') return; if (o['<<']) { const v = o['<<']; delete o['<<']; for (const k in v) if (!(k in o)) o[k] = v[k]; } for (const k in o) uebernehmen(o[k]); };
export function inhaltLesen(text, id) {
  const datei = path.basename(id);
  let d;
  try { d = load(text); uebernehmen(d); } catch (e) {
    const z = e.mark ? ` in Zeile ${e.mark.line + 1}` : '';
    throw new Error(`\n\nFEHLER in der Inhaltsdatei „${datei}“${z}:\n${e.reason ?? e.message}\nTipp: Achte auf Einrückung (nur Leerzeichen) und auf die geraden Anführungszeichen am Anfang und Ende des Textes.\n`);
  }
  const f = [];
  const pruefe = (b, t) => { if (!b) f.push(t); };
  const lauf = (o, weg) => {
    if (Array.isArray(o)) return o.forEach((x, i) => lauf(x, `${weg}[${i + 1}]`));
    if (o === null && !/gruende\[/.test(weg)) return f.push(`${weg} ist leer.`);
    if (o === null || typeof o !== 'object') return;
    if ('hilfe' in o) pruefe(Array.isArray(o.hilfe) && o.hilfe.length === 3, `${weg}: „hilfe“ braucht genau drei Stufen.`);
    if ('falsch' in o && 'richtig' in o && Array.isArray(o.falsch)) {
      pruefe(o.falsch.length >= 1, `${weg}: Es fehlen falsche Antworten.`);
      const laengste = Math.max(...o.falsch.map(x => (x.form ?? '').length));
      if (typeof o.richtig === 'string' && o.richtig.length > 22) pruefe(o.richtig.length <= laengste * 1.15, `${weg}: Die richtige Antwort „${o.richtig}“ ist deutlich länger als alle falschen und lässt sich dadurch erraten.`);
      for (const x of o.falsch) { pruefe(x.form !== o.richtig, `${weg}: „${x.form}“ steht als richtig UND als falsch da.`); pruefe(x.grund, `${weg}: Bei „${x.form}“ fehlt die Begründung.`); }
    }
    if (typeof o.satz === 'string' && 'richtig' in o && !weg.startsWith('umschreiben') && !(weg.startsWith('zusatz') && d.zusatz.art === 'umschreiben')) pruefe(o.satz.includes('___'), `${weg}: Im Satz fehlt die Lücke ___.`);
    if (Array.isArray(o.karten)) for (const k of o.karten) { pruefe(o.ziele?.[k.ziel], `${weg}: Das Ziel „${k.ziel}“ bei „${k.text}“ gibt es nicht.`); pruefe(Object.keys(o.ziele).every(z => o.nicht?.[z]), `${weg}: Unter „nicht“ fehlt die Rückmeldung zu einem Ziel.`); pruefe(k.grund, `${weg}: Bei „${k.text}“ fehlt die Begründung.`); }
    if (Array.isArray(o.behauptungen)) for (const x of o.behauptungen) for (const q of [x, x.nochmal]) if (q) pruefe(typeof q.stimmt === 'boolean' && q.urteil && q.tipp && q.regel && q.lob && q.falsch, `${weg}: Bei „${q.text}“ fehlt „stimmt“, „urteil“, „tipp“, „regel“, „lob“ oder „falsch“.`);
    if (Array.isArray(o.stuecke) && o.auftrag) pruefe(o.gruende?.length === o.stuecke.length && o.gruende.every(Boolean) && o.richtig.every(n => n >= 1 && n <= o.stuecke.length), `${weg}: Zu jedem Stück gehört eine Rückmeldung.`);
    else if (Array.isArray(o.gruende)) pruefe(o.gruende.every((g, i) => g || i === o.richtig - 1), `${weg}: Zu einer falschen Stelle fehlt die Rückmeldung.`);
    if (Array.isArray(o.saetze) && 'auftragWeiter' in o) o.saetze.forEach((s, i) => pruefe(s.lob && (s.zufrueh || i === 0), `${weg}: Bei Satz ${i + 1} fehlt „lob“ oder „zufrueh“.`));
    if (o.anfaenge) for (const [i, s] of [...o.saetze, ...o.ueben].entries()) { pruefe(s.satz?.startsWith('___') && s.davor && s.braucht, `${weg}: Bei Satz ${i + 1} fehlt „davor“, „braucht“ oder die Lücke am Anfang.`); pruefe(s.passt?.every(k => o.anfaenge[k]), `${weg}: Bei Satz ${i + 1} nennt „passt“ einen unbekannten Anfang.`); }
    if (Array.isArray(o.teile) && o.neu) { const n = o.teile.length; pruefe(Array.from({ length: n }, (_, i) => i + 1).every(i => !o.neu[i] !== !o.gruende[i]), `${weg}: Jeder Teil braucht entweder „neu“ oder „gruende“.`); for (const [i, t] of Object.entries(o.neu)) { const w = x => x.toLowerCase().match(/[\p{L}]+/gu).sort().join(' '); pruefe(t.toLowerCase().startsWith(o.teile[i - 1].toLowerCase() + ' ' + o.teile[1]), `${weg}: „${t}“ beginnt nicht mit dem Teil und dem Verb.`); pruefe(w(t) === w(o.teile.join(' ')), `${weg}: „${t}“ hat andere Wörter als der Ausgangssatz.`); } }
    if (Array.isArray(o.stufen)) for (const t of o.stufen) { const w = `${weg}, Stufe „${t.merkmal}“`; pruefe(t.merkmal && t.zeichen && t.erklaert && t.tipp && t.regel && t.lob && t.nochmal?.falsch && t.nochmal.tipp && t.nochmal.lob, `${w}: Es fehlt „erklaert“, „tipp“, „regel“, „lob“ oder „nochmal“.`); if (t.text) pruefe(t.gruende.length === t.text.length && t.text[t.richtig - 1] && t.aus, `${w}: „gruende“, „richtig“ und „text“ passen nicht zusammen.`); }
    if (o.merkmale && Array.isArray(o.saetze)) { for (const s of o.saetze) pruefe(s.beweist && Object.keys(s.beweist).every(m => o.merkmale[m] && s.beweist[m]), `${weg}: „${s.text}“ nennt ein unbekanntes Merkmal.`); for (const [m, x] of Object.entries(o.merkmale)) pruefe(x.nicht && x.tipp && o.saetze.some(s => m in s.beweist), `${weg}: Zum Merkmal „${m}“ fehlt eine Rückmeldung oder ein passender Satz.`); pruefe(o.saetze.map(s => s.text).join(' ') === d.lesen.text.join(' '), `${weg}: Die Sätze stimmen nicht mit dem Lesetext überein.`); }
    if (o.arten && Array.isArray(o.runden)) for (const [i, r] of o.runden.entries()) { pruefe(r.woerter.length === 4 && r.woerter.some(w => !w.passt), `${weg}: Ranke ${i + 1} braucht vier Wörter, mindestens eins davon falsch.`); for (const w of r.woerter) { pruefe(w.passt ? w.bedeutung : o.arten[w.art] && w.warum && w.tipp && w.lob && w.satz?.includes('___') && w.falsch?.length, `${weg}: Bei „${w.wort}“ fehlt etwas (passt/bedeutung oder art, warum, tipp, lob, satz, falsch).`); pruefe(w.nochmal?.richtig && w.nochmal.tipp && w.nochmal.lob && w.nochmal.falsch?.length && (w.nochmal.satz || w.nochmal.frage), `${weg}: Bei „${w.wort}“ ist „nochmal“ unvollständig.`); } }
    if (Array.isArray(o.felder)) for (const q of o.felder) pruefe(q.id && q.name && q.frage && q.warum && q.hilfe && q.faeden?.length >= Math.max(5, (q.anzahl ?? 1) * 2) && q.faeden.every(x => x.z && x.t) && new Set(q.faeden.map(x => x.t)).size === q.faeden.length, `${weg}: Beim Baustein „${q.name}“ fehlt etwas (id, frage, warum, hilfe oder genug verschiedene „faeden“ mit z und t).`);
    if (Array.isArray(o.fragen) && o.spaeter) for (const q of o.fragen) pruefe(q.id && q.text && q.ohne && ['kammer1', 'kammer2', 'kammer3'].some(k => d[k].felder.some(x => x.id === q.feld)), `${weg}: Bei „${q.text}“ fehlt „id“, „ohne“ oder ein bekanntes „feld“.`);
    if (Array.isArray(o.stoert)) pruefe(o.gruende?.length === o.stuecke.length && o.stoert.every(n => n >= 1 && n <= o.stuecke.length) && o.richtig && o.lob && o.wer, `${weg}: „gruende“, „stoert“ und „stuecke“ passen nicht zusammen, oder „richtig“, „lob“ oder „wer“ fehlt.`);
    if ('begleitsatz' in o) { pruefe(/^(„?[\p{L}]+[“:,.!?]* ?)+$/u.test(o.text) && (o.text.match(/„/g) ?? []).length === (o.text.match(/“/g) ?? []).length, `${weg}: „${o.text}“ enthält ungewöhnliche Zeichen, oder Anführungszeichen fehlen.`); pruefe(o.text.replace(/[„“:,.!?]/g, '').includes(o.begleitsatz), `${weg}: Der Begleitsatz „${o.begleitsatz}“ steht nicht im Satz.`); pruefe(o.sprecher && o.klingt && o.tipp && o.lob, `${weg}: Es fehlt „sprecher“, „klingt“, „tipp“ oder „lob“.`); if (o.begleit) { const n = x => x.replace(/[„“:,.!?]/g, ''); pruefe([`${o.begleit.rede} ${o.begleit.richtig}`, `${o.begleit.richtig} ${o.begleit.rede}`].includes(n(o.text)), `${weg}: Rede und Begleitsatz ergeben nicht den ganzen Satz.`); } }
    if (Array.isArray(o.wahl) && o.tipp) pruefe(o.regel && o.wahl.some(x => x.lob) && o.wahl.every(x => !x.lob !== !x.grund), `${weg}: Jeder Baustein braucht „lob“ oder „grund“.`);
    for (const k of Object.keys(o)) lauf(o[k], weg ? `${weg} > ${k}` : k);
  };
  lauf(d, '');
  if (d?.ablauf) {
    const arten = ['dialog', 'lesen', 'auswahl', 'luecken', 'sortieren', 'tippen', 'umformen', 'fehlertext', 'zuordnen', 'verstecke', 'ordnen', 'satzfinden', 'behauptungen', 'stellen', 'umschreiben', 'steine', 'umstellen', 'absatz', 'redezeichen', 'belege', 'detektiv', 'hecke', 'aufwecken', 'weben', 'rueckfragen', 'heft', 'ueberschrift'];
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
