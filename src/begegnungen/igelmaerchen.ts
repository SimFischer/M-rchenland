// Der Igel führt ins Spiel ein und spielt sein Märchen vom Hasen und vom Igel vor. Texte: inhalte/begegnungen.yaml > igel > maerchen
import { igel, Igelkugel } from '../welt/tierfiguren';
import * as THREE from 'three';
import begegnungen from '../inhalte/begegnungen.yaml';
import { merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, schild, sprich, waehlen, warte, weg, wurzel } from '../ui/ui';
import type { Figur } from '../welt/figuren';
import { hase } from '../welt/tiere';
import type { ModellFigur } from '../welt/modellfigur';
import type { Welt } from '../welt/welt';

const d = begegnungen.igel.maerchen, IGEL = 'Igel';
/** Laufstrecke auf den Talwiesen: vom Igel am Start bis zu seiner Frau. */
const ZIEL = { x: 7.6, z: 56.4 };

class Wettlauf {
  private a: Figur; private frau: Figur; private hase: Figur; private rufe: HTMLElement[] = []; private lage: { y: number; r: number }; private mitte: THREE.Vector3; private quer: THREE.Vector3; private bleibt: boolean;
  constructor(private w: Welt) {
    const g = w.gegend, a = this.a = g.gruppe.userData.igel.start; this.lage = { y: a.position.y, r: a.rotation.y }; this.bleibt = !!g.gruppe.userData.igel.frau; this.frau = igelfrau(w); this.hase = g.figur(hase(), a.position.x, a.position.z, 0, undefined, false); this.hase.scale.setScalar(1.25); this.hase.visible = this.frau.visible = false; this.hase.userData.starr = true;
    const p = a.position; this.mitte = new THREE.Vector3((p.x + ZIEL.x) / 2, 0, (p.z + ZIEL.z) / 2); this.mitte.y = g.hoehe(this.mitte.x, this.mitte.z); this.quer = new THREE.Vector3(p.z - ZIEL.z, 0, ZIEL.x - p.x).normalize();
  }
  private blickQuer() { return Math.atan2(this.quer.x, this.quer.z); }
  private ruf(f: Figur, t: string) { const s = schild(t, 'ruf', () => this.w.bildschirm(f.position.clone().add(new THREE.Vector3(0, 1.75, 0)))); this.rufe.push(s); setTimeout(() => weg(s), 2600); }
  private kugel(f: Figur): Igelkugel { return f.userData.kugel ??= new Igelkugel(f as ModellFigur); }
  /** Rollt sich zur Stachelkugel ein oder wieder auf. */
  private ducken(f: Figur, tief: boolean, dauer = .6) { const k = this.kugel(f), a = k.anteil, e = tief ? 1 : 0, nr = ++k.lauf; if (tief) f.jubel = 0; return this.w.verlauf(dauer * Math.abs(e - a) || .01, t => { if (nr === k.lauf) k.setzen(a + (e - a) * t); }); }
  private aufstehen(f: Figur) { const k = this.kugel(f); k.lauf++; k.setzen(0); f.scale.setScalar(1); }
  async anfang() { const p = this.a.position, r = this.lage.r; this.w.steuerbar = false; this.w.halt(); this.a.redet = 3; await this.w.kameraFahrt(new THREE.Vector3(p.x + Math.sin(r) * 3.6, p.y + 1.5, p.z + Math.cos(r) * 3.6), new THREE.Vector3(p.x, p.y + .75, p.z), 1.2); }
  /** Seitlicher Blick auf die ganze Strecke. */
  async strecke(panel: boolean) { const m = this.mitte, q = this.quer, l = panel ? 18.5 : 11.2; this.w.versatzZiel = panel ? .47 : 0; this.w.spieler.visible = false; await this.w.kameraFahrt(new THREE.Vector3(m.x + q.x * l, m.y + 3, m.z + q.z * l), new THREE.Vector3(m.x, m.y + .7, m.z), 1.4); }
  async spott() { const h = this.hase, p = this.a.position; await this.strecke(false); h.visible = true; const x = p.x + this.quer.x * 1.3, z = p.z + this.quer.z * 1.3; h.position.set(x, this.w.gegend.hoehe(x, z), z); h.rotation.y = this.blickQuer() + Math.PI; this.a.rotation.y = this.blickQuer(); h.jubel = 1.4; this.ruf(h, d.rufe.spott); }
  private async rennen(hin: boolean, dauer: number) {
    const w = this.w, h = this.hase, A = this.a.position, q = this.quer, von = h.position.clone(), nach = hin ? new THREE.Vector3(ZIEL.x + q.x * 1.3 + .7, 0, ZIEL.z + q.z * 1.3) : new THREE.Vector3(A.x + q.x * 1.3 - .7, 0, A.z + q.z * 1.3), wer = hin ? this.frau : this.a, anderer = hin ? this.a : this.frau; wer.visible = true;
    const flott = dauer > 1 ? .6 : .3; void this.ducken(anderer, true, flott); let da = false; h.rotation.y = Math.atan2(nach.x - von.x, nach.z - von.z); h.tempo = 5;
    await w.verlauf(dauer, t => { h.position.set(von.x + (nach.x - von.x) * t, 0, von.z + (nach.z - von.z) * t); h.position.y = w.gegend.hoehe(h.position.x, h.position.z) + Math.abs(Math.sin(t * dauer * 9)) * .12; if (t > .72 && !da) { da = true; wer.jubel = 1.6; void this.ducken(wer, false, flott); if (dauer > 1) this.ruf(wer, d.rufe.da); } }); h.tempo = 0;
  }
  async hin() { this.frau.visible = true; this.kugel(this.frau).setzen(1); this.frau.rotation.y = this.blickQuer(); await this.rennen(true, 2.1); await warte(.5); }
  async zurueck() { await this.rennen(false, 2.1); await warte(.5); }
  async erschoepft() { for (let i = 0; i < 4; i++) await this.rennen(i % 2 === 0, .8); const h = this.hase; this.ruf(h, d.rufe.muede); await this.w.verlauf(.6, t => { h.rotation.z = t * 1.45; }); this.a.jubel = this.frau.jubel = 1.8; }
  async frage() { this.frau.visible = true; this.aufstehen(this.a); this.aufstehen(this.frau); await this.strecke(true); }
  ende() { this.rufe.forEach(r => weg(r)); this.aufstehen(this.a); this.a.rotation.y = this.lage.r; this.aufstehen(this.frau); this.frau.visible = this.bleibt || !spiel.stand.gesehen.includes('lernen'); this.hase.visible = false; this.w.spieler.visible = true; this.w.versatzZiel = 0; }
}

