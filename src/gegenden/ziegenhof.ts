// Der Ziegenhof hinter dem Tor der Talwiesen: Station 2, das Geißenhaus und das Tor zum Tiefen Wald.
import * as THREE from 'three';
import begegnungen from '../inhalte/begegnungen.yaml';
import { istFertig } from '../kern/spielstand';
import { BAUTEN } from '../stationen';
import { besuchen, buehneAnmelden, stationEnde } from '../stationen/ablauf';
import { Gegend } from '../welt/gegend';
import { HOF, hofBauen, hofGelaende, hofHoehe, HOFWEG } from '../welt/hof';
import { u } from '../welt/material';
import { tiereLaden } from '../welt/tiere';
import { igelAufstellen, pferdZiel, zielBauer, type Bauplan, type Leitung } from './leitung';

async function bauen() {
  const [t] = await Promise.all([hofBauen(import.meta.env.BASE_URL), tiereLaden(import.meta.env.BASE_URL)]), g = new Gegend('hof'), p = g.physik, b = hofGelaende(); g.gruppe = t.gruppe; g.hoehe = hofHoehe; g.weg = HOFWEG; g.gruppe.userData.hof = t;
  p.boden(b.p, new Uint32Array(b.i)); for (const h of t.hindernisse) p.saeule(h.x, hofHoehe(h.x, h.z), h.z, h.r); for (const q of t.quader) p.kasten(q.x, hofHoehe(q.x, q.z) + q.h / 2 - .5, q.z, q.hx, q.h / 2 + .5, q.hz, { d: q.d, art: q.haus ? 'haus' : 'wand' });
  // Der Rand des Kessels
  for (let i = 0; i < 48; i++) { const w = i / 48 * Math.PI * 2, x = Math.cos(w) * HOF.rand, z = Math.sin(w) * HOF.rand + HOF.mitte.y; p.kasten(x, hofHoehe(x, z), z, .5, 12, 2.9, { d: -w }); }
  p.kasten(0, 2, 31.4, 14, 8, .5); p.kasten(32.4, 2, 2, .5, 8, 14); p.fertig();
  g.eingaenge = { tal: { x: 1.1, z: 21.5, blick: Math.PI }, ziegenhof: { x: .8, z: 9.7, blick: Math.PI }, haus: { x: HOF.haus.x, z: HOF.haus.y + 3.6, blick: 0 }, weide: { x: -5, z: 13, blick: 2.2 }, wald: { x: 22.6, z: 1.6, blick: -Math.PI / 2 } };
  g.aktualisieren = (k, dt) => t.aktualisieren(k, dt); g.dichte = n => t.dichte(n); g.farbe = v => { (t.himmel.material as THREE.ShaderMaterial).uniforms.uFarbe.value = v; t.leben.visible = v > 0; }; return g;
}
function beleben(g: Gegend, l: Leitung) {
  const w = l.w, ziel = zielBauer(g, l), E = begegnungen.entdeckungen, bunt = () => istFertig('ziegenhof'), hof = BAUTEN.find(s => s.id === 'ziegenhof')!;
  for (const x of u.uWellen.value) x.z = -50; g.farbe!(0); if (bunt()) void w.farbwelle(0, 0, 0, 90, true);
  for (const s of BAUTEN) if (s.gegend === g.id) g.aufraeumer.push(buehneAnmelden(s.id, s.buehne(w, g))); g.fadenZiel = () => bunt() ? HOF.wald : HOF.mutter;
  igelAufstellen(g, l, [['hof', -2.8, 19.5, .5], ['wald', 27.2, 5.2, -1.2]]); pferdZiel(g, l);
  ziel('ziegenhof', HOF.mutter.x, HOF.mutter.y, () => bunt() ? '🐐 Zur Geißenmutter' : '🐐 Mit der Geißenmutter sprechen', 3.2, 1.6, .9, () => l.erleben(() => besuchen(hof), () => stationEnde(hof)));
  ziel('zumTal', HOF.tal.x, HOF.tal.y - .8, '🚪 Zurück zu den Talwiesen', 3, 2, 1.6, () => l.reisen('tal', 'tor'));
  const waldZu = l.entdeckung(() => E.waldtorZu); ziel('zumWald', HOF.wald.x - .8, HOF.wald.y, () => bunt() ? '🌲 In den Tiefen Wald gehen' : '🚪 Am Waldtor rütteln', 3, 2, 1.6, () => bunt() ? l.reisen('wald', 'hof') : waldZu());
  const zu = l.entdeckung(() => E.haustuer); ziel('haus', HOF.haus.x, HOF.haus.y + 2.2, () => bunt() ? '🚪 Ins Geißenhaus gehen' : '🚪 An der Haustür klopfen', 2.4, 1.2, 1.2, () => bunt() ? l.reisen('geissenhaus', 'tuer') : zu());
  ziel('huehner', -4.8, 4.6, '🐔 In den Hühnerstall schauen', 2.4, 1, .8, l.entdeckung(() => E.huhn), bunt); ziel('hofbrunnen', 0, 0, '🪣 In den Brunnen schauen', 2.5, 1, 1, l.entdeckung(() => E.hofbrunnen), bunt); ziel('heu', 0, -4.6, '🌾 Am Heu schnuppern', 2.7, 1.3, 1, l.entdeckung(() => E.heu), bunt);
  g.physik.fertig();
}
export const ziegenhof: Bauplan = { bauen, beleben };
