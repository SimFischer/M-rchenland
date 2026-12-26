// Verbindet alles in 3D: Bild, Licht, Kamera, Laufen, Farbwelle, Lichtfaden, Qualitätsstufen.
import * as THREE from 'three';
import { einstellungen } from '../kern/spielstand';
import { Figur, kind } from './figuren';
import { u } from './material';
import { hoehe, rundTextur, talBauen, WEG, type Tal } from './tal';

export interface Ziel { id: string; pos: () => THREE.Vector3; radius: number; naehe: number; text: string; aktiv: () => boolean; aktion: () => void }
const weich = (t: number) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const STUFEN = [{ pr: .75, gras: .3, schatten: 1024 }, { pr: 1, gras: .45, schatten: 2048 }, { pr: 1.25, gras: .65, schatten: 2048 }, { pr: 1.6, gras: 1, schatten: 2048 }, { pr: 2, gras: 1, schatten: 2048 }];

export class Welt {
  szene = new THREE.Scene(); kamera = new THREE.PerspectiveCamera(52, 1, .1, 900); spieler: Figur = kind(); tal!: Tal;
  figuren: Figur[] = []; ziele: Ziel[] = []; proBild: ((dt: number) => void)[] = [];
  laeuft = false; steuerbar = false; fps = 60; bildAn = true;
  private laufZiel: THREE.Vector2 | null = null; private wartendesZiel: Ziel | null = null; private stecken = 0;
  private winkel = 0; private neigung = .34; private abstand = 6.4; private kNah = new THREE.Vector3();
  private fahrt: { von: THREE.Vector3; vz: THREE.Vector3; pos: THREE.Vector3; ziel: THREE.Vector3; t: number; d: number; fertig: () => void } | null = null;
  private fest: { pos: THREE.Vector3; ziel: THREE.Vector3 } | null = null; private blick = new THREE.Vector3();
  private versatz = 0; versatzZiel = 0; private anker = new Map<HTMLElement, () => THREE.Vector3 | null>();
  knueppel = { x: 0, y: 0 }; private stufe = 3; private messZeit = 0; private bilder = 0; private ruhigBis = 4; private wechsel = 0;
  private marke: THREE.Mesh; private faden: THREE.Points; fadenZiel: THREE.Vector2 | null = null; private funken: THREE.Points; private funkenDaten: { v: THREE.Vector3; l: number }[] = []; private funkenN = 0;
  private uhr = new THREE.Timer(); sonne = new THREE.DirectionalLight('#ffd9a0', 2.9); naechstes: Ziel | null = null; beiNaehe: (z: Ziel | null) => void = () => {};

