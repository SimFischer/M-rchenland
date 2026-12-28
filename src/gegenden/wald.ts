// Der Tiefe Wald hinter dem Ziegenhof: Station 3, Großmutters Haus, die Eule und der Weg tiefer hinein.
import { waldfee } from '../welt/grimmfiguren';
import * as THREE from 'three';
import { TIERMAERCHEN } from '../begegnungen/tiermaerchen';
import begegnungen from '../inhalte/begegnungen.yaml';
import { istFertig, spiel } from '../kern/spielstand';
import { BAUTEN } from '../stationen';
import { besuchen, buehneAnmelden, stationEnde } from '../stationen/ablauf';
import { Gegend } from '../welt/gegend';
import { u } from '../welt/material';
import { tiereLaden } from '../welt/tiere';
import { WALD, waldBauen, waldGelaende, waldHoehe, WALDWEG, type Wald } from '../welt/wald';
import { eule, euleSchlaeft } from '../welt/waldfiguren';
import { WALDSUCHE } from '../begegnungen/waldsuche';
import { fundstuecke } from './waldfunde';
import { erzaehlerAufstellen } from './taltiere';
import { waldtiere } from './waldtiere';
import { baumZiel, igelAufstellen, pferdZiel, zielBauer, type Bauplan, type Leitung } from './leitung';

