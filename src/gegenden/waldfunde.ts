// Stellt die Fundstücke der Waldsuche in einer Gegend auf. Orte und Texte: inhalte/waldsuche.yaml
import * as THREE from 'three';
import { dingFinden, hatDing, WALDSUCHE, type Ding } from '../begegnungen/waldsuche';
import type { Gegend } from '../welt/gegend';
import { fundlicht, fundstueck } from '../welt/waldzauber';
import { einstellungen } from '../kern/spielstand';
import type { Leitung } from './leitung';
export function fundstuecke(g: Gegend, l: Leitung) {
  const w = l.w; for (const x of WALDSUCHE.dinge as Ding[]) {
    if (x.gegend !== g.id) continue; const stein = fundstueck('leer'), y = g.hoehe(x.x, x.z); stein.position.set(x.x, y, x.z); stein.scale.setScalar(1.24); g.gruppe.add(stein); g.physik.saeule(x.x, y, x.z, .42, .7); if (hatDing(x.id)) continue; const m = fundstueck(x.id), p = new THREE.Vector3(x.x, g.hoehe(x.x, x.z), x.z), oben = p.clone().setY(p.y + .4); m.position.copy(p); m.scale.setScalar(1.6); const L = fundlicht(); L.G.position.copy(p); g.gruppe.add(m, L.G); let bald = Math.random() * 2, z = Math.random() * 6;
    g.proBild.push(dt => { L.G.visible = m.visible && w.steuerbar; if (!m.visible) return; L.zeigen(z += dt, p.distanceTo(w.spieler.position), w.kamera.position, einstellungen.ruhig); m.rotation.y += dt * .35; if ((bald -= dt) < 0 && p.distanceTo(w.spieler.position) < 24) { bald = 1.2; w.funkeln(oben, 7, 1.3); } });
    g.ziele.push({ id: 'fund-' + x.id, text: WALDSUCHE.aufheben, radius: .8, naehe: 2, pos: () => oben, aktiv: () => !l.beschaeftigt() && m.visible, aktion: () => l.erleben(async () => { w.steuerbar = false; w.halt(); m.scale.setScalar(1.1); const s = w.spieler.position, r = Math.atan2(s.x - p.x, s.z - p.z) + 2.5; // Das Kind steht hinter dem Fund und verdeckt ihn nicht.
       await w.kameraFahrt(new THREE.Vector3(p.x + Math.sin(r) * 1.55, p.y + 1.2, p.z + Math.cos(r) * 1.55), oben, .8); await dingFinden(x); m.visible = false; w.spieler.jubel = 1.5; w.funkeln(oben, 40, 2.4); }) });
  }
}
