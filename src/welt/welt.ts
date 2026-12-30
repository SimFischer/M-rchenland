// Verbindet alles in 3D: Bild, Licht, Kamera, Laufen, Farbwelle, Lichtfaden, Qualitätsstufen.
import * as THREE from 'three';
import { einstellungen } from '../kern/spielstand';
import type { ModellFigur } from './modellfigur';
import { spielfigur } from './spielfigur';
import { type Gegend, type Ziel } from './gegend';
import { u } from './material';
import { Reiten } from './reiten';
import { rundTextur } from './tal';

const weich = (t: number) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const SCHULTER = .85;
const STUFEN = [{ pr: .75, gras: .3, schatten: 1024 }, { pr: 1, gras: .45, schatten: 2048 }, { pr: 1.25, gras: .65, schatten: 2048 }, { pr: 1.6, gras: 1, schatten: 2048 }, { pr: 2, gras: 1, schatten: 2048 }];

export class Welt {
  szene = new THREE.Scene(); kamera = new THREE.PerspectiveCamera(52, 1, .1, 900); spieler = spielfigur();
  /** Die Gegend, in der man gerade ist. Immer nur eine. */
  gegend!: Gegend; proBild: ((dt: number) => void)[] = [];
  reiten = new Reiten(this); /** Läuft gerade eine Szene mit fester Kamera? */ get szeneLaeuft() { return !!this.fest; } beiZielwechsel() { this.naechstes = null; this.beiNaehe(null); }
  laeuft = false; fps = 60; bildAn = true; /** Zeichnet statt der Welt etwas anderes auf die Leinwand, zum Beispiel die Karte im Buch. */ statt: ((dt: number) => void) | null = null; private darf = false;
  /** Darf man laufen? Beim Einschalten steht die Figur garantiert an einer freien Stelle. */
  get steuerbar() { return this.darf; } set steuerbar(an: boolean) { if (an && !this.darf && this.gegend) this.freistellen(); this.darf = an; }
  private laufWeg: THREE.Vector3[] = []; private versuche = 0; private suche: Generator<void, THREE.Vector3[]> | null = null; private wartendesZiel: Ziel | null = null; private stecken = 0;
  private winkel = 0; private neigung = .34; private kNah = new THREE.Vector3();
  private fahrt: { von: THREE.Vector3; vz: THREE.Vector3; pos: THREE.Vector3; ziel: THREE.Vector3; t: number; d: number; fertig: () => void; ueber?: THREE.Vector3 } | null = null;
  private fest: { pos: THREE.Vector3; ziel: THREE.Vector3 } | null = null; private blick = new THREE.Vector3();
  /** Höhe der Bauchbinde. Das Bild rückt dann nach oben und zeigt etwas mehr. -1: Sie erscheint gleich. */
  verdecktUnten: () => number = () => 0; private hub = 0;
  private versatz = 0; versatzZiel = 0; private sicht = innerWidth;
  /** Linker Rand der Fläche, die das Bild rechts verdeckt. Dahinter wird nichts gezeichnet. */
  verdecktAb: () => number = () => innerWidth; private anker = new Map<HTMLElement, () => THREE.Vector3 | null>();
  knueppel = { x: 0, y: 0 }; /** Rechter Joystick: dreht die Kamera. */ umsehen = { x: 0, y: 0 }; private umgesehen = 0; private stufe = 3; private messZeit = 0; private bilder = 0; private ruhigBis = 4; private wechsel = 0; private rucke = 0;
  private marke: THREE.Mesh; private faden: THREE.Points; private funken: THREE.Points; private funkenDaten: { v: THREE.Vector3; l: number }[] = []; private funkenN = 0;
  private uhr = new THREE.Timer(); sonne = new THREE.DirectionalLight('#ffd9a0', 2.9); himmelslicht = new THREE.HemisphereLight('#dbe8ff', '#c4a66c', 2.15); naechstes: Ziel | null = null; beiNaehe: (z: Ziel | null) => void = () => {};