async function bauen() {
  const [t] = await Promise.all([waldBauen(import.meta.env.BASE_URL), tiereLaden(import.meta.env.BASE_URL)]), g = new Gegend('wald'), p = g.physik, b = waldGelaende(); g.gruppe = t.gruppe; const s = t.steg, sc = Math.cos(s.d), ss = Math.sin(s.d); g.hoehe = (x, z) => { const a = x - s.x, b = z - s.z, l = waldHoehe(x, z); return Math.abs(a * sc - b * ss) < 2.3 && Math.abs(a * ss + b * sc) < 1.15 ? Math.max(l, s.y) : l; }; g.weg = WALDWEG; g.gruppe.userData.wald = t;
  p.boden(b.p, new Uint32Array(b.i)); p.kasten(s.x, s.y - .08, s.z, 2.35, .08, 1.15, { d: s.d, art: 'boden' }); for (const h of t.hindernisse) p.saeule(h.x, waldHoehe(h.x, h.z), h.z, h.r); for (const q of t.quader) p.kasten(q.x, waldHoehe(q.x, q.z) + q.h / 2 - .5, q.z, q.hx, q.h / 2 + .5, q.hz, { d: q.d, art: q.haus ? 'haus' : 'wand' });
  for (let i = 0; i < 48; i++) { const w = i / 48 * Math.PI * 2, x = Math.cos(w) * WALD.rand, z = Math.sin(w) * WALD.rand; p.kasten(x, waldHoehe(x, z), z, .5, 12, 2.9, { d: -w }); } p.kasten(-32.4, 2, 7, .5, 8, 14); p.kasten(28.6, 2, 11, .5, 8, 7); p.fertig();
  g.eingaenge = { hof: { x: -24, z: 9.4, blick: Math.PI / 2 }, waldweg: { x: 1, z: 7.2, blick: 2.6 }, haus: { x: WALD.haus.x - .1, z: WALD.haus.y + 4.4, blick: 0 }, weide: { x: -5.5, z: 9.6, blick: 1.2 }, tiefer: { x: 17.2, z: 7.7, blick: -1.6 } };
  g.aktualisieren = (k, dt) => t.aktualisieren(k, dt); g.dichte = n => t.dichte(n); g.farbe = v => { (t.himmel.material as THREE.ShaderMaterial).uniforms.uFarbe.value = v; }; return g;
}
function beleben(g: Gegend, l: Leitung) {
  const w = l.w, ziel = zielBauer(g, l), E = begegnungen.entdeckungen, bunt = () => istFertig('waldweg'), station = BAUTEN.find(s => s.id === 'waldweg')!, wald: Wald = g.gruppe.userData.wald;
  // Dichter Dunst zwischen den Stämmen. Beim Verlassen gilt wieder die weite Sicht.
  const f = w.szene.fog as THREE.Fog, alt = [f.near, f.far, f.color.getHex()] as const; f.near = 13; f.far = 74; f.color.set('#cfd8c4'); g.aufraeumer.push(() => { f.near = alt[0]; f.far = alt[1]; f.color.setHex(alt[2]); });
  for (const x of u.uWellen.value) x.z = -50; g.farbe!(0); wald.bunt(bunt() ? 1 : 0); if (bunt()) void w.farbwelle(0, 2, 0, 90, true);
  for (const s of BAUTEN) if (s.gegend === g.id) g.aufraeumer.push(buehneAnmelden(s.id, s.buehne(w, g))); g.fadenZiel = () => !bunt() ? WALD.rot : !spiel.stand.seiten.includes(8) ? new THREE.Vector2(WALD.haus.x, WALD.haus.y + 2.6) : WALD.tiefer;
  igelAufstellen(g, l, [['waldrand', -24.4, 12.2, -2.4], ['waldende', 23.4, 7, -.9]]); pferdZiel(g, l);
  ziel('waldweg', WALD.rot.x, WALD.rot.y, () => bunt() ? '🧺 Zu Rotkäppchen' : '🧺 Mit Rotkäppchen sprechen', 3.2, 1.4, .9, () => l.erleben(() => besuchen(station), () => stationEnde(station)));
  ziel('zumHof', WALD.hof.x + .8, WALD.hof.y, '🚪 Zurück zum Ziegenhof', 3, 2, 1.6, () => l.reisen('hof', 'wald'));
  ziel('zumKnusperwald', WALD.tiefer.x - .2, WALD.tiefer.y, '🍪 Dem Lebkuchenduft folgen', 3.4, 2, 1.6, () => l.reisen('knusperwald', 'wald'), bunt);
  const zu = l.entdeckung(() => E.haustuerWald); ziel('grossmutterhaus', WALD.haus.x, WALD.haus.y + 2.2, () => bunt() ? '🚪 In Großmutters Haus gehen' : '🚪 An der Tür lauschen', 2.4, 1.2, 1.2, () => bunt() ? l.reisen('grossmutterhaus', 'tuer') : zu());
  for (const [id, o, text, r, y] of [['waldschild', WALD.schild, '🪧 Wegweiser lesen', 1.1, 1.5], ['spuren', WALD.spuren, '🐾 Spuren untersuchen', 1.2, .2], ['blumen', WALD.blumen, '🌼 Blumen ansehen', 2, .4], ['jahresringe', WALD.stumpf, '🪵 Baumstumpf untersuchen', 1, .6], ['pilzkreis', WALD.pilze, '🍄 Pilzkreis ansehen', 1.5, .3], ['kruemel', WALD.kruemel, '🍞 Krümel untersuchen', 1, .2]] as [string, THREE.Vector2, string, number, number][]) ziel(id, o.x, o.y, text, id === 'blumen' ? 3.6 : 2.4, r, y, l.entdeckung(() => E[id + (bunt() && E[id + 'Fertig'] ? 'Fertig' : '')]));
  // Die Eule verschläft den Fluch. Danach erzählt sie ihr Märchen.
  const { x: ex, y: ez } = WALD.eule, vogel = g.figur(eule(), ex, ez, .45, waldHoehe(ex, ez) + 1.56, false), mitte = vogel.position.clone().setY(vogel.position.y + .5), schlaf = l.entdeckung(() => E.euleSchlaeft); g.proBild.push(() => euleSchlaeft(vogel, !bunt()));
  const sicht = async (panel: boolean) => { w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; await w.kameraFahrt(new THREE.Vector3(ex + 1.9, mitte.y + .35, ez + 3.1), new THREE.Vector3(ex, mitte.y - .1, ez), 1.1); };
  g.ziele.push({ id: 'eule', text: () => bunt() ? TIERMAERCHEN.eule.knopf : '🦉 Die Eule ansehen', radius: 1, naehe: 3, pos: () => mitte, aktiv: () => !l.beschaeftigt(), aktion: () => bunt() ? l.erleben(() => l.tier('eule', { sicht, freut: () => { vogel.jubel = 1.5; w.funkeln(mitte.clone(), 24, 1.6); } })) : schlaf() });
  // Feenlichtung, alter Baum, Bach, Waldtiere und die verlorenen Dinge
  const fx = WALD.fee.x, fz = WALD.fee.y; for (const [id, x, z, text, n, r, y] of [['pilzhaus', fx - 3, fz + 2.2, '🍄 Am Pilzhaus lauschen', 2, 1, .8], ['bach', WALD.bruecke.x + 2.6, WALD.bruecke.y + 1.4, '💧 Dem Bach zuhören', 1.7, .8, .2]] as [string, number, number, string, number, number, number][]) ziel(id, x, z, text, n, r, y, l.entdeckung(() => E[id])); baumZiel(g, l, 'altbaum', WALD.altbaum, 2.75, () => bunt() ? E.altbaum : E.altbaumGrau);
  const fee = g.figur(waldfee(), fx + .4, fz + .4, Math.PI), boden = fee.position.y, gesicht = new THREE.Vector3(fee.position.x, boden + 1.1, fee.position.z); g.proBild.push(() => { fee.visible = bunt(); if (fee.visible) { const s = w.spieler.position, d = Math.hypot(s.x - fee.position.x, s.z - fee.position.z), r = (d < 7 ? Math.atan2(s.x - fee.position.x, s.z - fee.position.z) : Math.PI) - fee.rotation.y; fee.rotation.y += Math.atan2(Math.sin(r), Math.cos(r)) * .06; } fee.position.y = boden + .16 + Math.sin(u.uZeit.value * 1.7) * .06; });
  const feenblick = async (panel: boolean) => { w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; const s = w.spieler.position, a = Math.atan2(s.x - gesicht.x, s.z - gesicht.z), f = [a - .95, a + .95].sort((x, y) => Math.cos(y - Math.PI) - Math.cos(x - Math.PI))[0]; await w.kameraFahrt(new THREE.Vector3(gesicht.x + Math.sin(f) * 3, gesicht.y + .35, gesicht.z + Math.cos(f) * 3), gesicht, 1.1); }; g.ziele.push({ id: 'waldfee', text: WALDSUCHE.knopf, radius: 1.2, naehe: 3, pos: () => gesicht, aktiv: () => !l.beschaeftigt() && bunt(), aktion: () => l.erleben(() => l.waldfee({ sicht: feenblick, freut: () => { fee.jubel = 1.5; w.funkeln(gesicht.clone(), 30, 2); } })) });
  erzaehlerAufstellen(g, l, 'reh', 8.8, 6, -2.29, bunt); waldtiere(g, l, [[-20, 9.5], [-5, 11], [7, 10], [2, 19], [-7, -4], [18, 0]], bunt); fundstuecke(g, l); g.physik.fertig();
}
export const wald: Bauplan = { bauen, beleben };
