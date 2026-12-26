// Station 1: Am Brunnen (Der Froschkönig), Präteritum. Alle Texte stehen in inhalte/station1-brunnen.yaml.
import d from '../inhalte/station1-brunnen.yaml';
import { sichern, spiel, VERTIEFUNGEN } from '../kern/spielstand';
import { Aufgabe, el, fuellen, mitWoerter, offen, schild, setzeBeimSprechen, sprich, tippSatz, waehlen, warte, weg } from '../ui/ui';
import { sortieren } from '../ui/sortieren';
import { Brunnen3D, BrunnenFlach, type BrunnenBild } from './brunnen-bild';
import type { Station, Umgebung } from './station';

let b: BrunnenBild; const ID = 'brunnen';
const st = () => spiel.stand, teil = () => st().teil[ID] ?? 0, weiter = (n: number) => { st().teil[ID] = Math.max(teil(), n); sichern(); };
const eingesetzt = (satz: string, form: string) => mitWoerter(satz).replace('___', `<span class="eingesetzt">${form}</span>`), luecke = (satz: string) => mitWoerter(satz).replace('___', '<span class="luecke">&nbsp;?&nbsp;</span>');

async function ankommen() {
  await b.ansicht('erzaehlen', false); await sprich(d.ankommen);
  await b.ansicht('erzaehlen', true); const a = new Aufgabe(''); a.auftrag(`Das Märchen: ${d.maerchen.titel}`); a.fuss.replaceChildren(); a.inhalt.innerHTML = d.maerchen.text.map((t: string) => `<p>${mitWoerter(t)}</p>`).join(''); await a.weiter(); a.schliessen();
  await b.ansicht('erzaehlen', false); await sprich(d.fluch); await verstehen();
}
async function verstehen() {
  const v = d.verstehen; b.paar(true); await b.ansicht('kugeln', false); await b.ansicht('erzaehlen', true); const a = new Aufgabe(v.frage); a.hilfe(v.hilfe, () => a.inhalt.querySelector('[data-antwort=richtig]')?.classList.add('tippHier'));
  await a.auswahl(v.richtig, v.falsch, v.lob); b.paar(false); el('div', 'meldung hilfe', `<b>Merke dir:</b> ${mitWoerter(v.regel)}`, a.inhalt).style.marginTop = '14px'; await a.weiter(); a.schliessen(); weiter(1);
}
async function ueben() {
  const V: any[] = d.ueben.verben, merk = (i: number) => `${ID}:${V[i].verb}`, fertig = () => V.map((_, i) => i).filter(i => st().gesehen.includes(merk(i)));
  await b.ansicht('kugeln', true); b.kugeln(V.length, fertig()); const nochmal: number[] = [];
  const a = new Aufgabe(d.ueben.auftrag); const satzfeld = el('div', 'geschichte', '', a.inhalt), platz = el('div', '', '', a.inhalt), g = el('div', 'geschichte', '', a.inhalt);
  const text = (jetzt = '', satz = '') => { satzfeld.innerHTML = satz ? `<p class="jetzt">${satz}</p>` : ''; g.innerHTML = V.map((v, i) => i === Number(jetzt === '' ? -1 : jetzt) ? '' : fertig().includes(i) ? `<p class="alt">${eingesetzt(v.satz, v.richtig)}</p>` : '').join('') || (satz ? '' : '<p>Der Text ist noch leer. Jede Kugel bringt einen Satz zurück.</p>'); a.inhalt.scrollTop = 0; };
  const runde = async (i: number, zweit: boolean) => {
    const v = V[i], q = zweit ? v.nochmal : v; b.heben(i); platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(zweit ? d.ueben.wiederholung : `Setze „${v.verb}“ ins Präteritum.`);
    if (zweit) { satzfeld.innerHTML = `<p class="jetzt">${luecke(q.satz)}</p>`; g.innerHTML = ''; } else text(String(i), luecke(q.satz)); a.hilfe(d.ueben.hilfe.map((h: string) => fuellen(h, { richtig: q.richtig, warum: v.warum })), () => platz.querySelector('[data-antwort=richtig]')?.classList.add('tippHier'));
    const { fehler } = await a.auswahl(q.richtig, q.falsch, v.warum, platz); if (zweit) satzfeld.innerHTML = `<p class="jetzt">${eingesetzt(q.satz, q.richtig)}</p>`; else { if (!st().gesehen.includes(merk(i))) st().gesehen.push(merk(i)); if (fehler) { nochmal.push(i); st().ueben[v.verb] = (st().ueben[v.verb] ?? 0) + 1; } sichern(); text(String(i), eingesetzt(q.satz, q.richtig)); b.farbe(3 + fertig().length * .45); }
    void b.befreit(i); await a.weiter(); platz.innerHTML = '';
  };
  while (fertig().length < V.length) {
    text(); a.auftrag(d.ueben.auftrag); a.hilfe(['Tippe links im Brunnen auf eine goldene Kugel.', 'Auf jeder Kugel steht ein Verb im Präsens. Du suchst danach die Form für früher.', 'Egal, mit welcher Kugel du anfängst: Tippe einfach eine an.']);
    const offenK = V.map((_, i) => i).filter(i => !fertig().includes(i)); const i = await offen<number>(ok => { for (const i of offenK) schild(V[i].verb, 'kugelschild', b.kugelWo(i), () => ok(i)).dataset.kugel = V[i].verb; }).finally(() => document.querySelectorAll<HTMLElement>('.kugelschild').forEach(x => weg(x)));
    await runde(i, false);
  }
  for (const i of nochmal) { b.zurueck(i); await runde(i, true); }
  platz.innerHTML = ''; text(); a.auftrag('Lies den ganzen Text noch einmal in Ruhe durch.'); g.scrollIntoView(); a.hilfe(['Der grüne Text ist dein geretteter Text.', 'Alle Verben stehen jetzt im Präteritum.', 'Tippe auf „Weiter“, wenn du fertig gelesen hast.']); await a.weiter(); a.schliessen(); await b.ansicht('erzaehlen', false); await sprich({ wer: 'Prinzessin', text: d.ueben.fertig }); weiter(2);
}
async function sortieraufgabe() { await b.ansicht('sortieren', true); const a = await sortieren(d.sortieren, b.sort, d.sortieren.hinweis); await a.weiter(); a.schliessen(); weiter(3); }
async function falle() {
  const f = d.falle; await b.ansicht('falle', false); await sprich(st().fertig.includes(ID) ? { ...f.einleitung, wer: 'Prinz' } : f.einleitung); await b.ansicht('falle', true); const a = new Aufgabe(f.auftrag);
  for (const s of f.saetze) {
    a.inhalt.innerHTML = ''; a.melden('', 'gut'); let fertig = false; await offen<void>(ok => { const p = tippSatz(s.text, a.inhalt, (w, k) => { if (fertig) return; if (w === s.richtig) { fertig = true; k.classList.add('richtig'); a.melden(`„${w}“ steht in der wörtlichen Rede. Dort darf das Präsens bleiben.`, 'gut'); ok(); } else { k.classList.add('falsch'); a.melden(fuellen(s.erzaehlt.includes(w) ? f.falschErzaehlt : f.falschAnderes, { wort: w }), 'hm'); } }); a.hilfe(f.hilfe.map((h: string) => fuellen(h, { richtig: s.richtig })), () => p.querySelector(`[data-wortlaut="${s.richtig}"]`)?.classList.add('tippHier')); }); b.redet('Frosch'); await a.weiter();
  }
  a.inhalt.innerHTML = `<div class="meldung hilfe"><b>Merke dir:</b> ${mitWoerter(f.regel)}</div>`; a.auftrag('Der Falle entkommen!'); await a.weiter(); a.schliessen(); weiter(4);
}
async function vertiefung() {
  const v = d.vertiefung; await b.ansicht('erzaehlen', false); await sprich(v.einleitung); const a = new Aufgabe(v.auftragFinden), platz = el('div', '', '', a.inhalt), g = el('div', 'geschichte', '', a.inhalt), fertig: string[] = [];
  for (let i = 0; i < v.saetze.length; i++) {
    const s = v.saetze[i], h = v.hilfe.map((x: string) => fuellen(x, { verb: s.verb, richtig: s.richtig, warum: s.warum })); g.innerHTML = fertig.map(t => `<p class="alt">${t}</p>`).join(''); platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(v.auftragFinden); await b.geschichte(i, false); let zu = false;
    await offen<void>(ok => { const p = tippSatz(s.text, platz, (w, k) => { if (zu) return; if (w === s.verb) { zu = true; k.classList.add('richtig'); ok(); } else { k.classList.add('falsch'); a.melden(w === s.bleibt ? s.bleibtGrund : `„${w}“ ist hier nicht das gesuchte Verb. Frage: Was geschieht?`, 'hm'); } }); a.hilfe(h, () => p.querySelector(`[data-wortlaut="${s.verb}"]`)?.classList.add('tippHier')); });
    a.melden('', 'gut'); a.auftrag(v.auftragForm); a.hilfe(h, () => platz.querySelector('[data-antwort=richtig]')?.classList.add('tippHier')); await a.auswahl(s.richtig, s.falsch, s.warum, platz); const neu = s.text.replace(s.verb, `<span class="eingesetzt">${s.richtig}</span>`); fertig.push(neu); platz.querySelector('.tippsatz')!.innerHTML = neu; await b.geschichte(i, true); await a.weiter();
  }
  g.innerHTML = fertig.map(t => `<p>${t}</p>`).join(''); platz.innerHTML = ''; a.auftrag('So geschah es damals. Lies noch einmal nach.'); a.hilfe(['Alle Verben des Erzählers stehen jetzt im Präteritum.', 'Nur „bricht“ steht im Präsens, denn es ist wörtliche Rede.', 'Tippe auf „Weiter“, wenn du fertig gelesen hast.']); await a.weiter(); a.schliessen(); b.geschichteEnde(); await b.ansicht('erzaehlen', false); await sprich(v.schluss); weiter(5);
}
async function zusatz() {
  const z = d.zusatz; await b.ansicht('erzaehlen', true); const a = new Aufgabe(z.auftrag), platz = el('div', '', '', a.inhalt), rest = new Map<string, any>(z.fehler.map((f: any) => [f.wort, f])); const dran: { f: any; k: HTMLButtonElement }[] = []; let melde: () => void = () => {}, beschaeftigt = false;
  const satz = el('div', '', '', a.inhalt); tippSatz(z.text, satz, (w, k) => { if (beschaeftigt) return; if (rest.has(w)) { beschaeftigt = true; rest.delete(w); dran.push({ f: z.fehler.find((f: any) => f.wort === w), k }); melde(); } else if (!k.classList.contains('richtig')) { a.melden(fuellen(z.falschesWort, { wort: w }), 'hm'); } });
  for (let n = 0; n < z.fehler.length; n++) { a.hilfe(z.hilfe); if (!dran.length) await offen<void>(ok => { melde = ok; }); const { f, k } = dran.shift()!; a.melden('', 'gut'); k.classList.add('tippHier'); platz.innerHTML = `<p><b>${f.wort}</b> ist falsch. Wie heißt es richtig?</p>`; a.inhalt.scrollTop = 0; a.hilfe(z.hilfeForm.map((h: string) => fuellen(h, { wort: f.wort, richtig: f.richtig })), () => platz.querySelector('[data-antwort=richtig]')?.classList.add('tippHier')); await a.auswahl(f.richtig, f.falsch, `Richtig: ${f.richtig}.`, platz); k.textContent = f.richtig; k.classList.remove('tippHier'); k.classList.add('richtig'); await warte(.5); platz.innerHTML = ''; beschaeftigt = false; }
  if (!st().sterne.includes(ID)) st().sterne.push(ID); sichern(); await a.weiter('⭐ Stern nehmen'); a.schliessen(); await b.ansicht('erzaehlen', false); await sprich({ wer: 'Prinz', text: z.lob });
}
export const brunnen: Station = {
  id: ID, seite: d.seite,
  aufbauen(u: Umgebung, gerettet) { b = u.welt ? new Brunnen3D(u.welt) : new BrunnenFlach(u.flach!); if (gerettet) b.nachher(); },
  async spielen() {
    setzeBeimSprechen(w => b.redet(w)); const schon = st().fertig.includes(ID); if (schon) { st().teil[ID] = 1; st().gesehen = st().gesehen.filter(x => !x.startsWith(ID + ':')); }
    if (teil() < 1) await ankommen(); if (teil() < 2) await ueben(); if (teil() < 3) await sortieraufgabe(); if (teil() < 4) await falle(); if (teil() < 5) { if (VERTIEFUNGEN) await vertiefung(); else weiter(5); }
    if (!schon) { await b.ansicht('erzaehlen', false); await sprich(d.verwandeln); st().fertig.push(ID); sichern(); await b.verwandeln(); await sprich(d.nachher); } return true;
  },
  async zusatz() { if (await waehlen('Goldene Zusatzaufgabe', d.zusatz.angebot, [['ja', 'Ja, gern!'], ['nein', 'Nein, danke']]) === 'ja') await zusatz(); },
};
export const brunnenEnde = () => b.ende();