  constructor(public r: THREE.WebGLRenderer, public flaeche: HTMLCanvasElement) {
    this.szene.fog = new THREE.Fog('#f3dfc0', 70, 400);
    this.szene.add(this.himmelslicht, this.spieler); const s = this.sonne; s.position.set(-72, 50, 26); s.target.position.set(6, 0, -8);
    s.castShadow = true; s.shadow.mapSize.set(2048, 2048); const c = s.shadow.camera; c.left = c.bottom = -88; c.right = c.top = 88; c.far = 240; s.shadow.bias = -.0012; s.shadow.normalBias = .12; s.shadow.intensity = .72; this.szene.add(s, s.target);
    r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; r.shadowMap.type = THREE.PCFShadowMap;
    this.marke = new THREE.Mesh(new THREE.RingGeometry(.28, .4, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, depthWrite: false })); this.marke.visible = false; this.szene.add(this.marke);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(70 * 3), 3)); this.faden = new THREE.Points(fg, new THREE.PointsMaterial({ size: .42, map: rundTextur(), color: '#ffcf4a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.faden.frustumCulled = false; this.szene.add(this.faden);
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(260 * 3).fill(-999), 3)); this.funken = new THREE.Points(gg, new THREE.PointsMaterial({ size: .3, map: rundTextur(), color: '#ffd873', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.funken.frustumCulled = false; this.szene.add(this.funken); for (let i = 0; i < 260; i++) this.funkenDaten.push({ v: new THREE.Vector3(), l: 0 });
    this.eingaben(); this.groesse(); addEventListener('resize', () => this.groesse());
  }
  /** Wechselt in eine andere Gegend. Die alte wird vorher vollständig freigegeben. */
  async betreten(bauen: () => Promise<Gegend>) { this.verlassen(); const g = await bauen(); this.gegend = g; this.bilder = this.messZeit = this.wechsel = this.rucke = 0; this.ruhigBis = 4; this.szene.add(g.gruppe); const i = g.innen; this.himmelslicht.intensity = i ? 2.7 : 2.15; this.sonne.intensity = i ? 1.5 : 2.9; this.sonne.shadow.intensity = i ? 0 : .72; g.dichte?.(STUFEN[this.stufe].gras); this.neigung = g.kamera.neigung; this.groesse(); return g; }
  private verlassen() {
    const g = this.gegend as Gegend | undefined; if (g) this.reiten.verlassen(); this.naechstes = null; this.beiNaehe(null); this.halt(); if (!g) return;
    // Die übersetzten Malprogramme (wenige, klein) bleiben, sonst dauert jeder Wechsel viele Sekunden.
    const da = new Set<string>(); g.gruppe.traverse(o => { for (const m of [(o as THREE.Mesh).material].flat()) { if (!m || (m as THREE.ShaderMaterial).isShaderMaterial) continue; const l = (this.r.properties.get(m) as { programs?: Map<string, { usedTimes: number }> }).programs; l?.forEach((p, k) => { if (!da.has(k) && !this.gehalten.has(k)) { p.usedTimes++; this.gehalten.add(k); } da.add(k); }); } });
    g.entfernen(); this.r.renderLists.dispose(); this.gegend = undefined as unknown as Gegend;
  }
  private gehalten = new Set<string>();
  schattenBacken() { const g = this.gegend; if (g.innen) return; g.schattenModus?.(true); this.r.shadowMap.needsUpdate = true; this.r.render(this.szene, this.kamera); g.schattenModus?.(false); }
  groesse() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(Math.min(devicePixelRatio, STUFEN[this.stufe].pr)); this.r.setSize(w, h, false); this.kamera.aspect = w / h; this.kamera.fov = (w / h < 1.25 ? 60 : 52) + (this.gegend?.innen ? 6 : 0); this.versatzSetzen(); }
  private versatzSetzen() { const w = innerWidth, h = innerHeight; this.kamera.zoom = 1 - this.hub * .72; if (this.versatz > .001 || this.hub > .001 || this.sicht < w) this.kamera.setViewOffset(w, h, this.versatz * w / 2, this.hub * h / 2, this.sicht, h); else this.kamera.clearViewOffset(); this.kamera.updateProjectionMatrix(); }
  qualitaet(q: typeof einstellungen.qualitaet) { this.stufeSetzen(q === 'niedrig' ? 1 : q === 'mittel' ? 2 : q === 'hoch' ? 4 : 3); }
  private stufeSetzen(n: number) { this.stufe = n; this.gegend?.dichte?.(STUFEN[n].gras); this.groesse(); }
  setzen(x: number, z: number, blick = 0, y = this.gegend.hoehe(x, z)) { const p = this.spieler.position; p.set(x, y, z); this.gegend.physik.setzen(p); this.spieler.rotation.y = blick; this.winkel = blick + Math.PI; this.halt(); this.schulter(9); this.blickpunkt(this.blick); this.kameraFolgeziel(this.kamera.position); this.kameraFrei(this.kamera.position); this.kamera.lookAt(this.blick); }
  /** Steht die Figur nach einer Szene in einem Hindernis, rückt sie an die nächste freie Stelle. */
  private freistellen() { const p = this.spieler.position, f = this.gegend.physik; if (!f.frei(p.x, p.y, p.z)) such: for (let r = .3; r < 4; r += .3) for (let i = 0; i < 12; i++) { const x = p.x + Math.sin(i * .5236) * r, z = p.z + Math.cos(i * .5236) * r, y = f.bodenUnter(x, p.y + 1.2, z, 4); if (y !== null && f.frei(x, y, z)) { p.set(x, y, z); break such; } } f.setzen(p); }
  /** Neue Kleidung: ersetzt die Spielfigur an derselben Stelle. */
  spielerTauschen(n: ModellFigur) { this.reiten.mitTausch(() => this.tauschen(n)); }
  private tauschen(n: ModellFigur) { const a = this.spieler; n.position.copy(a.position); n.rotation.copy(a.rotation); n.visible = a.visible; this.szene.remove(a); this.szene.add(n); this.spieler = n; }

  private strahl = new THREE.Raycaster();
  private boden(x: number, y: number): THREE.Vector3 | null { this.strahl.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -y / innerHeight * 2 + 1), this.kamera); const { origin: o, direction: d } = this.strahl.ray, t = this.gegend.physik.treffer(o, d, 80, 'boden'); return t === null ? null : d.clone().multiplyScalar(t).add(o); }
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
    const z = this.gegend.ziele.filter(z => z.aktiv() && (!this.gegend.innen || this.stockwerk(z.pos().y)) && this.strahl.ray.distanceToPoint(z.pos()) < z.radius && z.pos().distanceTo(this.kamera.position) < 45)[0];
    if (z) { const p = z.pos(); if (this.beiZiel(z)) return z.aktion(); this.geheZu(p.x, p.z, this.gegend.physik.bodenUnter(p.x, p.y + .3, p.z, 4) ?? p.y, z.naehe * .7); this.wartendesZiel = z; return; }
    const b = this.boden(x, y); if (b) this.geheZu(b.x, b.z, b.y);
  }
  private beiZiel(z: Ziel, f = 1) { const p = z.pos(), s = this.spieler.position; return Math.hypot(p.x - s.x, p.z - s.z) < z.naehe * f && this.stockwerk(p.y); }
  /** In Häusern zählt nur das eigene Stockwerk. Sonst melden sich oben auch die Ziele unter dem Fußboden. */
  private stockwerk(y: number) { const d = y - this.spieler.position.y; return d < 2.6 && d > (this.gegend.innen ? -1.2 : -2.6); }
  /** Sucht einen Weg um alle Hindernisse herum. nah = so nah genügt. */
  geheZu(x: number, z: number, y = this.gegend.hoehe(x, z), nah = 0) {
    const g = this.gegend; this.wartendesZiel = null; this.stecken = 0; this.versuche = 0; this.laufWeg = []; this.marke.position.set(x, y + .08, z); this.marke.visible = true; this.suche = g.wege.suchen(this.spieler.position.clone(), new THREE.Vector3(x, y, z), nah); this.weitersuchen();
  }
  /** Sucht höchstens 5 Millisekunden pro Bild. */
  private weitersuchen() { const bis = performance.now() + 5; while (this.suche && performance.now() < bis) { const r = this.suche.next(); if (!r.done) continue; this.suche = null; this.laufWeg = r.value; const e = r.value[r.value.length - 1]; if (e) this.marke.position.set(e.x, e.y + .08, e.z); else this.halt(); } }
  get unterwegs() { return this.laufWeg.length > 0 || !!this.suche; }
  halt() { this.laufWeg = []; this.suche = null; this.marke.visible = false; this.spieler.tempo = 0; }

  private laufen(dt: number) {
    const s = this.spieler, p = s.position, g = this.gegend; const u = this.umsehen; this.umgesehen -= dt; if (this.steuerbar && Math.hypot(u.x, u.y) > .12) { this.winkel -= u.x * 2.3 * dt; this.neigung = THREE.MathUtils.clamp(this.neigung + u.y * .9 * dt, .1, .95); this.umgesehen = 1.5; } if (!this.darf) return; let rx = 0, rz = 0, rollt = false; const reitet = this.reiten.sitzt, k = this.knueppel, knueppel = Math.hypot(k.x, k.y) > .15;
    if (this.suche) this.weitersuchen(); if (knueppel) { if (this.unterwegs) this.halt(); this.wartendesZiel = null; const c = Math.cos(this.winkel), n = Math.sin(this.winkel); rx = k.x * c + k.y * n; rz = -k.x * n + k.y * c; }
    else if (this.reiten.sitzt && !this.unterwegs && this.reiten.rollt) { rollt = true; rx = Math.sin(s.rotation.y); rz = Math.cos(s.rotation.y); }
    else while (this.laufWeg.length) {
      const w = this.wartendesZiel; if (w && w.aktiv() && this.beiZiel(w, .8)) { this.halt(); this.wartendesZiel = null; w.aktion(); return; }
      const q = this.laufWeg[0]; rx = q.x - p.x; rz = q.z - p.z; if (Math.hypot(rx, rz) > (this.laufWeg.length > 1 ? .1 : .18)) break; this.laufWeg.shift(); if (!this.laufWeg.length) { this.halt(); rx = rz = 0; if (w && w.aktiv() && this.beiZiel(w)) { this.wartendesZiel = null; w.aktion(); return; } }
    }
    g.figurenPruefen(); const l = Math.hypot(rx, rz); let rest = 99; if (!knueppel && !rollt) { rest = l; for (let i = 1; i < this.laufWeg.length; i++) rest += this.laufWeg[i].distanceTo(this.laufWeg[i - 1]); } let dreh = Math.atan2(rx, rz) - s.rotation.y; dreh = Math.abs(Math.atan2(Math.sin(dreh), Math.cos(dreh)));
    if (reitet && l < .01) this.reiten.anhalten(); const v = l < .01 ? 0 : reitet ? this.reiten.tempo(rollt ? 0 : knueppel ? Math.min(1, l) : 1, rest, dreh, dt) : 4.4 * (knueppel ? Math.min(1, l) : 1), ax = p.x, az = p.z, weit = Math.min(v * dt, knueppel || rollt ? 9 : l);
    if (!v && g.physik.amBoden) { s.tempo = 0; return; }
    g.physik.bewegen(p, v ? rx / l * weit : 0, v ? rz / l * weit : 0, dt, !knueppel && !rollt); s.tempo = v; if (!v) return;
    // Kein Vorankommen: höchstens dreimal neu suchen, dann stehen bleiben statt gegen die Wand zu laufen.
    if (weit > .001 && Math.hypot(p.x - ax, p.z - az) < weit * .25) { if (rollt) this.reiten.anhalten(); this.stecken += dt; if (this.stecken > .35 && this.laufWeg.length) { const z = this.laufWeg[this.laufWeg.length - 1], w = this.wartendesZiel; if (this.versuche > 2) this.halt(); else { const n = this.versuche + 1; this.geheZu(z.x, z.z, z.y); this.wartendesZiel = w; this.versuche = n; } } else if (this.stecken > .35) s.tempo = 0; } else this.stecken = 0;
    const ziel = Math.atan2(rx, rz); let d = ziel - s.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); s.rotation.y += d * Math.min(1, dt * (reitet ? 6 : 9));
    let kd = ziel + Math.PI - this.winkel; kd = Math.atan2(Math.sin(kd), Math.cos(kd)); if (Math.abs(kd) < 2.3 && this.umgesehen <= 0) this.winkel += kd * dt * .75;
  }
  private kameraFolgeziel(aus: THREE.Vector3) { const p = this.spieler.position, g = this.gegend, r = g.kamera.abstand * (1 + this.reiten.hoch * .3), h = Math.cos(this.neigung) * r; aus.set(p.x + Math.sin(this.winkel) * h, p.y + 1.5 + this.reiten.hoch * .8 + Math.sin(this.neigung) * r, p.z + Math.cos(this.winkel) * h); if (!g.innen) aus.y = Math.max(aus.y, g.hoehe(aus.x, aus.z) + .7);
    else { aus.x += this.seite.x; aus.z += this.seite.z; // Ist hinter der Figur eine Wand, steigt die Kamera, statt ihr in den Nacken zu rücken.
      const kopf = new THREE.Vector3(p.x + this.seite.x, p.y + 1.45, p.z + this.seite.z), nach = new THREE.Vector3(Math.sin(this.winkel), 0, Math.cos(this.winkel)), t = g.physik.treffer(kopf, nach, h + .35, 'sicht'); if (t !== null) { const q = Math.max(.4, t - .35), hoch = new THREE.Vector3(0, 1, 0), auf = Math.min(g.physik.treffer(kopf, hoch, 4, 'sicht') ?? 4, g.physik.treffer(new THREE.Vector3(kopf.x + nach.x * q, kopf.y, kopf.z + nach.z * q), hoch, 4, 'sicht') ?? 4); aus.set(kopf.x + nach.x * q, kopf.y + Math.min(auf - .35, Math.max(aus.y - kopf.y, Math.sqrt(Math.max(0, r * r - q * q)) * .6)), kopf.z + nach.z * q); }
    } return aus; }
  /** In Innenräumen blickt die Kamera über die rechte Schulter. So verdeckt die eigene Figur nicht, wer vor ihr steht. */
  private seite = new THREE.Vector3(); private seitWeit = 0;
  /** Wohin die Kamera schaut. In Innenräumen ein Stück vor die Figur, sonst sähe man hinter ihr an der Wand nur den Fußboden. */
  private blickpunkt(aus: THREE.Vector3) { const p = this.spieler.position, v = this.gegend.innen ? 1.5 : 0; return aus.set(p.x + this.seite.x - Math.sin(this.winkel) * v, p.y + (v ? 1.25 : 1.35) + this.reiten.hoch * .75, p.z + this.seite.z - Math.cos(this.winkel) * v); }
  private schulter(dt: number) {
    if (!this.gegend.innen) { this.seitWeit = 0; this.seite.set(0, 0, 0); return; } const p = this.spieler.position, r = new THREE.Vector3(Math.cos(this.winkel), 0, -Math.sin(this.winkel)), t = this.gegend.physik.treffer(new THREE.Vector3(p.x, p.y + 1.45, p.z), r, SCHULTER + .4, 'sicht');
    this.seitWeit += (Math.max(0, Math.min(SCHULTER, (t ?? 99) - .4)) - this.seitWeit) * Math.min(1, dt * 4); this.seite.copy(r).multiplyScalar(this.seitWeit);
  }
  /** Steht die eigene Figur bei fester Kamera zwischen uns und jemandem, wird sie so lange unsichtbar. */
  private imWeg = false;
  private imWegPruefen() {
    const s = this.spieler, k = this.fest, p = s.position; let weg = false;
    if (k && !this.reiten.sitzt) { const verdeckt = (x: number, z: number) => { const dx = x - k.pos.x, dz = z - k.pos.z, l = Math.hypot(dx, dz); if (l < 1.2) return false; const q = ((p.x - k.pos.x) * dx + (p.z - k.pos.z) * dz) / l; return q > .1 && q < l - .75 && Math.abs((p.x - k.pos.x) * dz - (p.z - k.pos.z) * dx) / l < .5; }; weg = this.gegend.figuren.some(f => f.visible && f.hoehe > .7 && Math.hypot(f.position.x - k.ziel.x, f.position.z - k.ziel.z) < 1.9 && Math.abs(f.position.y - p.y) < 1.5 && verdeckt(f.position.x, f.position.z)); }
    if (weg !== this.imWeg || weg) { this.imWeg = weg; s.leib.visible = s.children[0].visible = !weg; }
  }
  /** Holt die Kamera vor Wände und Decken, damit man nie hindurchsieht. */
  private kameraFrei(k: THREE.Vector3) { const p = this.spieler.position, kopf = new THREE.Vector3(p.x + this.seite.x, p.y + 1.45, p.z + this.seite.z), d = k.clone().sub(kopf), l = d.length(); if (l < .01) return; d.divideScalar(l); const t = this.gegend.physik.treffer(kopf, d, l + .35, 'sicht'); if (t !== null) k.copy(kopf).addScaledVector(d, Math.max(.25, t - .35)); }
  kameraFahrt(pos: THREE.Vector3, ziel: THREE.Vector3, d = 1.6, ueber?: THREE.Vector3): Promise<void> { if (einstellungen.ruhig) d = .01; this.fahrt?.fertig(); return new Promise(fertig => { this.fahrt = { von: this.kamera.position.clone(), vz: this.blick.clone(), pos: pos.clone(), ziel: ziel.clone(), t: 0, d, fertig, ueber }; this.fest = { pos: pos.clone(), ziel: ziel.clone() }; }); }
  /** Setzt die feste Kamera ohne Fahrt, zum Beispiel beim Drehen mit dem Finger. */
  kameraStellen(pos: THREE.Vector3, ziel: THREE.Vector3) { this.fahrt?.fertig(); this.fahrt = null; this.fest = { pos: pos.clone(), ziel: ziel.clone() }; }
  kameraFolgen() { this.fahrt?.fertig(); this.fahrt = null; this.fest = null; this.versatzZiel = 0; }
  private kameraBewegen(dt: number) {
    this.imWegPruefen();     const unten = this.verdecktUnten(), vz = unten ? 0 : this.versatzZiel, hz = unten < 0 ? this.hub : unten / innerHeight; if (Math.abs(this.versatz - vz) > .0005 || Math.abs(this.hub - hz) > .0005) { const k = einstellungen.ruhig ? 1 : Math.min(1, dt * 4); this.versatz += (vz - this.versatz) * k; this.hub += (hz - this.hub) * k; this.versatzSetzen(); }
    const f = this.fahrt; if (f) { f.t += dt / f.d; const t = f.ueber ? weich(Math.min(1, f.t) ** .85) : weich(Math.min(1, f.t)); this.kamera.position.lerpVectors(f.von, f.pos, t); if (f.ueber) this.kamera.position.set(0, 0, 0).addScaledVector(f.von, (1 - t) ** 2).addScaledVector(f.ueber, 2 * t * (1 - t)).addScaledVector(f.pos, t * t); this.blick.lerpVectors(f.vz, f.ziel, t); this.kamera.lookAt(this.blick); if (f.t >= 1) { this.fahrt = null; f.fertig(); } return; }
    if (this.fest) { const t = u.uZeit.value, m = einstellungen.ruhig ? 0 : .05; this.kamera.position.set(this.fest.pos.x + Math.sin(t * .4) * m, this.fest.pos.y + Math.sin(t * .55) * m, this.fest.pos.z); this.blick.copy(this.fest.ziel); this.kamera.lookAt(this.blick); return; }
    this.schulter(dt); this.kameraFolgeziel(this.kNah); const a = 1 - Math.exp(-dt * 5); this.kamera.position.lerp(this.kNah, a); this.kameraFrei(this.kamera.position); this.blick.lerp(this.blickpunkt(new THREE.Vector3()), 1 - Math.exp(-dt * 8)); this.kamera.lookAt(this.blick); if (this.darf) this.spieler.visible = this.kamera.position.distanceTo(this.spieler.position) > 1.5;
  }
  ankern(el: HTMLElement, wo: () => THREE.Vector3 | null) { this.anker.set(el, wo); }
  loesen(el: HTMLElement) { this.anker.delete(el); }
  bildschirm(p: THREE.Vector3) { const v = p.clone().project(this.kamera); return { x: (v.x + 1) / 2 * this.sicht, y: (1 - v.y) / 2 * innerHeight, vorn: v.z < 1 }; }
  funkeln(p: THREE.Vector3, n = 24, kraft = 2.2) { const a = this.funken.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < n; i++) { const k = this.funkenN++ % 260, w = Math.random() * 6.3, q = Math.random(); a.setXYZ(k, p.x, p.y, p.z); this.funkenDaten[k].v.set(Math.cos(w) * kraft * q, kraft * (.4 + Math.random() * .8), Math.sin(w) * kraft * q); this.funkenDaten[k].l = .8 + Math.random() * .9; } }
  async farbwelle(nr: number, x: number, z: number, radius: number, sofort = false) {
    const w = u.uWellen.value[nr], g = this.gegend; w.set(x, z, 0);
    if (sofort) { w.z = radius; g.farbe?.(1); u.uRand.value = 0; return; }
    const d = einstellungen.ruhig ? 1.5 : 8; await this.verlauf(d, t => { w.z = radius * t * t * (3 - 2 * t) + .5; u.uRand.value = Math.min(1, t * 8) * (1 - t) * .9; g.farbe?.(Math.max(.001, Math.min(1, t * 1.6))); }); u.uRand.value = 0;
  }
  verlauf(d: number, f: (t: number) => void): Promise<void> { return new Promise(ok => { let t = 0; const g = (dt: number) => { t = Math.min(1, t + dt / d); f(t); if (t >= 1) { this.proBild.splice(this.proBild.indexOf(g), 1); ok(); } }; this.proBild.push(g); }); }
  private fadenZeichnen() {
    const g = this.gegend, WEG = g.weg, z = g.fadenZiel(); this.faden.visible = !!z && this.steuerbar; if (!z || !this.faden.visible) return; const p = this.spieler.position, a = this.faden.geometry.attributes.position as THREE.BufferAttribute;
    const nah = (x: number, y: number) => { let b = 0, m = 1e9; WEG.forEach((w, i) => { const d = (w.x - x) ** 2 + (w.y - y) ** 2; if (d < m) { m = d; b = i; } }); return b; };
    const i0 = nah(p.x, p.z), i1 = nah(z.x, z.y), pk: THREE.Vector2[] = [new THREE.Vector2(p.x, p.z)], s = Math.sign(i1 - i0); for (let i = i0 + s; s && i !== i1 && pk.length < 26; i += s) pk.push(WEG[i]); if (pk.length < 26) pk.push(z);
    const t = u.uZeit.value; let n = 0, rest = 1.3 + (t * 1.3 % .62); for (let i = 1; i < pk.length && n < 70; i++) { const A = pk[i - 1], B = pk[i], l = A.distanceTo(B); while (rest < l && n < 70) { const x = A.x + (B.x - A.x) * rest / l, y = A.y + (B.y - A.y) * rest / l; a.setXYZ(n, x + Math.sin(n * 1.3 + t) * .1, g.hoehe(x, y) + .38 + Math.sin(t * 2.2 + n * .5) * .1, y); n++; rest += .62; } rest -= l; }
    this.faden.geometry.setDrawRange(0, n); a.needsUpdate = true;
  }
  starten() { this.laeuft = true; this.r.setAnimationLoop(() => this.bild()); }
  anhalten() { this.laeuft = false; this.r.setAnimationLoop(null); }
  private blickfeld = new THREE.Frustum(); private kreis = new THREE.Sphere();
  schritt(dt: number) {
    u.uZeit.value += dt; u.uWind.value = einstellungen.ruhig ? .15 : 1; const G = this.gegend, ruhe = !this.darf; for (const f of [...this.proBild, ...G.proBild]) f(dt); if (this.gegend !== G) return; this.laufen(dt); if (this.gegend !== G) return; this.spieler.aktualisieren(dt); this.reiten.schritt(dt); const kp = this.kamera.position;
    this.blickfeld.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(this.kamera.projectionMatrix, this.kamera.matrixWorldInverse));
    for (const f of G.figuren) if (f.visible) { const fern = f.position.distanceTo(kp); f.ferne(fern); if (fern > 42 || !this.blickfeld.intersectsSphere(this.kreis.set(f.position, 2.5))) continue; f.blickZiel ??= new THREE.Vector3(); const p = this.spieler.position; if (f.position.distanceToSquared(p) < 90 && !f.userData.starr) f.blickZiel.set(p.x, p.y + 1.25, p.z); else f.blickZiel = null; f.aktualisieren(dt); }
    this.kameraBewegen(dt); this.kamera.updateMatrixWorld(); u.uKam.value.copy(this.kamera.matrixWorld); u.uBlick.value.copy(this.blick); G.aktualisieren?.(this.kamera, dt, ruhe); if (!ruhe) this.fadenZeichnen(); else this.faden.visible = false; if (this.marke.visible) { const s = 1 + Math.sin(u.uZeit.value * 6) * .14; this.marke.scale.set(s, 1, s); }
    const a = this.funken.geometry.attributes.position as THREE.BufferAttribute; this.funkenDaten.forEach((f, i) => { if (f.l <= 0) return; f.l -= dt; f.v.y -= dt * 2.4; if (f.l <= 0) a.setXYZ(i, 0, -999, 0); else a.setXYZ(i, a.getX(i) + f.v.x * dt, a.getY(i) + f.v.y * dt, a.getZ(i) + f.v.z * dt); }); a.needsUpdate = true;
    let nz: Ziel | null = null, nd = 1e9; if (this.steuerbar) for (const z of G.ziele) if (z.aktiv() && this.beiZiel(z)) { const p = z.pos(), d = Math.hypot(p.x - this.spieler.position.x, p.z - this.spieler.position.z); if (d < nd) { nd = d; nz = z; } } if (nz !== this.naechstes) { this.naechstes = nz; this.beiNaehe(nz); }
    for (const [el, wo] of this.anker) { const p = wo(); if (!p) { el.style.visibility = 'hidden'; continue; } const b = this.bildschirm(p); el.style.visibility = b.vorn ? 'visible' : 'hidden'; el.style.transform = `translate(-50%,-50%) translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`; }
  }
  bild() {
    this.uhr.update(); const roh = this.uhr.getDelta(), dt = Math.min(.06, roh); if (this.statt) { this.statt(dt); return; } if (!this.bildAn || !this.gegend) return; const w = innerWidth, h = innerHeight, sicht = Math.min(w, Math.max(80, Math.ceil(this.verdecktAb()) + 28)); if (sicht !== this.sicht) { this.sicht = sicht; this.versatzSetzen(); } this.schritt(dt); if (!this.gegend) return; this.zeichnen(w, h);
    // Ein einzelner langer Ruck, etwa beim Laden, sagt nichts über das Gerät.
    if (roh > .25 && ++this.rucke < 3) { this.bilder = this.messZeit = 0; this.ruhigBis = Math.max(this.ruhigBis, 2); return; } if (roh <= .25) this.rucke = 0;
    this.bilder++; this.messZeit += roh; if (this.messZeit >= 1.5) { this.fps = this.bilder / this.messZeit; this.bilder = 0; this.messZeit = 0; this.ruhigBis -= 1.5; if (einstellungen.qualitaet === 'auto' && this.ruhigBis < 0 && !document.hidden) { if (this.fps < (this.stufe > 1 ? 42 : 32) && this.stufe > 0) { this.stufeSetzen(this.stufe - 1); this.ruhigBis = 4; this.wechsel++; } else if (this.fps > 57 && this.stufe < 3 && this.wechsel < 3) { this.stufeSetzen(this.stufe + 1); this.ruhigBis = 12; } } }
  }
  /** Zeichnet nur den Teil des Bildes, den man sieht. */
  private zeichnen(w: number, h: number) { const r = this.r, teil = this.sicht < w; if (teil) { r.setViewport(0, 0, this.sicht, h); r.setScissor(0, 0, this.sicht, h); r.setScissorTest(true); } r.render(this.szene, this.kamera); if (teil) { r.setScissorTest(false); r.setViewport(0, 0, w, h); } }
  /** Ein einzelnes Bild, wenn alles andere ruht, zum Beispiel hinter dem offenen Buch. */
  auffrischen() { if (this.gegend && this.laeuft) this.zeichnen(innerWidth, innerHeight); }
  info() { return { fps: Math.round(this.fps), stufe: this.stufe, aufrufe: this.r.info.render.calls, dreiecke: this.r.info.render.triangles }; }
}
