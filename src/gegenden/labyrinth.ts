// Das Rosenlabyrinth im Schlossgarten: freiwillig, sechs Gabelungen, in der Mitte wartet das Flügelpferd. Texte: inhalte/labyrinth.yaml
import * as THREE from 'three';
import { irrgartenBeleben, LABYRINTH, labyrinthGeschafft } from '../begegnungen/labyrinth';
import { merken, sichern, spiel } from '../kern/spielstand';
import { sprich, waehlen } from '../ui/ui';
import { rosenprinz } from '../welt/grimmfiguren';
import { blickNach, irrgartenBauen, ortVon, planen, type Irrgarten } from '../welt/irrgarten';
import { u } from '../welt/material';
import { figurenLaden } from '../welt/modellfigur';
import { Tier, tiereLaden } from '../welt/tiere';
import { zielBauer, type Bauplan } from './leitung';

const SAAT = 2026, PLAN = planen(LABYRINTH.hauptspiel.length, 12, 11, SAAT);
export const labyrinth: Bauplan = {
  async bauen() { await Promise.all([figurenLaden(import.meta.env.BASE_URL), tiereLaden(import.meta.env.BASE_URL)]); return irrgartenBauen('labyrinth', PLAN, SAAT); },
  beleben(g, l) {
    const w = l.w, ziel = zielBauer(g, l), I: Irrgarten = g.gruppe.userData.irrgarten, m = ortVon(I.plan, I.plan.ziel), s = ortVon(I.plan, I.plan.start), kennt = labyrinthGeschafft(), n = kennt ? LABYRINTH.hauptspiel.length : spiel.stand.gesehen.filter(x => x.startsWith('labyrinth-')).length;
    for (const x of u.uWellen.value) x.z = -50; void w.farbwelle(0, 0, -8, 500, true); // Der Garten hinter der Hecke ist schon frei von Tinte.
    const wirt = g.figur(rosenprinz(), s.x + 1.5, s.z - .6, -.75), reden = () => l.erleben(async () => { w.steuerbar = false; w.halt(); w.spieler.visible = false; const p = wirt.position, r = wirt.rotation.y; wirt.redet = 4; await w.kameraFahrt(new THREE.Vector3(p.x + Math.sin(r) * 2.7, 1.7, p.z + Math.cos(r) * 2.7), new THREE.Vector3(p.x, 1.25, p.z), .9); await sprich(LABYRINTH.anfang); merken.gesehen('labyrinthwirt'); }); wirt.userData.starr = true;
    ziel('wirt', wirt.position.x, wirt.position.z, '🌹 Mit dem Rosenprinzen sprechen', 2.2, 1, 1.1, reden); if (!spiel.stand.gesehen.includes('labyrinthwirt')) { let los = false; g.proBild.push(() => { if (!los && w.steuerbar && !l.beschaeftigt()) { los = true; reden(); } }); }
    ziel('hinaus', s.x, s.z + 2, LABYRINTH.zurueck, 1.5, 1.2, 1.4, () => l.reisen('schlosshof', 'garten'));
    // In der Mitte
    const d = PLAN.gabeln[PLAN.gabeln.length - 1].ausgaenge.find(a => a.ok)!.d, vor = new THREE.Vector3(Math.sin(blickNach(d)), 0, Math.cos(blickNach(d))), quer = new THREE.Vector3(vor.z, 0, -vor.x), pferd = new Tier('pferd', false, 'fluegel+rosen+goldzaum'), ph = m.clone().addScaledVector(quer, 3.6).addScaledVector(vor, 1.2); g.figur(pferd, ph.x, ph.z, Math.atan2(-vor.x - quer.x * .9, -vor.z - quer.z * .9)); pferd.grast = false;
    const bonus = () => { sichern(); location.href = `${import.meta.env.BASE_URL}labyrinth.html?platz=${spiel.platz}`; };
    ziel('irrgarten', m.x, m.z, LABYRINTH.bonus, 3.4, 1.4, 1.6, bonus, labyrinthGeschafft); ziel('heim', ph.x, ph.z, LABYRINTH.zurueck, 2.6, 1.6, 1.2, () => l.reisen('schlosshof', 'garten'), labyrinthGeschafft);
    irrgartenBeleben(g, { w, fragen: LABYRINTH.hauptspiel, geloest: n, beschaeftigt: l.beschaeftigt, erleben: l.erleben, beiGabel: i => merken.gesehen('labyrinth-' + i), beiZiel: () => { if (kennt) return; l.erleben(async () => {
      w.steuerbar = false; w.halt(); w.spieler.visible = false; const p = pferd.position, r = pferd.rotation.y, prinz = wirt.position; prinz.copy(m).addScaledVector(quer, -2.6).addScaledVector(vor, .9); wirt.rotation.y = Math.atan2(-vor.x + quer.x * .7, -vor.z + quer.z * .7); wirt.redet = 5;
      await w.kameraFahrt(m.clone().addScaledVector(vor, -5.6).setY(2.6), m.clone().addScaledVector(vor, .8).setY(1.4), 1.6); await sprich(LABYRINTH.ziel[0]);
      pferd.jubel = 2.4; w.funkeln(p.clone().setY(2), 90, 3); await w.kameraFahrt(new THREE.Vector3(p.x + Math.sin(r - .5) * 5.4, 2.1, p.z + Math.cos(r - .5) * 5.4), new THREE.Vector3(p.x, 1.45, p.z), 1.4); w.funkeln(p.clone().setY(2.2), 90, 3); await sprich(LABYRINTH.ziel[1]);
      merken.gesehen('labyrinth'); await l.labyrinth(); if (await waehlen('', LABYRINTH.zielWieder[0].text, [['bonus', LABYRINTH.bonus], ['spaeter', 'Später']]) === 'bonus') bonus();
    }, () => { w.kameraFolgen(); w.spieler.visible = true; w.setzen(m.x - vor.x * 3.4, m.z - vor.z * 3.4, blickNach(d)); w.steuerbar = true; }); } }); g.physik.fertig();
  },
};
