// Einstellungen der Lehrkraft. Sie kommen über einen Link auf das iPad (?klasse=…) und bleiben dort gespeichert.
// Aufbau: die Nummern der eingeschalteten Orte, dann „k“ für die Kurzfassung und „o“ für offene Wege, zum Beispiel ?klasse=1234568k
export interface Klasse { an: number[]; kurz: boolean; offen: boolean }
const ALLE = [1, 2, 3, 4, 5, 6, 7, 8], ORT = 'maerchen.klasse';
export const klasseText = (k: Klasse) => k.an.join('') + (k.kurz ? 'k' : '') + (k.offen ? 'o' : '');
export function klasseLesen(t: string | null): Klasse | null {
  const m = /^([1-8]{1,8})(k?)(o?)$/.exec(t ?? ''); return m && { an: ALLE.filter(n => m[1].includes(String(n))), kurz: !!m[2], offen: !!m[3] };
}
const holen = () => { try { return localStorage.getItem(ORT); } catch { return null; } };
const adresse = typeof location === 'undefined' ? null : new URLSearchParams(location.search), ausLink = klasseLesen(adresse?.get('klasse') ?? null);
if (ausLink) {
  try { if (klasseText(ausLink) === '12345678') localStorage.removeItem(ORT); else localStorage.setItem(ORT, klasseText(ausLink)); } catch { /* ohne Speicher gilt es nur bis zum Schließen */ }
  adresse!.delete('klasse'); const rest = adresse!.toString(); history.replaceState(null, '', location.pathname + (rest ? '?' + rest : ''));
}
export const klasse: Klasse = ausLink ?? klasseLesen(typeof localStorage === 'undefined' ? null : holen()) ?? { an: ALLE, kurz: false, offen: false };
/** Kam die Einstellung gerade eben über den Link? */
export const klasseNeu = !!ausLink;
/** In Worten, zum Beispiel für die Einstellungen im Buch. Leer, wenn nichts verändert ist. */
export const klasseWorte = (k: Klasse) => [k.an.length < 8 ? `Orte ${k.an.join(', ')}` : '', k.kurz ? 'Kurzfassung' : '', k.offen ? 'alle Orte über die Karte offen' : ''].filter(Boolean).join(' · ');
