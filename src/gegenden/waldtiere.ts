// Hasen und Eichhörnchen: Sie sitzen im Unterholz und huschen davon, wenn jemand kommt.
import * as THREE from 'three';
import type { Gegend } from '../welt/gegend';
import { bauen, kapsel, kegel, kugel, type Teil } from '../welt/formen';
import { farbMat } from '../welt/material';
import type { Leitung } from './leitung';

const augen = (y: number, z: number, x: number): Teil[] => [-1, 1].map((s): Teil => ({ g: kugel(.018, 8, 6), f: '#1d1310', p: [s * x, y, z] }));
const hase = () => bauen([{ g: kugel(.17, 14, 10), f: '#b08d68', f2: '#8a6a4c', p: [0, .18, -.04], s: [.85, .95, 1.25] }, { g: kugel(.11, 14, 10), f: '#b99570', f2: '#a07c5a', p: [0, .36, .16] }, { g: kugel(.07, 10, 8), f: '#efe2cc', p: [0, .32, .23], s: [1, .8, .8] }, { g: kugel(.075, 10, 8), f: '#fffaf0', p: [0, .22, -.27] }, { g: kugel(.016, 6, 5), f: '#d98a8a', p: [0, .35, .285] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kapsel(.032, .2), f: '#b08d68', f2: '#8a6a4c', p: [s * .055, .56, .1], r: [-.25, 0, -s * .16], s: [1, 1, .6] }, { g: kugel(.07, 10, 8), f: '#a07c5a', p: [s * .11, .08, -.04], s: [.7, .7, 1.6] }, { g: kugel(.04, 8, 6), f: '#b99570', p: [s * .06, .04, .16], s: [.9, .8, 1.4] }]), ...augen(.39, .245, .07)]);
const eichhorn = () => bauen([{ g: kugel(.11, 12, 10), f: '#b8602c', f2: '#8f4520', p: [0, .17, 0], s: [.9, 1.2, 1] }, { g: kugel(.07, 10, 8), f: '#fbeedb', p: [0, .16, .06], s: [.9, 1.2, .7] }, { g: kugel(.085, 12, 10), f: '#c46a32', p: [0, .34, .06] }, ...[0, 1, 2, 3, 4].map((i): Teil => ({ g: kugel(.085 + i * .008, 10, 8), f: i > 2 ? '#d9864a' : '#b8602c', f2: '#9a4c22', p: [0, .1 + i * .095, -.13 - Math.sin(i * .8) * .08] })), ...[-1, 1].flatMap((s): Teil[] => [{ g: kegel(.026, .09, 6), f: '#9a4c22', p: [s * .045, .435, .05], r: [0, 0, -s * .2] }, { g: kugel(.03, 8, 6), f: '#b8602c', p: [s * .06, .2, .1], s: [.8, .8, 1.5] }]), { g: kugel(.03, 8, 6), f: '#8a5a30', p: [0, .22, .15] }, ...augen(.36, .13, .05)]);

export function waldtiere(g: Gegend, l: Leitung, heime: [number, number][], da: () => boolean) {
  const w = l.w, stoff = farbMat(), form = [hase(), eichhorn()];
  heime.forEach(([hx, hz], i) => {
    const m = new THREE.Mesh(form[i % 2], stoff), p = m.position; m.scale.setScalar(i % 2 ? 1.15 : 1.2); g.gruppe.add(m); const frei = (x: number, z: number) => g.physik.frei(x, g.hoehe(x, z), z);
    const platz = (weg?: THREE.Vector3) => { for (let k = 0; k < 24; k++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 7, x = hx + Math.sin(a) * r, z = hz + Math.cos(a) * r; if (frei(x, z) && (!weg || Math.hypot(x - weg.x, z - weg.z) > 7)) return new THREE.Vector3(x, 0, z); } return new THREE.Vector3(hx, 0, hz); };
    p.copy(platz()); p.y = g.hoehe(p.x, p.z); let ziel: THREE.Vector3 | null = null, bald = 3 + i, huepf = 0, tempo = 1.3; m.rotation.y = i * 2;
    g.proBild.push(dt => {
      m.visible = da(); if (!m.visible) return; const s = w.spieler.position, d = Math.hypot(p.x - s.x, p.z - s.z); if (d > 34) return;
      if (d < 4.2 && (!ziel || tempo < 3)) { ziel = platz(s); tempo = 5.4; } else if (!ziel && (bald -= dt) < 0) { bald = 5 + Math.random() * 8; ziel = platz(); tempo = 1.3; }
      if (!ziel) { m.scale.y = m.scale.x * (1 + Math.sin(performance.now() * .004 + i) * .02); return; } const x = ziel.x - p.x, z = ziel.z - p.z, e = Math.hypot(x, z); if (e < .15) { ziel = null; p.y = g.hoehe(p.x, p.z); return; }
      const q = Math.min(e, tempo * dt); p.x += x / e * q; p.z += z / e * q; huepf += dt * (tempo > 3 ? 13 : 7); p.y = g.hoehe(p.x, p.z) + Math.abs(Math.sin(huepf)) * (tempo > 3 ? .32 : .16); const r = Math.atan2(x, z) - m.rotation.y; m.rotation.y += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 12);
    });
  });
}
