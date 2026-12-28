// Was Gegenden vom Spiel brauchen, und was jede Gegend mitbringt.
import { igel } from '../welt/tierfiguren';
import * as THREE from 'three';
import begegnungen from '../inhalte/begegnungen.yaml';
import { schild, sprich, weg } from '../ui/ui';
import type { Gegend, Ziel } from '../welt/gegend';
import type { Welt } from '../welt/welt';
import type { Erzaehlort } from '../begegnungen/tiermaerchen';
import type { Grossmutterort } from '../begegnungen/grossmutter';
import type { Hexenort } from '../begegnungen/hexenhaus';
import type { Mahlort } from '../begegnungen/mahlwerk';
import type { Nachtort } from '../begegnungen/raeubernacht';
import type { Detektivort } from '../begegnungen/turmzimmer';
import type { Katerort } from '../begegnungen/kater';
import type { Hofort } from '../begegnungen/schlosshof';
import { pferdZeichen } from '../buch/truhe';
export interface Leitung {
  w: Welt; beschaeftigt(): boolean;
  /** Führt ein Erlebnis aus. Solange kann man nicht laufen, aber jederzeit Pause machen. */
  erleben(f: () => Promise<void>, danach?: () => void): void;
  /** Kleine Entdeckung: ein paar Sätze am Wegrand. */
  entdeckung(zeilen: () => any): () => void;
  /** Ein Tier erzählt sein Märchen, danach gibt es Fragen und ein Geschenk. */
  tier(id: string, o: Erzaehlort): Promise<void>; kater(o: Katerort): Promise<void>; grossmutter(o: Grossmutterort): Promise<void>; hexenhaus(o: Hexenort): Promise<void>; waldfee(o: Erzaehlort): Promise<void>; mahlwerk(o: Mahlort): Promise<void>; raeubernacht(o: Nachtort): Promise<void>; schneiderlein(o: Erzaehlort): Promise<void>; zwerge(o: Erzaehlort): Promise<void>; turmzimmer(o: Detektivort): Promise<void>; schlosshof(o: Hofort): Promise<void>; labyrinth(): Promise<void>;
  igel(ort: string): Promise<void>; reisen(gegend: string, eingang: string): void; tauben: { besuch(): Promise<void>; ende(): void; anmelden(g: Gegend): void };
}
export interface Bauplan {
  /** Landschaft, Räume und feste Körper. Hängt nicht vom Spielstand ab. */
  bauen(): Promise<Gegend>;
  /** Figuren, Ziele und Bühnen passend zum Spielstand. */
  beleben(g: Gegend, l: Leitung): void;
}
export const zielBauer = (g: Gegend, l: Leitung) => (id: string, x: number, z: number, text: Ziel['text'], naehe: number, radius: number, y: number, aktion: () => void, aktiv = () => true, boden = g.hoehe(x, z)) => { const p = g.gruppe.position.clone().set(x, boden + y, z); g.ziele.push({ id, pos: () => p, radius, naehe, text, aktiv: () => !l.beschaeftigt() && aktiv(), aktion }); };
/** Der Igel ist immer schon da, denn an jedem Posten steht jemand aus seiner Familie. Texte: inhalte/begegnungen.yaml, Kennung = Posten. */
export function igelAufstellen(g: Gegend, l: Leitung, posten: [string, number, number, number][]) {
  const w = l.w, ziel = zielBauer(g, l);
  for (const [n, x, z, r] of posten) {
    const f = g.figur(igel(), x, z, r), wer = begegnungen.igel.werIstDa[n] ?? 'Igel', kind = wer === 'Igelkind'; if (kind) f.scale.setScalar(.68); (g.gruppe.userData.igel ??= {})[n] = f; let gerufen = false;
    ziel('igel-' + n, x, z, `🦔 Mit ${wer === 'Igelfrau' ? 'der Igelfrau' : kind ? 'dem Igelkind' : 'dem Igel'} sprechen`, 2.8, 1, .6, () => l.erleben(async () => { w.steuerbar = false; w.halt(); f.redet = 4; const q = f.position, s = Math.sin(r), c = Math.cos(r); await w.kameraFahrt(new THREE.Vector3(q.x + s * 3.4 + c * .9, q.y + 1.5, q.z + c * 3.4 - s * .9), new THREE.Vector3(q.x, q.y + (kind ? .5 : .75), q.z), .9); await l.igel(n); }));
    g.proBild.push(() => { const d = f.position.distanceTo(w.spieler.position); if (d > 26) gerufen = false; if (!gerufen && d < 10 && w.steuerbar && !l.beschaeftigt()) { gerufen = true; f.jubel = 1.4; const s = schild('Ick bün all hier!', 'ruf', () => w.bildschirm(f.position.clone().add(new THREE.Vector3(0, 1.75, 0)))); setTimeout(() => weg(s), 3200); } });
  }
}
/** Ein alter Baum mit Gesicht: Beim Ansprechen fährt die Kamera vor ihn. */
export function baumZiel(g: Gegend, l: Leitung, id: string, o: THREE.Vector2, blick: number, zeile: () => any) { const w = l.w, s = Math.sin(blick), c = Math.cos(blick), y = g.hoehe(o.x, o.y); zielBauer(g, l)(id, o.x + s * 1.4, o.y + c * 1.4, '🌳 Den alten Baum ansehen', 3, 1.4, 2, () => l.erleben(async () => { w.steuerbar = false; w.halt(); await w.kameraFahrt(new THREE.Vector3(o.x + s * 5.4 + c * .9, y + 2.1, o.y + c * 5.4 - s * .9), new THREE.Vector3(o.x + s * 1.9, y + 2.1, o.y + c * 1.9), 1.1); await sprich(zeile(), 'Aha!'); })); }
/** Das eigene Pferd zum Aufsteigen antippen. */
export function pferdZiel(g: Gegend, l: Leitung) { const w = l.w, ort = new THREE.Vector3(); g.ziele.push({ id: 'pferd', text: () => pferdZeichen() + ' Aufsteigen', radius: 1.5, naehe: 2.7, pos: () => ort.copy(w.reiten.pferd?.position ?? ort).setY((w.reiten.pferd?.position.y ?? -99) + 1.2), aktiv: () => !l.beschaeftigt() && w.reiten.da && !w.reiten.sitzt && !w.reiten.rennt, aktion: () => w.reiten.aufsteigen() }); }