  constructor(public r: THREE.WebGLRenderer, public flaeche: HTMLCanvasElement) {
    this.szene.fog = new THREE.Fog('#f3dfc0', 70, 400);
    this.szene.add(new THREE.HemisphereLight('#dbe8ff', '#c4a66c', 2.15)); const s = this.sonne; s.position.set(-72, 50, 26); s.target.position.set(6, 0, -8);
    s.castShadow = true; s.shadow.mapSize.set(2048, 2048); const c = s.shadow.camera; c.left = c.bottom = -88; c.right = c.top = 88; c.far = 240; s.shadow.bias = -.0012; s.shadow.normalBias = .12; s.shadow.intensity = .72; this.szene.add(s, s.target);
    r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; r.shadowMap.type = THREE.PCFShadowMap;
    this.marke = new THREE.Mesh(new THREE.RingGeometry(.28, .4, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, depthWrite: false })); this.marke.visible = false; this.szene.add(this.marke);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(70 * 3), 3)); this.faden = new THREE.Points(fg, new THREE.PointsMaterial({ size: .42, map: rundTextur(), color: '#ffcf4a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.faden.frustumCulled = false; this.szene.add(this.faden);
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(260 * 3).fill(-999), 3)); this.funken = new THREE.Points(gg, new THREE.PointsMaterial({ size: .3, map: rundTextur(), color: '#ffd873', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.funken.frustumCulled = false; this.szene.add(this.funken); for (let i = 0; i < 260; i++) this.funkenDaten.push({ v: new THREE.Vector3(), l: 0 });
    this.eingaben(); this.groesse(); addEventListener('resize', () => this.groesse());
  }
  async laden(basis: string) { this.tal = await talBauen(basis); this.szene.add(this.tal.gruppe, this.spieler); this.qualitaet(einstellungen.qualitaet); }
  schattenBacken() { this.tal.schattenModus(true); this.r.shadowMap.needsUpdate = true; const p = this.r.getRenderTarget(); this.r.render(this.szene, this.kamera); this.r.setRenderTarget(p); this.tal.schattenModus(false); }
  groesse() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(Math.min(devicePixelRatio, STUFEN[this.stufe].pr)); this.r.setSize(w, h, false); this.kamera.aspect = w / h; this.kamera.fov = w / h < 1.25 ? 60 : 52; this.versatzSetzen(); }
  private versatzSetzen() { const w = innerWidth, h = innerHeight; if (this.versatz > .001) this.kamera.setViewOffset(w, h, this.versatz * w / 2, 0, w, h); else this.kamera.clearViewOffset(); this.kamera.updateProjectionMatrix(); }
  qualitaet(q: typeof einstellungen.qualitaet) { this.stufeSetzen(q === 'niedrig' ? 1 : q === 'mittel' ? 2 : q === 'hoch' ? 4 : 3); }
  private stufeSetzen(n: number) { this.stufe = n; this.tal?.dichte(STUFEN[n].gras); this.groesse(); }
  setzen(x: number, z: number, blick = 0) { this.spieler.position.set(x, hoehe(x, z), z); this.spieler.rotation.y = blick; this.winkel = blick + Math.PI; this.laufZiel = null; this.blick.set(x, hoehe(x, z) + 1.4, z); this.kameraFolgeziel(this.kamera.position); this.kamera.lookAt(this.blick); }
  /** Neue Kleidung: ersetzt die Spielfigur an derselben Stelle. */
  spielerTauschen(n: Figur) { const a = this.spieler; n.position.copy(a.position); n.rotation.copy(a.rotation); n.visible = a.visible; this.szene.remove(a); this.szene.add(n); this.spieler = n; }
  figur(f: Figur, x: number, z: number, blick = 0, y?: number) { f.position.set(x, y ?? hoehe(x, z), z); f.rotation.y = blick; this.figuren.push(f); this.szene.add(f); return f; }

  private strahl = new THREE.Raycaster();
  private boden(x: number, y: number): THREE.Vector3 | null { this.strahl.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -y / innerHeight * 2 + 1), this.kamera); const { origin: o, direction: d } = this.strahl.ray, p = new THREE.Vector3(); for (let t = .5; t < 75; t += .3) { p.copy(d).multiplyScalar(t).add(o); if (p.y < hoehe(p.x, p.z)) return p; } return null; }
  private eingaben() {
    const f = this.flaeche; let start: { x: number; y: number; t: number; w: number; n: number; id: number } | null = null, zieht = false;
    f.addEventListener('pointerdown', e => { if (!this.steuerbar || start) return; start = { x: e.clientX, y: e.clientY, t: performance.now(), w: this.winkel, n: this.neigung, id: e.pointerId }; zieht = false; });
    addEventListener('pointermove', e => { if (!start || e.pointerId !== start.id) return; const dx = e.clientX - start.x, dy = e.clientY - start.y; if (Math.hypot(dx, dy) > 14) zieht = true; if (zieht) { this.winkel = start.w - dx * .0055; this.neigung = THREE.MathUtils.clamp(start.n + dy * .003, .1, .95); } });
    const ende = (e: PointerEvent) => { if (!start || e.pointerId !== start.id) return; if (!zieht && this.steuerbar && e.type === 'pointerup') this.tippen(e.clientX, e.clientY); start = null; };
    addEventListener('pointerup', ende); addEventListener('pointercancel', ende);
    const tasten: Record<string, [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }, an = new Set<string>();
    const rechnen = () => { let x = 0, y = 0; for (const k of an) { x += tasten[k][0]; y += tasten[k][1]; } this.knueppel.x = x; this.knueppel.y = y; };
    addEventListener('keydown', e => { if (tasten[e.code] && !(e.target as HTMLElement).closest?.('input')) { an.add(e.code); rechnen(); } }); addEventListener('keyup', e => { if (an.delete(e.code)) rechnen(); }); addEventListener('blur', () => { an.clear(); rechnen(); });
  }
  private tippen(x: number, y: number) {
    this.strahl.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -y / innerHeight * 2 + 1), this.kamera);
    const z = this.ziele.filter(z => z.aktiv() && this.strahl.ray.distanceToPoint(z.pos()) < z.radius && z.pos().distanceTo(this.kamera.position) < 45)[0];
    if (z) { const p = z.pos(); if (Math.hypot(p.x - this.spieler.position.x, p.z - this.spieler.position.z) < z.naehe) return z.aktion(); this.geheZu(p.x, p.z); this.wartendesZiel = z; return; }
    const b = this.boden(x, y); if (b) this.geheZu(b.x, b.z);
  }
  geheZu(x: number, z: number) { this.laufZiel = new THREE.Vector2(x, z); this.wartendesZiel = null; this.stecken = 0; this.marke.position.set(x, hoehe(x, z) + .08, z); this.marke.visible = true; }
  halt() { this.laufZiel = null; this.marke.visible = false; this.spieler.tempo = 0; }

  private laufen(dt: number) {
    const s = this.spieler, p = s.position; let rx = 0, rz = 0; const k = this.knueppel;
    if (this.steuerbar) {
      if (Math.hypot(k.x, k.y) > .15) { this.laufZiel = null; this.marke.visible = false; const c = Math.cos(this.winkel), n = Math.sin(this.winkel); rx = k.x * c + k.y * n; rz = -k.x * n + k.y * c; }
      else if (this.laufZiel) { rx = this.laufZiel.x - p.x; rz = this.laufZiel.y - p.z; const d = Math.hypot(rx, rz), w = this.wartendesZiel; if (w && w.aktiv() && d < w.naehe * .8) { this.halt(); this.wartendesZiel = null; w.aktion(); return; } if (d < .25) { this.halt(); rx = rz = 0; } }
    }
    const l = Math.hypot(rx, rz); if (l < .01) { s.tempo = 0; return; }
    const v = 4.4 * Math.min(1, Math.max(l, this.laufZiel ? 1 : 0)), ax = p.x, az = p.z; let x = p.x + rx / l * v * dt, z = p.z + rz / l * v * dt;
    for (const h of this.tal.hindernisse) { const dx = x - h.x, dz = z - h.z, a = Math.hypot(dx, dz), m = h.r + .3; if (a < m && a > 1e-4) { x = h.x + dx / a * m; z = h.z + dz / a * m; const seite = Math.sign(dx * rz - dz * rx) || 1; x += -dz / a * seite * v * dt * -.6; z += dx / a * seite * v * dt * -.6; } }
    for (const f of this.figuren) { if (!f.visible || f.hoehe < .8) continue; const dx = x - f.position.x, dz = z - f.position.z, a = Math.hypot(dx, dz); if (a < .75 && a > 1e-4) { x = f.position.x + dx / a * .75; z = f.position.z + dz / a * .75; } }
    const rand = Math.hypot(x * .95, (z + 8) * .82); if (rand > 88) { this.halt(); return; }
    p.set(x, hoehe(x, z), z); const weit = Math.hypot(x - ax, z - az); if (weit < v * dt * .25) { this.stecken += dt; if (this.stecken > .6) this.halt(); } else this.stecken = 0;
    s.tempo = v; const ziel = Math.atan2(rx, rz); let d = ziel - s.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); s.rotation.y += d * Math.min(1, dt * 9);
    let kd = ziel + Math.PI - this.winkel; kd = Math.atan2(Math.sin(kd), Math.cos(kd)); if (Math.abs(kd) < 2.3) this.winkel += kd * dt * .75;
  }
  private kameraFolgeziel(aus: THREE.Vector3) { const p = this.spieler.position, h = Math.cos(this.neigung) * this.abstand; aus.set(p.x + Math.sin(this.winkel) * h, p.y + 1.5 + Math.sin(this.neigung) * this.abstand, p.z + Math.cos(this.winkel) * h); aus.y = Math.max(aus.y, hoehe(aus.x, aus.z) + .7); return aus; }
  kameraFahrt(pos: THREE.Vector3, ziel: THREE.Vector3, d = 1.6): Promise<void> { if (einstellungen.ruhig) d = .01; this.fahrt?.fertig(); return new Promise(fertig => { this.fahrt = { von: this.kamera.position.clone(), vz: this.blick.clone(), pos: pos.clone(), ziel: ziel.clone(), t: 0, d, fertig }; this.fest = { pos: pos.clone(), ziel: ziel.clone() }; }); }
  kameraFolgen() { this.fahrt?.fertig(); this.fahrt = null; this.fest = null; this.versatzZiel = 0; }
  private kameraBewegen(dt: number) {
    if (Math.abs(this.versatz - this.versatzZiel) > .0005) { this.versatz += (this.versatzZiel - this.versatz) * Math.min(1, dt * 5); this.versatzSetzen(); }
    const f = this.fahrt; if (f) { f.t += dt / f.d; const t = weich(Math.min(1, f.t)); this.kamera.position.lerpVectors(f.von, f.pos, t); this.blick.lerpVectors(f.vz, f.ziel, t); this.kamera.lookAt(this.blick); if (f.t >= 1) { this.fahrt = null; f.fertig(); } return; }
    if (this.fest) { const t = u.uZeit.value, m = einstellungen.ruhig ? 0 : .05; this.kamera.position.set(this.fest.pos.x + Math.sin(t * .4) * m, this.fest.pos.y + Math.sin(t * .55) * m, this.fest.pos.z); this.blick.copy(this.fest.ziel); this.kamera.lookAt(this.blick); return; }
    this.kameraFolgeziel(this.kNah); const a = 1 - Math.exp(-dt * 5); this.kamera.position.lerp(this.kNah, a); const p = this.spieler.position; this.blick.lerp(new THREE.Vector3(p.x, p.y + 1.35, p.z), 1 - Math.exp(-dt * 8)); this.kamera.lookAt(this.blick);
  }
  ankern(el: HTMLElement, wo: () => THREE.Vector3 | null) { this.anker.set(el, wo); }
  loesen(el: HTMLElement) { this.anker.delete(el); }
  bildschirm(p: THREE.Vector3) { const v = p.clone().project(this.kamera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, vorn: v.z < 1 }; }
  funkeln(p: THREE.Vector3, n = 24, kraft = 2.2) { const a = this.funken.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < n; i++) { const k = this.funkenN++ % 260, w = Math.random() * 6.3, q = Math.random(); a.setXYZ(k, p.x, p.y, p.z); this.funkenDaten[k].v.set(Math.cos(w) * kraft * q, kraft * (.4 + Math.random() * .8), Math.sin(w) * kraft * q); this.funkenDaten[k].l = .8 + Math.random() * .9; } }
  async farbwelle(nr: number, x: number, z: number, radius: number, sofort = false) {
    const w = u.uWellen.value[nr], h = (this.tal.himmel.material as THREE.ShaderMaterial).uniforms.uFarbe; w.set(x, z, 0); this.tal.leben.visible = true;
    if (sofort) { w.z = radius; h.value = 1; u.uRand.value = 0; return; }
    const d = einstellungen.ruhig ? 1.5 : 8; await this.verlauf(d, t => { w.z = radius * t * t * (3 - 2 * t) + .5; u.uRand.value = Math.min(1, t * 8) * (1 - t) * .9; h.value = Math.min(1, t * 1.6); }); u.uRand.value = 0;
  }
  verlauf(d: number, f: (t: number) => void): Promise<void> { return new Promise(ok => { let t = 0; const g = (dt: number) => { t = Math.min(1, t + dt / d); f(t); if (t >= 1) { this.proBild.splice(this.proBild.indexOf(g), 1); ok(); } }; this.proBild.push(g); }); }
  private fadenZeichnen() {
    const z = this.fadenZiel; this.faden.visible = !!z && this.steuerbar; if (!z || !this.faden.visible) return; const p = this.spieler.position, a = this.faden.geometry.attributes.position as THREE.BufferAttribute;
    const nah = (x: number, y: number) => { let b = 0, m = 1e9; WEG.forEach((w, i) => { const d = (w.x - x) ** 2 + (w.y - y) ** 2; if (d < m) { m = d; b = i; } }); return b; };
    const i0 = nah(p.x, p.z), i1 = nah(z.x, z.y), pk: THREE.Vector2[] = [new THREE.Vector2(p.x, p.z)], s = Math.sign(i1 - i0); for (let i = i0 + s; s && i !== i1 && pk.length < 26; i += s) pk.push(WEG[i]); if (pk.length < 26) pk.push(z);
    const t = u.uZeit.value; let n = 0, rest = 1.3 + (t * 1.3 % .62); for (let i = 1; i < pk.length && n < 70; i++) { const A = pk[i - 1], B = pk[i], l = A.distanceTo(B); while (rest < l && n < 70) { const x = A.x + (B.x - A.x) * rest / l, y = A.y + (B.y - A.y) * rest / l; a.setXYZ(n, x + Math.sin(n * 1.3 + t) * .1, hoehe(x, y) + .38 + Math.sin(t * 2.2 + n * .5) * .1, y); n++; rest += .62; } rest -= l; }
    this.faden.geometry.setDrawRange(0, n); a.needsUpdate = true;
  }
  starten() { this.laeuft = true; this.r.setAnimationLoop(() => this.bild()); }
  anhalten() { this.laeuft = false; this.r.setAnimationLoop(null); }
  schritt(dt: number) {
    u.uZeit.value += dt; u.uWind.value = einstellungen.ruhig ? .15 : 1; for (const f of [...this.proBild]) f(dt); this.laufen(dt); this.spieler.aktualisieren(dt); const kp = this.kamera.position;
    for (const f of this.figuren) if (f.visible) { const fern = f.position.distanceTo(kp); f.ferne(fern); if (fern > 42) continue; f.blickZiel ??= new THREE.Vector3(); const p = this.spieler.position; if (f.position.distanceToSquared(p) < 90 && !f.userData.starr) f.blickZiel.set(p.x, p.y + 1.25, p.z); else f.blickZiel = null; f.aktualisieren(dt); }
    this.kameraBewegen(dt); this.kamera.updateMatrixWorld(); u.uKam.value.copy(this.kamera.matrixWorld); this.tal.aktualisieren(this.kamera, dt); this.fadenZeichnen(); if (this.marke.visible) { const s = 1 + Math.sin(u.uZeit.value * 6) * .14; this.marke.scale.set(s, 1, s); }
    const a = this.funken.geometry.attributes.position as THREE.BufferAttribute; this.funkenDaten.forEach((f, i) => { if (f.l <= 0) return; f.l -= dt; f.v.y -= dt * 2.4; if (f.l <= 0) a.setXYZ(i, 0, -999, 0); else a.setXYZ(i, a.getX(i) + f.v.x * dt, a.getY(i) + f.v.y * dt, a.getZ(i) + f.v.z * dt); }); a.needsUpdate = true;
    let nz: Ziel | null = null, nd = 1e9; if (this.steuerbar) for (const z of this.ziele) if (z.aktiv()) { const p = z.pos(), d = Math.hypot(p.x - this.spieler.position.x, p.z - this.spieler.position.z); if (d < z.naehe && d < nd) { nd = d; nz = z; } } if (nz !== this.naechstes) { this.naechstes = nz; this.beiNaehe(nz); }
    for (const [el, wo] of this.anker) { const p = wo(); if (!p) { el.style.visibility = 'hidden'; continue; } const b = this.bildschirm(p); el.style.visibility = b.vorn ? 'visible' : 'hidden'; el.style.transform = `translate(-50%,-50%) translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`; }
  }
  bild() {
    this.uhr.update(); const roh = this.uhr.getDelta(), dt = Math.min(.06, roh); if (!this.bildAn) return; this.schritt(dt); this.r.render(this.szene, this.kamera);
    this.bilder++; this.messZeit += roh; if (this.messZeit >= 1.5) { this.fps = this.bilder / this.messZeit; this.bilder = 0; this.messZeit = 0; this.ruhigBis -= 1.5; if (einstellungen.qualitaet === 'auto' && this.ruhigBis < 0 && !document.hidden) { if (this.fps < (this.stufe > 1 ? 42 : 32) && this.stufe > 0) { this.stufeSetzen(this.stufe - 1); this.ruhigBis = 4; this.wechsel++; } else if (this.fps > 57 && this.stufe < 3 && this.wechsel < 3) { this.stufeSetzen(this.stufe + 1); this.ruhigBis = 12; } } }
  }
  info() { return { fps: Math.round(this.fps), stufe: this.stufe, aufrufe: this.r.info.render.calls, dreiecke: this.r.info.render.triangles }; }
}
