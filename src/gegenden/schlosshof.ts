// Der Dornenweg zu Dornröschens Schloss, die Hecke (Station 7) und dahinter der Schlosshof, den die Kinder Satz für Satz aufwecken.
import * as THREE from 'three';
import { hofWach, SCHLOSSHOF, type Hofort } from '../begegnungen/schlosshof';
import begegnungen from '../inhalte/begegnungen.yaml';
import { istFertig, merken, spiel } from '../kern/spielstand';
import { BAUTEN } from '../stationen';
import { besuchen, buehneAnmelden, stationEnde } from '../stationen/ablauf';
import { Buehne3D, V } from '../stationen/buehne3d';
import type { Hecke3D } from '../stationen/hecke-bild';
import { sprich, warte } from '../ui/ui';
import { taube, type Figur } from '../welt/figuren';
import { bauen, kapsel, kugel, type Teil } from '../welt/formen';
import { LABYRINTH } from '../begegnungen/labyrinth';
import { Gegend } from '../welt/gegend';
import { dornroeschen, koch, koenig, koenigsmutter, kuechenjunge, schlaeft, sterntaler } from '../welt/grimmfiguren';
import { farbMat, u } from '../welt/material';
import { hund } from '../welt/musikanten';
import { hofGelaende, hofHoehe, HOFWEG, schlosshofBauen, SH, type Schlosshof } from '../welt/schlosshof';
import { Tier } from '../welt/tiere';
import { rosenbogen } from '../welt/talzauber';
import type { Welt } from '../welt/welt';
import { igelAufstellen, pferdZiel, zielBauer, type Bauplan, type Leitung } from './leitung';

/** Hier führt ein Rosenbogen durch die rechte Hofmauer in den Schlossgarten. */
const GARTEN = -23.4;
const pi = Math.PI, LIEGT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), .4).multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0))));
async function bauenHof() {
  const t = await schlosshofBauen(import.meta.env.BASE_URL), g = new Gegend('schlosshof'), p = g.physik, b = hofGelaende(), h = hofHoehe; g.gruppe = t.gruppe; g.hoehe = h; g.weg = HOFWEG; g.gruppe.userData.sh = t;
  p.boden(b.p, new Uint32Array(b.i)); for (const q of t.hindernisse) p.saeule(q.x, h(q.x, q.z), q.z, q.r); for (const q of t.quader) p.kasten(q.x, h(q.x, q.z) + q.h / 2 - .5, q.z, q.hx, q.h / 2 + .5, q.hz, { d: q.d, art: q.haus ? 'haus' : 'wand' });
  // Unsichtbare Grenzen: links und rechts vom Weg, hinter dem Eingang und zwischen Hecke und Mauer
  for (const q of HOFWEG) if (q.y > 9 && q.y < 61) for (const s of [-1, 1]) p.kasten(q.x + s * 15, h(q.x + s * 15, q.y), q.y, .5, 12, .8); p.kasten(-10, 4, 60, 17, 8, .5); for (const s of [-1, 1]) p.kasten(s * 14.6, 3, 5, .5, 6, 4.5);
  const k = p.kasten(0, 2, SH.hecke + .3, 2.8, 3, 1.7), koerper = { an: true, schalten(an: boolean) { if (an !== this.an) { this.an = an; p.schalten(k, an); g.wege.leeren(); } } }; g.gruppe.userData.heckenkoerper = koerper; p.fertig();
  g.kamera = { abstand: 5.8, neigung: .24 }; g.eingaenge = { berge: { x: -9.4, z: 51.6, blick: 2.75 }, hecke: { x: -.6, z: 15.4, blick: pi }, hof: { x: 0, z: -2, blick: pi }, schlosstuer: { x: 0, z: -26.4, blick: 0 }, garten: { x: 12.6, z: GARTEN, blick: -pi / 2 }, weide: { x: -7.4, z: 54.6, blick: pi } };
  g.aktualisieren = (c, dt) => t.aktualisieren(c, dt); g.dichte = n => t.dichte(n); g.farbe = v => { (t.himmel.material as THREE.ShaderMaterial).uniforms.uFarbe.value = v; }; return g;
}
/** Wer im Schlosshof schläft, in der Reihenfolge des Erwachens. Die Zahlen sind Kamera und Blickpunkt. */
const BLICK: [THREE.Vector3, THREE.Vector3][] = [
  [V(6.6, 2.2, -3.6), V(11.6, 1.3, -7.4)], [V(4.4, 1.7, -8.4), V(6.6, .45, -12.6)], [V(6, 3.2, -1.6), V(11.4, 3.4, -5.8)], [V(-7.4, 2, -4.4), V(-10.9, 1.15, -8.2)], [V(-7.2, 1.9, -7.4), V(-10, .95, -11.6)], [V(4.6, 2.1, -14.4), V(8, 1.35, -19.6)], [V(-5.2, 2.5, -14.8), V(-8.2, 1, -20)], [V(0, 5, -.7), V(0, 4.8, -20)]];
