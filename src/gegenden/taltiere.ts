// Tiere im Tal und alle Tiere, die an ihrem Ort ein Märchen erzählen. Sie kommen mit den Farben zurück. Texte: inhalte/begegnungen.yaml
import * as THREE from 'three';
import { kenntMaerchen, TIERMAERCHEN } from '../begegnungen/tiermaerchen';
import { istFertig } from '../kern/spielstand';
import type { Gegend } from '../welt/gegend';
import { Tier } from '../welt/tiere';
import type { Leitung } from './leitung';

/** Nächste Stelle, an der ein großes Tier Platz hat. */
function platz(g: Gegend, x: number, z: number, r1 = 8) { for (let r = 0; r <= r1; r += .7) for (let i = 0; i < 10; i++) { const a = x + Math.sin(i * .628) * r, b = z + Math.cos(i * .628) * r, h = g.hoehe(a, b); let ok = h > -.5 && g.physik.frei(a, h, b); for (let j = 0; ok && j < 6; j++) ok = g.physik.frei(a + Math.sin(j * 1.047) * 1.1, h, b + Math.cos(j * 1.047) * 1.1); if (ok) return new THREE.Vector3(a, h, b); } return new THREE.Vector3(x, g.hoehe(x, z), z); }
/** Ein Tier, das sein Märchen erzählt und danach zum Reittier wird. dort = wann es zu sehen ist. */
export function erzaehlerAufstellen(g: Gegend, l: Leitung, art: string, x: number, z: number, blick: number, dort: () => boolean, fest = true): Tier {
  const w = l.w, p = platz(g, x, z), t = new Tier(art); g.figur(t, p.x, p.z, blick, undefined, fest); t.visible = dort(); g.proBild.push(() => { t.visible = dort(); });
  const sicht = async (panel: boolean) => { const p = t.position, r = t.rotation.y + .55, l = 2.6 + t.hoehe * 1.5; w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; await w.kameraFahrt(new THREE.Vector3(p.x + Math.sin(r) * l, p.y + t.hoehe * .75 + .7, p.z + Math.cos(r) * l), new THREE.Vector3(p.x, p.y + t.hoehe * .55, p.z), 1.1); }, mitte = new THREE.Vector3(t.position.x, t.position.y + t.hoehe * .6, t.position.z);
  g.ziele.push({ id: art, text: TIERMAERCHEN[art].knopf, radius: 1.2, naehe: 3, pos: () => mitte, aktiv: () => !l.beschaeftigt() && dort(), aktion: () => l.erleben(() => l.tier(art, { sicht, freut: () => { t.jubel = 1.5; t.redet = 1.5; w.funkeln(mitte.clone(), 24, 1.6); } })) }); return t;
}
export function tiereAufstellen(g: Gegend, l: Leitung) {
  const w = l.w, bunt = () => istFertig('brunnen'), alle: Tier[] = [];
  const hin = (art: string, x: number, z: number, blick: number, fest: boolean) => { const p = platz(g, x, z), t = new Tier(art); g.figur(t, p.x, p.z, blick, undefined, fest); alle.push(t); return t; };
  // Tiere, die ihr Märchen erzählen, bleiben an ihrem Platz. Das Pferd wird danach zum eigenen Reittier.
  for (const [art, x, z, blick] of [['pferd', 7.5, 17, -.6], ['kuh', -9.5, 21.5, 1.3]] as [string, number, number, number][]) {
    const dort = () => bunt() && !(art === 'pferd' && kenntMaerchen(art)), t = erzaehlerAufstellen(g, l, art, x, z, blick, dort, art !== 'pferd'); if (art === 'pferd') { t.umfaerben('braun'); const o = g.physik.saeule(t.position.x, t.position.y, t.position.z, .55, 1.8); let da = true; g.proBild.push(() => { if (da && kenntMaerchen('pferd')) { da = false; g.physik.loeschen(o); g.physik.fertig(); g.wege.leeren(); } }); }
  }
  // Das Rudel grast am Waldrand und springt davon, wenn man ihm zu nahe kommt.
  for (const [x, z, arten] of [[-40, 6, ['hirsch', 'reh', 'reh']], [46, 4, ['hirsch', 'reh']]] as [number, number, string[]][]) arten.forEach((art, i) => {
    const t = hin(art, x + i * 3.4, z + (i % 2) * 3.6, i * 2.1, false), heim = t.position.clone(); let weg: THREE.Vector3[] = [], suche: Generator<void, THREE.Vector3[]> | null = null, v = 0, bald = 8 + Math.random() * 14, flucht = false;
    const los = (rennt: boolean) => { const s = w.spieler.position; for (let k = 0; k < 14; k++) { const a = Math.random() * 6.28, r = rennt ? 10 + Math.random() * 14 : 3 + Math.random() * 6, m = rennt ? heim : t.position, q = new THREE.Vector3(m.x + Math.sin(a) * r, 0, m.z + Math.cos(a) * r); q.y = g.hoehe(q.x, q.z); if (q.y < -.4 || q.distanceTo(heim) > 26 || !g.physik.frei(q.x, q.y, q.z) || (rennt && (q.distanceTo(s) < 17 || Math.cos(Math.atan2(q.x - t.position.x, q.z - t.position.z) - Math.atan2(t.position.x - s.x, t.position.z - s.z)) < .1)) || g.wege.uebergaenge(t.position, q).length) continue; suche = g.wege.suchen(t.position.clone(), q); flucht = rennt; return; } };
    g.proBild.push(dt => {
      if (!bunt()) return; const p = t.position, d = p.distanceTo(w.spieler.position); if (d > 70 && !weg.length) return;
      if (d < 9.5 && !flucht && w.steuerbar) los(true); else if (!weg.length && !suche && (bald -= dt) < 0) { bald = 12 + Math.random() * 16; los(false); }
      if (suche) for (let n = 0; n < 3 && suche; n++) { const r = suche.next(); if (r.done) { suche = null; weg = r.value; } }
      const q = weg[0], ziel = q ? (flucht ? 8 : .75) : 0; v += THREE.MathUtils.clamp(ziel - v, -9 * dt, 10 * dt); t.tempo = q ? v : 0; if (!q) { if (flucht && !suche && d > 14) flucht = false; return; }
      const x = q.x - p.x, z = q.z - p.z, e = Math.hypot(x, z); if (e < .4) { weg.shift(); return; } const m = Math.min(e, v * dt); p.x += x / e * m; p.z += z / e * m; p.y = g.hoehe(p.x, p.z); const r = Math.atan2(x, z) - t.rotation.y; t.rotation.y += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 7);
    });
  });
  const zeigen = () => { for (const t of alle) t.visible = bunt(); }; zeigen(); g.proBild.push(zeigen);
}
