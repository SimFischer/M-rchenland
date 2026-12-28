// Das Wunderbuch: Ein kleines Märchenbuch fliegt mit schlagenden Buchdeckeln herbei, landet, schlägt auf und lässt fünf Karten frei.
// Wie selten die Karten sind, merkt man vorher: an der Farbe der Flugspur, am Licht zwischen den Seiten und an der Wucht der Landung.
import * as THREE from 'three';
import { einband, gedreht, malflaeche, pergament } from '../buch/einband';
import type { Stufe } from './karten';

export const RANG: Stufe[] = ['gewoehnlich', 'selten', 'episch', 'legendaer'];
export const GLANZ: Record<Stufe, string> = { gewoehnlich: '#ffe2b0', selten: '#38c8d8', episch: '#b05cf5', legendaer: '#ffc22e' };
const pi = Math.PI, B = 2.2, T = 3, HOCH = .33, sanft = (t: number) => t * t * (3 - 2 * t);
let radBild: THREE.Texture | null = null, wellenBild: THREE.Texture | null = null;
/** Strahlenkranz und Lichtring für die Seltenheit. */
export const rad = () => radBild ??= malflaeche(512, 512, g => { g.translate(256, 256); for (let i = 0; i < 18; i++) { g.rotate(pi * 2 / 18); const l = 170 + (i * 7 % 5) * 20, v = g.createLinearGradient(0, 0, 0, -l); v.addColorStop(0, 'rgba(255,255,255,.55)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-16 - i % 3 * 5, -l); g.lineTo(16 + i % 3 * 5, -l); g.lineTo(3, 0); g.fill(); } const m = g.createRadialGradient(0, 0, 0, 0, 0, 120); m.addColorStop(0, 'rgba(255,255,255,.9)'); m.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = m; g.fillRect(-256, -256, 512, 512); }).t;
export const wellenring = () => wellenBild ??= malflaeche(256, 256, g => { const v = g.createRadialGradient(128, 128, 70, 128, 128, 126); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(.75, 'rgba(255,255,255,.95)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 256, 256); }).t;
export const lichtStoff = (map: THREE.Texture, farbe: string) => new THREE.MeshBasicMaterial({ map, color: farbe, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });

export class Wunderbuch extends THREE.Group {
  private links = new THREE.Group(); private rechts = new THREE.Group(); private seiten: THREE.Group[] = []; private rad: THREE.Sprite; private spalt: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; private t = 0; private blick = 0; private alt = new THREE.Vector3();
  /** kreis = zieht Kreise über dem Tisch, hand = eine Bewegung läuft. */ modus: 'kreis' | 'hand' = 'kreis'; /** So hell leuchtet es zwischen den Seiten. */ licht = 0; private seit = 0;
  constructor() {
    super(); const leder = new THREE.MeshLambertMaterial({ color: '#7a2822' }), rand = new THREE.MeshLambertMaterial({ map: malflaeche(16, 128, g => { g.fillStyle = '#f0dcae'; g.fillRect(0, 0, 16, 128); for (let y = 0; y < 128; y += 4) { g.fillStyle = '#a8804455'; g.fillRect(0, y, 16, 1.5); } }).t }), gold = new THREE.MeshLambertMaterial({ color: '#f0c65a', emissive: '#6a4608' }), ding = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, e: THREE.Object3D) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); e.add(q); return q; };
    // Beide Hälften drehen sich um den Buchrücken. Bei 0 liegt das Buch aufgeschlagen da.
    for (const [h, s] of [[this.links, -1], [this.rechts, 1]] as const) {
      const bild = gedreht(einband(s < 0)); ding(new THREE.BoxGeometry(B, .08, T), [leder, leder, leder, new THREE.MeshLambertMaterial({ map: bild }), leder, leder], s * B / 2, -.29, 0, h); ding(new THREE.BoxGeometry(B - .12, .24, T - .18), [rand, rand, new THREE.MeshLambertMaterial({ map: pergament(s < 0, 0, s < 0 ? 'froschkoenig' : 'schloss', 270, 432) }), rand, rand, rand], s * (B / 2 - .06), -.13, 0, h);
      for (const z of [-1, 1]) ding(new THREE.BoxGeometry(.34, .12, .34), gold, s * (B - .13), -.29, z * (T / 2 - .13), h); this.add(h);
    }
    ding(new THREE.CylinderGeometry(.3, .3, T, 14).rotateX(pi / 2), leder, 0, -.06, 0, this).scale.set(.32, .8, 1);
    const pm = [pergament(false, 0, 'rapunzel', 80, 432), pergament(false, 0, 'rotkaeppchen', 460, 432)].map(map => new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide })); for (let i = 0; i < 6; i++) { const g = new THREE.Group(); ding(new THREE.PlaneGeometry(B - .16, T - .22).rotateX(-pi / 2), pm[i % 2], (B - .16) / 2, .012, 0, g); g.visible = false; this.add(g); this.seiten.push(g); }
    this.spalt = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4).rotateX(-pi / 2), lichtStoff(rad(), '#ffffff')); this.spalt.position.y = -.2; this.add(this.spalt); this.rad = new THREE.Sprite(new THREE.SpriteMaterial({ map: rad(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); this.rad.position.y = .5; this.add(this.rad);
  }
  /** 0 = flach aufgeschlagen, 1 = zugeklappt. Beim Fliegen schlagen beide Hälften wie Flügel. */
  private klappe(l: number, r = 0) { this.links.rotation.z = -l; this.rechts.rotation.z = r; this.rad.position.x = this.spalt.position.x = B / 2 * Math.max(0, (l - r) / pi); }
  farbe(f: string) { this.rad.material.color.set(f); this.spalt.material.color.set(f); }
  herbei() { this.modus = 'kreis'; this.seit = 0; this.licht = .25; this.farbe('#ffe2b0'); this.visible = true; this.scale.setScalar(.62); this.rotation.set(0, 0, 0); this.position.set(-11, 6, -10); this.alt.copy(this.position); this.seiten.forEach(s => { s.visible = false; }); }
  schritt(dt: number) {
    this.t += dt; if (this.modus === 'kreis') { this.seit += dt; const a = this.t * .95, e = sanft(Math.min(1, this.seit / 1.9)), z = new THREE.Vector3(Math.cos(a) * 3.5, 2.4 + Math.sin(a * 2) * .5, Math.sin(a) * 1.5 - .4); this.position.set(-11, 6, -10).lerp(z, e); this.fluegelschlag(dt, 6.5); }
    this.rad.material.rotation = this.t * .35; this.rad.material.opacity += (Math.min(1, this.licht) - this.rad.material.opacity) * Math.min(1, dt * 7); this.rad.scale.setScalar(3 + this.licht * 4.6 + Math.sin(this.t * 5) * .15); this.spalt.material.opacity = this.rad.material.opacity * .8; this.spalt.rotation.y = -this.t * .5;
  }
  private fluegelschlag(dt: number, takt: number) { const s = Math.sin(this.t * takt) * .62 + .34; this.klappe(s, s); const d = this.position.clone().sub(this.alt); this.alt.copy(this.position); if (d.lengthSq() < 1e-7) return; const z = Math.atan2(-d.x, -d.z), v = Math.atan2(Math.sin(z - this.blick), Math.cos(z - this.blick)); this.blick += v * Math.min(1, dt * 4); this.rotation.set(THREE.MathUtils.clamp(d.y / Math.max(.001, d.length()), -.6, .6) * .5, this.blick, THREE.MathUtils.clamp(v, -.7, .7) * .7); }
  /** Anflug: ein weiter Bogen, dann klappt das Buch zu und fällt auf den Tisch. Je wertvoller, desto länger der Anlauf und schwerer der Fall. */
  anflug(rang: number) {
    this.modus = 'hand'; const bahn = new THREE.CatmullRomCurve3([this.position.clone(), new THREE.Vector3(3.8, 1.9, .2), ...(rang > 1 ? [new THREE.Vector3(.4, 1.6, 2), new THREE.Vector3(-3.8, 1.9, .4)] : []), new THREE.Vector3(-.6, 2.3, .2), new THREE.Vector3(0, 2.4 + rang * .12, 0)]); let vor = 0, y0 = 0, b0 = 0;
    return (t: number) => { const dt = Math.max(0, t - vor) * (1.7 + rang * .35); vor = t; const flug = .78; this.scale.setScalar(.62 + .73 * sanft(Math.min(1, t / flug)));
      if (t < flug) { this.position.copy(bahn.getPoint(sanft(t / flug))); this.fluegelschlag(dt, 9); y0 = this.position.y; b0 = Math.atan2(Math.sin(this.blick), Math.cos(this.blick)); return; }
      const q = (t - flug) / (1 - flug), k = sanft(Math.min(1, q / .55)), f = Math.max(0, (q - .3) / .7) ** 2.4; this.klappe(.9 + (pi - .9) * k, .5 * (1 - k)); this.rotation.set(0, b0 * (1 - k), 0); this.position.set(-B / 2 * 1.35 * k, y0 + (HOCH * 1.35 - y0) * f, 0); };
  }
  /** Das Buch bebt, Licht dringt zwischen den Seiten hervor. */
  beben(rang: number) { return (t: number) => { this.rotation.z = Math.sin(t * 46) * .022 * rang * t; this.position.y = HOCH * 1.35 + Math.abs(Math.sin(t * 23)) * .05 * rang * t; this.klappe(pi - .12 * t * (1 + rang * .5)); this.licht = .15 + t * (.2 + rang * .25); }; }
  aufschlagen(rang: number) { return (t: number) => { const k = sanft(Math.min(1, t / .55)); this.rotation.z = 0; this.klappe((pi - .12) * (1 - k)); this.position.set(-B / 2 * 1.35 * (1 - k), HOCH * 1.35, 0); this.licht = .25 + rang * .3; this.seiten.forEach((s, i) => { const p = (t - .4 - i * .07) / .28; s.visible = p > 0 && p < 1; s.rotation.z = sanft(Math.min(1, Math.max(0, p))) * pi; }); }; }
  /** Wenn alle Karten draußen sind, fliegt es weiter. */
  davon() { const von = this.position.clone(); let vor = 0; return (t: number) => { const dt = (t - vor) * 1.5; vor = t; this.licht = .3 * (1 - t); this.scale.setScalar(1.35 * (1 - t * .6)); this.position.set(von.x + t * t * 9, von.y + sanft(t) * 6, von.z - t * t * 13); this.fluegelschlag(dt, 9); if (t >= 1) this.visible = false; }; }
}
