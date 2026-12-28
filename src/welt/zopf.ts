// Rapunzels Zopf: dick, golden und so lang, dass er in Schlaufen auf dem Boden liegt. Er hängt am Kopf, schwingt mit und schleift beim Gehen hinterher.
import * as THREE from 'three';
import { stoff } from './figuren';
import { Flechte, haarStoff } from './flechte';
import { bauen, kugel, ring, type Teil } from './formen';
import type { ModellFigur } from './modellfigur';
import { konturStoff } from './tiere';

const BODEN = 9, pi = Math.PI, T = new THREE.Vector3();
/** So schlängelt sich der Zopf neben ihr über den Boden: quer und nach vorn. */ const SCHLAUFEN = [[.3, -.9], [1, -.92], [1.75, -.8], [1.95, -.45], [1.5, -.2], [1, -.02], [1.05, .4], [1.6, .55], [2.05, .5]];
export class Zopf extends THREE.Group {
  /** Wohin der Zopf auf dem Boden fliegt, in Weltmaßen, und wie weit er schon dort ist (0 bis 1). */ ziel: THREE.Vector3[] | null = null; anteil = 0; /** Auf der Karte: 1 = die Schlaufen liegen vor ihr, −1 = hinter ihr. So bleibt ihr Name frei. Sonst: 1 = die Schlaufen liegen links von ihr, −1 = rechts. */ vorn = 1;
  private punkte = Array.from({ length: 4 + BODEN }, () => new THREE.Vector3()); private bahn = new THREE.CatmullRomCurve3(this.punkte, false, 'centripetal'); private haar = new Flechte({ windungen: 11, dick: .25, quaste: true }); private schleife = new THREE.Group(); private haken: THREE.Group; private zieht = 0;
  /** weit = 0: liegt eng um den Rock, für die Karte. weit = 1: liegt in Schlaufen neben ihr. */
  constructor(private f: ModellFigur, private weit: number, bunt: boolean) {
    super(); const teile: Teil[] = [{ g: ring(.16, .05, pi * 2, 16), f: '#e58aa5', f2: '#b8506f', r: [pi / 2, 0, 0] }, ...[-1, 1].map((s): Teil => ({ g: kugel(.13, 10, 7), f: '#f2a0b8', f2: '#c8607d', p: [s * .17, 0, .14], s: [1.25, .8, .45], r: [0, 0, s * .4] })), { g: kugel(.06, 8, 6), f: '#fff1c0', p: [0, 0, .2] }];
    const m = new THREE.Mesh(this.haar, haarStoff(bunt)), rand = new THREE.Mesh(this.haar, konturStoff(bunt, .014)); rand.userData.kontur = true; m.castShadow = true; m.frustumCulled = rand.frustumCulled = false;
    const b = bauen(teile), k = new THREE.Mesh(b, konturStoff(bunt, .014)); k.userData.kontur = true; this.schleife.add(new THREE.Mesh(b, stoff(bunt)), k); this.add(m, rand, this.schleife); this.haken = f.anhaften('head', [], [0, 1.66, -.44]); f.leib.add(this); this.legen(0);
  }
  legen(dt: number) {
    const f = this.f, p = this.punkte, t = f.zeit, geht = f.tempo > .1; this.zieht += ((geht ? 1 : 0) - this.zieht) * Math.min(1, dt * (geht ? 3.5 : 2)); const z = this.zieht, w = this.weit; this.haken.updateWorldMatrix(true, false); f.leib.updateWorldMatrix(true, false);
    f.leib.worldToLocal(this.haken.getWorldPosition(p[0])); const schwung = Math.sin(t * (geht ? 6 : 1.6)) * (geht ? .09 : .025);
    p[1].set(p[0].x * .8 + schwung * .4, 1.2, Math.min(-.5, p[0].z * .5 - .3) - z * .04); p[2].set(p[0].x * .4 + schwung, .72, -.6 - z * .12); p[3].set(schwung * .8, .3, -.8 - z * .3);
    if (!w) { p[1].set(p[0].x * .6 + .3, 1.22, -.4); p[2].set(.6 + schwung, .74, -.28 + this.vorn * .08); p[3].set(.78 + schwung * .6, .36, this.vorn * .02); }
    for (let i = 0; i < BODEN; i++) { const q = i / (BODEN - 1), o = p[4 + i];
      if (w) o.set(SCHLAUFEN[i][0] * this.vorn, .15, SCHLAUFEN[i][1]); else { const c = (q < .5 ? q : 1 - q) * 2, b = .1 + c * (pi - .2), e = q < .5 ? 0 : 1; o.set(Math.cos(b) * (.8 - e * .1), .15 + e * .24, this.vorn * Math.sin(b) * (.82 - e * .06)); } if (z > .003) o.lerp(T.set(Math.sin(i * .9 - t * 3) * .14 * Math.min(1, i / 2), .15, -1.25 - i * .72), z * z * (3 - 2 * z));
      if (this.ziel && this.anteil > 0) { const e = THREE.MathUtils.clamp(this.anteil * 1.7 - q * .7, 0, 1), s = e * e * (3 - 2 * e), v = this.ziel[Math.min(this.ziel.length - 1, i)]; o.lerp(f.leib.worldToLocal(T.copy(v)), s); o.y += Math.sin(e * pi) * .55; } }
    this.bahn.updateArcLengths(); this.haar.legen(this.bahn); this.schleife.position.copy(this.haar.band.p); this.schleife.quaternion.copy(this.haar.band.q);
  }
}
