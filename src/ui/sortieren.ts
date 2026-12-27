import { Aufgabe, fuellen, mischen, offen, schild, warte, weg, type Punkt } from './ui';
export interface SortBuehne { punkt(n: 'kugel' | 'vokal' | 'te'): Punkt; erscheinen(): void; werfen(e: 'vokal' | 'te'): Promise<void>; schuetteln(): void }
/** Verben in zwei Gefäße sortieren. Falsch gelöste kommen am Ende noch einmal. */
export async function sortieren(d: any, b: SortBuehne, leicht = '') {
  const a = new Aufgabe(d.auftrag); a.inhalt.innerHTML = `<p>${leicht}</p>`; const stand = document.createElement('p'); a.inhalt.append(stand);
  const reihe: { v: string[]; neu: boolean }[] = mischen(d.verben as string[][]).map(v => ({ v, neu: false })); const gesamt = reihe.length; let fertig = 0;
  while (reihe.length) {
    const { v: [verb, prae, ziel, grund], neu } = reihe.shift()!; b.erscheinen(); stand.innerHTML = `<b>${fertig} von ${gesamt}</b> sortiert${neu ? '. Dieses Verb kommt noch einmal.' : ''}`; const kugel = schild(verb, 'gross', b.punkt('kugel')); let fehler = 0;
    const eimer = {} as Record<'vokal' | 'te', HTMLElement>; a.hilfe(d.hilfe.map((h: string) => fuellen(h, { verb, form: prae, eimer: d.eimer[ziel] })), () => eimer[ziel as 'te'].classList.add('tippHier'));
    await offen<void>(ok => { let zu = false; for (const e of ['vokal', 'te'] as const) { eimer[e] = schild(d.eimer[e], 'eimer', b.punkt(e), () => { if (zu) return; if (e === ziel) { zu = true; kugel.textContent = `${verb} → ${prae}`; a.melden(`${verb} → ${prae}: ${grund}`, 'gut'); ok(); } else { fehler++; b.schuetteln(); a.melden(`Bilde das Präteritum noch einmal: ${verb} → ${prae}. ${grund}`, 'hm'); } }); eimer[e].dataset.eimer = e === ziel ? 'richtig' : 'falsch'; } });
    weg(eimer.vokal, eimer.te); await a.szene(async () => { await warte(.6); await b.werfen(ziel as 'te'); }); weg(kugel); if ((fehler || a.hilfeBenutzt === 3) && !neu) reihe.push({ v: [verb, prae, ziel, grund], neu: true }); else fertig++; await warte(.9); a.voll();
  }
  stand.innerHTML = `<b>${gesamt} von ${gesamt}</b> sortiert`; return a;
}