/** Die Igelfrau steht am Ziel der Strecke. */
function igelfrau(w: Welt): Figur { const g = w.gegend, r = g.gruppe.userData.igel; return r.frau ??= g.figur(igel(), ZIEL.x, ZIEL.z, -.9, undefined, false); }

const sagt = (l: string[]) => sprich(l.map(text => ({ wer: IGEL, text })));
/** Beim ersten Mal führt der Igel ins Spiel ein. Später erzählt er sein Märchen nur auf Wunsch noch einmal. */
export async function igelEinfuehrung(w: Welt | null) {
  const kennt = spiel.stand.gesehen.includes('igel') || spiel.stand.fertig.length > 0; if (kennt && await waehlen(d.titel, d.nochmal, [['ja', d.ja], ['nein', d.nein]]) !== 'ja') return;
  const s = w && w.gegend.gruppe.userData.igel?.start ? new Wettlauf(w) : null;
  try {
    await s?.anfang(); if (!kennt) await sprich(d.bitte.map((text: string) => ({ wer: IGEL, text })), d.zusage); await sagt(kennt ? d.gruss.slice(-1) : d.gruss); void s?.spott(); await sagt(d.wette);
    await s?.hin(); await sagt(d.erster); await s?.zurueck(); await sagt(d.zweiter); await s?.erschoepft(); await sagt(d.letzter);
    await s?.frage(); const a = new Aufgabe(d.frage.frage); a.hilfe(d.frage.hilfe, () => a.inhalt.querySelector('[data-antwort=richtig]')?.classList.add('tippHier')); const q = a.auswahl(d.frage.richtig, d.frage.falsch, d.frage.lob); a.inhalt.querySelector('.optionen')!.classList.add('saetze'); await q; await a.weiter(); a.schliessen(); merken.gesehen('igel');
    if (s) { s.ende(); await s.anfang(); } await sagt(kennt ? d.geheimnis : [...d.geheimnis, s ? d.uebung : d.flach]);
  } finally { s?.ende(); }
}

/** Das Kind übt: umsehen, zur Igelfrau laufen, sie ansprechen. Ohne Zeitdruck, der Rest der Welt bleibt offen. */
export function laufenLernen(w: Welt, erleben: (f: () => Promise<void>) => void) {
  const g = w.gegend, f = igelfrau(w), S = d.schritte; f.visible = true; const tafel = el('div', 'tafel papier', S.umsehen, wurzel), pos = new THREE.Vector3(ZIEL.x, g.hoehe(ZIEL.x, ZIEL.z) + .6, ZIEL.z); tafel.setAttribute('role', 'status');
  let schritt = 0, gedreht = 0, ruhig = 0, alt: number | null = null; const zeig = (n: number) => { schritt = n; tafel.innerHTML = [S.umsehen, S.laufen, S.ansprechen][n]; tafel.classList.remove('neu'); void tafel.offsetWidth; tafel.classList.add('neu'); };
  g.ziele.push({ id: 'igelfrau', text: d.frauKnopf, pos: () => pos, radius: 1, naehe: 3, aktiv: () => w.steuerbar, aktion: () => { tafel.remove(); erleben(async () => { w.steuerbar = false; w.halt(); f.redet = 4; f.jubel = 1; const p = f.position, r = Math.atan2(w.spieler.position.x - p.x, w.spieler.position.z - p.z); f.rotation.y = r; await w.kameraFahrt(new THREE.Vector3(p.x + Math.sin(r) * 2.7 + Math.cos(r) * 2.3, p.y + 1.4, p.z + Math.cos(r) * 2.7 - Math.sin(r) * 2.3), new THREE.Vector3(p.x, p.y + .75, p.z), .9); await sprich(d.frau.map((text: string) => ({ wer: 'Igelfrau', text }))); merken.gesehen('lernen'); }); } });
  g.proBild.push(dt => {
    if (!tafel.isConnected) return; tafel.style.display = w.steuerbar ? '' : 'none'; if (!w.steuerbar) { alt = null; ruhig = 0; return; } if ((ruhig += dt) < 1.6) return; /* Erst zählen, wenn die Kamera wieder hinter dem Kind steht */ const k = w.kamera.position, p = w.spieler.position, a = Math.atan2(k.x - p.x, k.z - p.z), nah = p.distanceTo(f.position);
    if (alt !== null) gedreht += Math.abs(Math.atan2(Math.sin(a - alt), Math.cos(a - alt))); alt = a; if (schritt === 0 && (gedreht > .5 || nah < 8)) zeig(1); if (schritt < 2 && nah < 3) { f.jubel = 1.4; w.funkeln(pos.clone(), 24, 1.6); zeig(2); } else if (schritt === 2 && nah > 5) zeig(1);
  });
  g.aufraeumer.push(() => tafel.remove());
}