class Hof3D extends Buehne3D implements Hofort {
  private sh: Schlosshof; private pferd: Tier; private hunde: Figur[]; private tauben: Figur[]; private koch: Figur; private junge: Figur; private koenig: Figur; private koenigin: Figur; private rose: Figur; private wach = 0; private flug = 0;
  constructor(w: Welt, g: Gegend, private hecke: Hecke3D) {
    super(w, g, 'hecke'); this.sh = g.gruppe.userData.sh; const st = <T extends Figur>(f: T, x: number, z: number, b: number, y?: number, fest = true) => { g.figur(f, x, z, b, y, fest); f.userData.starr = true; return f; };
    this.pferd = st(new Tier('pferd', false, 'schimmel'), 11.6, -7.4, -1.1); this.pferd.grast = false; this.pferd.bewegung = () => { if (this.wach < 1) for (const n of ['Neck1', 'Neck2', 'Neck3']) this.pferd.knochen[n]?.rotateX(-.24); }; this.hunde = [st(hund(), 6.4, -12.6, -.6), st(hund(), 7.9, -13.7, .3)];
    this.tauben = [0, 1, 2, 3].map(i => { const f = st(taube(), 11 + i * .85, -5.4 - (i % 2) * .5, -.7 + i * .3, 3.4 + (11 + i * .85 - 13) * .15, false), alt = f.bewegung; f.bewegung = (q, dt) => { if (this.wach < 3) { q.teile.kopf.rotation.set(.35, 2.5, 0); q.teile.koerper.rotation.x = 0; return; } q.teile.kopf.rotation.set(0, 0, 0); alt?.(q, dt); }; return f; });
    this.koch = st(koch(), -10.9, -8.3, .95); this.junge = st(kuechenjunge(), -9.35, -11.5, -1.2); const T = SH.thron, s = Math.sin(-.45), c = Math.cos(-.45); const vor = (x: number, z: number): [number, number] => [T.x + x * c + z * s, T.y - x * s + z * c]; this.koenig = st(koenig(), ...vor(-.85, .7), -.45, .3); this.koenigin = st(koenigsmutter(), ...vor(.85, .7), -.45, .3); this.rose = st(dornroeschen(), SH.bett.x, SH.bett.y, .4, 0, false); this.ruhe();
    g.proBild.push(dt => { if (this.wach < 3) return; this.flug += dt; this.tauben.forEach((f, i) => { const a = this.flug * .55 + i * 1.57, r = 7 + i * 1.1; f.userData.flug = 1; const e = Math.min(1, this.flug / 4), v = e * e * (3 - 2 * e), x = 11 + i * .85; f.position.set(x + (Math.sin(a) * r - x) * v, 3.4 + (x - 13) * .15 + (3 + Math.sin(this.flug * .8 + i * 2) * .7) * Math.min(1, this.flug), -5.4 + (-7.6 + Math.cos(a) * r) * v); f.rotation.y = e < 1 ? -1.9 : a + pi / 2; }); });
  }
  private bettplatz(v: number) { const f = this.rose, b = SH.bett, s = Math.sin(.4), c = Math.cos(.4), auf = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), .5), a = V(b.x + .45 * c, .95, b.y - .45 * s), z = V(b.x + .55 * c + 2.7 * s, 0, b.y - .55 * s + 2.7 * c); f.position.lerpVectors(a, z, v); f.position.y += Math.sin(v * pi) * .5; f.quaternion.copy(LIEGT).slerp(auf, v); f.children[0].visible = v > .95; f.userData.liegt = 1 - v; }
  /** Stellt alles so hin, als wären n Gruppen wach. */
  private stand(n: number) {
    this.wach = n; const S = this.sh; for (const h of this.hunde) (h as Tier).haltung = n >= 2 ? '' : 'Death'; if (n < 3) { this.flug = 0; this.tauben.forEach((f, i) => { f.userData.flug = 0; const x = 11 + i * .85; f.position.set(x, 3.4 + (x - 13) * .15, -5.4 - (i % 2) * .5); f.rotation.y = -.7 + i * .3; }); }
    schlaeft(this.koch, n < 4); S.feuer(n >= 4); schlaeft(this.junge, n < 5); this.junge.rotation.y = n < 5 ? -1.2 : .35; schlaeft(this.koenig, n < 6); schlaeft(this.koenigin, n < 6); schlaeft(this.rose, n < 7); this.bettplatz(n >= 7 ? 1 : 0); S.wasser(n >= 8); S.fest(n >= 8);
  }
  ruhe() { this.stand(hofWach() ? 8 : 0); for (const f of [this.koch, this.junge, this.koenig, this.koenigin, this.rose]) f.jubel = 0; }
  async ansicht(n: string, panel: boolean) {
    const w = this.w; this.nr++; this.bild = n; w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; this.rufeWeg(); const s = w.spieler; s.visible = true; s.tempo = 0;
    if (n === 'hof') { s.position.set(-.6, 0, -6.6); s.rotation.set(0, pi, 0); await w.kameraFahrt(...BLICK[7], 1.4); return; }
    if (n === 'schluss') { this.hin(this.hecke.prinz, SH.bett.x + 3, SH.bett.y + 2.6, -.2); s.position.set(-3.8, 0, -16); s.rotation.set(0, -2.1, 0); await w.kameraFahrt(V(-3.6, 2.3, -11.6), V(-6.6, 1.3, -18), 1.5); return; }
    this.hin(this.hecke.frau, -2.7, -8.6, .5); s.position.set(-4.3, 0, -7.3); s.rotation.set(0, 2.2, 0); await w.kameraFahrt(V(.4, 2.2, -3.6), V(-2, 1.5, -9.6), 1.4);
  }
  redet(wer: string) { const rose = wer.includes('Dorn'), f = rose ? this.rose : this.hecke.frau; f.redet = 2.6; if (this.bild === 'schluss' && !rose) { this.hin(f, SH.bett.x + .4, SH.bett.y + 4.6, 1); f.redet = 2.6; } }
  async stufe(n: number, sofort: boolean) {
    const w = this.w, m = ++this.nr, naechste = async () => { if (m === this.nr && n < 7) await w.kameraFahrt(...BLICK[n], 1.6); }; if (sofort) { this.stand(n); await naechste(); return; } if (!n) return;
    const [k, z] = BLICK[n - 1]; await w.kameraFahrt(k, z, .7); if (m !== this.nr) return; w.funkeln(z.clone().setY(z.y + .5), 60, 2.4); this.ruf(SCHLOSSHOF.rufe[n - 1], () => z.clone().setY(z.y + 1.5), 2.6);
    if (n === 7) { this.wach = 7; schlaeft(this.rose, false); await this.zeit(1.6, t => this.bettplatz(t * t * (3 - 2 * t))); if (m !== this.nr) { this.stand(n); return; } } this.stand(n); const F = [[this.pferd], this.hunde, [], [this.koch], [this.junge], [this.koenig, this.koenigin], [this.rose], [this.pferd, ...this.hunde, this.koch, this.junge, this.koenig, this.koenigin, this.rose, w.spieler]][n - 1]; for (const f of F) f.jubel = 1.8;
    if (n === 8) { for (let i = 0; i < 5; i++) setTimeout(() => { if (m === this.nr) w.funkeln(V((i - 2) * 4, 6.5 + (i % 2) * 2, -16), 60, 4); }, i * 450); return; } await this.zeit(3.4, () => {}); await naechste();
  }
  ende() { this.nr++; this.bild = ''; this.rufeWeg(); this.ruhe(); this.hecke.nachher(); const s = this.w.spieler.position; this.w.setzen(s.z < -13 ? -3.6 : .6, s.z < -13 ? -15 : -6.2, pi); this.w.kameraFolgen(); this.w.spieler.visible = true; this.w.steuerbar = true; }
}
function beleben(g: Gegend, l: Leitung) {
  const w = l.w, ziel = zielBauer(g, l), E = begegnungen.entdeckungen, bunt = () => istFertig('hecke'), station = BAUTEN.find(s => s.id === 'hecke')!, sh: Schlosshof = g.gruppe.userData.sh, h = hofHoehe;
  // Blaue Stunde mit Sternen. Beim Verlassen gilt wieder das alte Licht.
  const f = w.szene.fog as THREE.Fog, H = w.himmelslicht, S = w.sonne, alt = [f.near, f.far, f.color.getHex(), H.color.getHex(), H.groundColor.getHex(), S.color.getHex(), S.intensity, H.intensity] as const;
  f.near = 45; f.far = 190; f.color.set('#a99ac4'); H.color.set('#d6d2ff'); H.groundColor.set('#a48fa8'); H.intensity = 2; S.color.set('#ffd6b0'); S.intensity = 2;
  g.aufraeumer.push(() => { f.near = alt[0]; f.far = alt[1]; f.color.setHex(alt[2]); H.color.setHex(alt[3]); H.groundColor.setHex(alt[4]); S.color.setHex(alt[5]); S.intensity = alt[6]; H.intensity = alt[7]; });
  for (const x of u.uWellen.value) x.z = -50; g.farbe!(0); if (bunt()) void w.farbwelle(0, 0, SH.hecke, 130, true);
  const b = station.buehne(w, g) as Hecke3D, hof = new Hof3D(w, g, b); g.aufraeumer.push(buehneAnmelden('hecke', b)); g.fadenZiel = () => !bunt() ? new THREE.Vector2(-.3, 14.4) : !hofWach() ? new THREE.Vector2(-1.6, -6.8) : new THREE.Vector2(1.6, -26.4);
  igelAufstellen(g, l, [['dornenweg', -12.4, 51.4, .8], ['schlosstor', 4.6, -26.2, -.4]]); pferdZiel(g, l);
  const mitte = new THREE.Vector3(); g.ziele.push({ id: 'hecke', text: () => bunt() ? '🌹 Mit dem Königssohn sprechen' : '🌹 Dem Königssohn helfen', radius: 1.4, naehe: 4.4, pos: () => mitte.copy(b.ort()).setY(b.ort().y + 1), aktiv: () => !l.beschaeftigt(), aktion: () => l.erleben(() => besuchen(station), () => stationEnde(station)) });
  { const frau = new THREE.Vector3(); g.ziele.push({ id: 'schlosshof', text: () => hofWach() ? SCHLOSSHOF.knopfWach : SCHLOSSHOF.knopf, radius: 1.3, naehe: 3.8, pos: () => frau.copy(b.frau.position).setY(1.1), aktiv: () => bunt() && !l.beschaeftigt(), aktion: () => l.erleben(() => l.schlosshof(hof), () => hof.ende()) }); }
  ziel('zumBerg', SH.tor.x, SH.tor.y - .4, '🚪 Zurück in die Zauberberge', 3, 2, 1.6, () => l.reisen('zauberberge', 'schloss'));
  /** Kamerafahrt, danach geschieht etwas, danach spricht jemand. */
  const schau = (k: THREE.Vector3, z: THREE.Vector3, tun: () => Promise<void> | void, zeile: () => any, ohneKind = true) => () => l.erleben(async () => { w.steuerbar = false; w.halt(); if (ohneKind) w.spieler.visible = false; await w.kameraFahrt(k, z, 1.2); await tun(); await sprich(zeile(), 'Aha!'); });
  const P = (x: number, y: number, z: number) => V(x, h(x, z) + y, z);
  { const { x, y: z } = SH.teich; ziel('froschteich', x - 1.6, z + .8, '🐸 Den Frosch am Teich begrüßen', 3, 1.4, .5, schau(V(x - 4.6, 1.7, z + 2.8), V(x - .5, .1, z + .4), () => w.funkeln(V(x - .9, .4, z + .7), 20, 1.2), () => E.froschteich)); }
  { const { x, y: z } = SH.tisch; ziel('teller', x + 1.6, z + .6, '🍽️ Den gedeckten Tisch ansehen', 3.4, 1.4, 1, schau(P(x + 4.2, 3.4, z + 2.4), P(x, .8, z), async () => { w.funkeln(P(x, 1.2, z), 50, 2); await warte(.5); }, () => E.teller)); }
  { const { x, y: z } = SH.raeder; ziel('spinnraeder', x - 1, z, '🕸️ Die verkohlten Spinnräder ansehen', 3, 1.4, 1, schau(P(x - 4.6, 2.1, z + 1.6), P(x, .7, z), () => {}, () => E.spinnraeder)); }
  { const { x } = SH.schilde, z = SH.hecke + 1.4; ziel('schilde', x, z + .4, '🛡️ Die Schilde in der Hecke ansehen', 3, 1.6, 1.4, schau(P(x - 1.4, 2.2, z + 6), P(x, 1.5, z), () => {}, () => bunt() ? E.schildeBunt : E.schilde)); }
  ziel('schlossbrunnen', SH.brunnen.x + 1.4, SH.brunnen.y + 1, '⛲ Den Brunnen ansehen', 3, 1.4, 1.4, schau(V(3.6, 2.3, -6.6), V(0, 1.5, -11), () => {}, () => hofWach() ? E.schlossbrunnenWach : E.schlossbrunnen), bunt);
  ziel('herd', SH.herd.x + 1.4, SH.herd.y + 1.6, '🔥 Die Feuerstelle ansehen', 2.6, 1.2, 1.1, schau(V(-8, 2.1, -4), V(-12.4, 1.2, -8.8), () => {}, () => hofWach() ? E.herdWach : E.herd), bunt);
  // Bei den Brüdern Grimm schlafen sogar die Fliegen an der Wand.
  { const x = -SH.breit + .52, z = -16.7, l2: Teil[] = [{ g: kugel(.1, 12, 9), f: '#3f3a52', f2: '#26222f', p: [.06, 0, 0], s: [.75, 1.4, .9] }, { g: kugel(.075, 12, 9), f: '#4a4560', p: [.07, .17, 0] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(.036, 9, 7), f: '#c8443c', p: [.1, .2, s * .045] }, { g: kugel(.1, 10, 7), f: '#cfe6f2', f2: '#9fc0d4', p: [.12, -.06, s * .07], s: [.12, 1.5, .6], r: [s * .3, 0, 0] }, ...[-1, 0, 1].map((k): Teil => ({ g: kapsel(.009, .16), f: '#26222f', p: [.03, k * .07, s * .13], r: [pi / 2 + k * .4 * s, 0, 0] }))])]; const m = new THREE.Mesh(bauen(l2), farbMat()); m.position.set(x, 1.7, z); m.scale.setScalar(1.35); g.gruppe.add(m); g.proBild.push(() => { m.rotation.x = hofWach() ? Math.sin(performance.now() / 260) * .12 : .3; });
    ziel('fliege', x + .8, z, '🪰 Die Fliege an der Wand ansehen', 2, .8, 1.7, schau(V(x + 2.2, 1.9, z + .9), V(x, 1.65, z), () => {}, () => hofWach() ? E.fliegeWach : E.fliege), bunt, 0); }
  const durchsSchluesselloch = schau(V(1.6, 2.6, SH.schloss + 5), V(0, 2.2, SH.schloss), async () => { w.funkeln(V(0, 2, SH.schloss + .4), 40, 1.2); await warte(.4); }, () => E.schlosstuer);
  ziel('schlosstuer', 0, SH.schloss + 2.8, '👑 Ins Schloss gehen', 3, 1.6, 2, () => { if (spiel.stand.gesehen.includes('schluesselloch')) return l.reisen('schloss', 'tor'); merken.gesehen('schluesselloch'); durchsSchluesselloch(); }, bunt);
  // In der Sternennacht vor dem Schloss: das Sterntaler-Mädchen
  { const st = g.figur(sterntaler(), -3.5, -23.2, .5), p = V(-3.5, 0, -23.2); st.userData.starr = true; ziel('sterntaler', -3.5, -23.2, '🌠 Mit dem Sterntaler-Mädchen sprechen', 3, 1.2, 1.1, () => l.erleben(async () => { w.steuerbar = false; w.halt(); st.redet = 4; w.spieler.visible = false; await w.kameraFahrt(V(-1.9, 1.6, -20.1), V(-3.4, 1.3, -23.2), 1.2); for (let i = 0; i < 9; i++) setTimeout(() => w.funkeln(p.clone().add(V((i % 3 - 1) * .8, 3.4 - i * .25, .3)), 16, .9), i * 160); st.jubel = 1.6; await sprich(E.sterntaler, 'Aha!'); }), bunt); }
  // Der Rosenbogen zum Labyrinth. Dahinter sieht man die Hecken.
  { const x = SH.breit - .62, b = new THREE.Mesh(rosenbogen(), farbMat()); b.position.set(x - .3, 0, GARTEN); b.rotation.y = -pi / 2; b.scale.setScalar(.92); b.castShadow = true; g.gruppe.add(b); const t: Teil[] = [{ g: new THREE.BoxGeometry(.1, 3.3, 3), f: '#f3dcae', f2: '#e4c48e', p: [0, 1.65, 0] }, ...[-1, 1].flatMap(s => [0, 1, 2].map((i): Teil => ({ g: new THREE.IcosahedronGeometry(.62 - i * .12, 1), f: ['#79ab4f', '#6a9c4a', '#5c8c46'][i], f2: '#3c6a3a', p: [-.08, .5 + i * .72, s * (1.25 - i * .12)], s: [.25, 1, 1] }))), { g: new THREE.BoxGeometry(.06, .9, 1.7), f: '#5c8c46', f2: '#3c6a3a', p: [-.08, .9, 0] }]; const m = new THREE.Mesh(bauen(t), farbMat()); m.position.set(x, 0, GARTEN); g.gruppe.add(m); }
  ziel('labyrinth', SH.breit - 1.6, GARTEN, LABYRINTH.tor, 3, 1.6, 1.6, () => l.reisen('labyrinth', 'tor'), bunt, 0);
  g.proBild.push(() => sh.zauber(bunt())); g.physik.fertig();
}
export const schlosshof: Bauplan = { bauen: bauenHof, beleben };
