// Der Wandteppich der Märchenweberei: Jeder gewählte Baustein wird als Kreuzstichbild eingewebt.
// Gemalt wird klein (ein Bildpunkt = ein Stich), danach bekommt jeder Stich seinen Faden.
import inhalt from '../inhalte/station8-schloss.yaml';
import { spiel } from '../kern/spielstand';

const W = 232, H = 178, S = 4, IK = 25;
export interface Feld { id: string; name: string; anzahl?: number; [k: string]: any }
export const KAMMERN: { nr: number; titel: string; felder: Feld[] }[] = [inhalt.kammer1, inhalt.kammer2, inhalt.kammer3];
/** Kammer n ist fertig, aber ihre Fäden liegen auf einem anderen iPad. */
export const nurImHeft = (n: number) => spiel.stand.kammern >= n && !KAMMERN[n - 1].felder.some(f => spiel.stand.plan.faeden[f.id]?.length);
const GRUND = [['#26416e', '#355c86', '#3f7a72'], ['#5c2140', '#7d2f3d', '#a3502f'], ['#285045', '#3f7348', '#8a9a3e']];

export function teppichMalen(ziel?: HTMLCanvasElement): HTMLCanvasElement {
  const k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d', { willReadFrequently: true })!; g.textAlign = 'center'; g.textBaseline = 'middle';
  // Rahmen mit Rautenborte
  g.fillStyle = '#7a1f2e'; g.fillRect(0, 0, W, H); g.fillStyle = '#e8b84a'; g.fillRect(3, 3, W - 6, H - 6); g.fillStyle = '#5a1826'; g.fillRect(5, 5, W - 10, H - 10); g.fillStyle = '#e8b84a';
  const raute = (x: number, y: number, r = 2.6) => { g.beginPath(); g.moveTo(x - r, y); g.lineTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.fill(); };
  for (let x = 11; x < W - 8; x += 7) { raute(x, 9); raute(x, H - 9); } for (let y = 11; y < H - 8; y += 7) { raute(9, y); raute(W - 9, y); }
  // Titelband
  const x0 = 14, b = W - 28, titel = spiel.stand.plan.titel; g.fillStyle = '#f0dcae'; g.fillRect(x0, 14, b, 20); g.fillStyle = '#6a1c2c'; let gr = 15; do g.font = `700 ${gr}px Almendra, serif`; while (g.measureText(titel || '· · ·').width > b - 10 && --gr > 7); g.fillText(titel || '· · ·', W / 2, 25);
  KAMMERN.forEach((q, n) => {
    const y = 37 + n * 43, h = 41, [f1, f2, f3] = GRUND[n], v = g.createLinearGradient(0, y, 0, y + h); v.addColorStop(0, f1); v.addColorStop(1, f2); g.fillStyle = v; g.fillRect(x0, y, b, h);
    // Landschaft im Hintergrund: Hügel, spitze Berge, Schlosstürme
    g.fillStyle = f3; g.beginPath(); g.moveTo(x0, y + h); for (let i = 0; i <= 12; i++) { const x = x0 + b * i / 12; if (n === 1) g.lineTo(x, y + h - (i % 2 ? 13 : 4)); else g.lineTo(x, y + h - 6 - Math.sin(i * 1.1) * 3); } g.lineTo(x0 + b, y + h); g.fill(); if (n === 2) for (const x of [.08, .5, .92]) { g.fillRect(x0 + b * x - 3, y + 20, 6, 20); g.beginPath(); g.moveTo(x0 + b * x - 5, y + 20); g.lineTo(x0 + b * x, y + 9); g.lineTo(x0 + b * x + 5, y + 20); g.fill(); }
    if (n === 0) for (let i = 0; i < 9; i++) { g.fillStyle = '#f0d890'; g.fillRect(x0 + 6 + (i * 53) % (b - 10), y + 2 + (i * 7) % 8, 1, 1); } g.fillStyle = '#e8b84a'; g.fillRect(x0, y + h, b, 2);
    const heft = nurImHeft(n + 1), stuecke = q.felder.flatMap(f => { const l = spiel.stand.plan.faeden[f.id] ?? []; return Array.from({ length: f.anzahl ?? 1 }, (_, i) => l[i]?.z ?? ''); }), weite = b / stuecke.length;
    stuecke.forEach((z, i) => { const x = x0 + weite * (i + .5), m = y + h / 2; if (heft) { g.fillStyle = '#ffd45e'; raute(x, m, 9); g.fillStyle = f1; raute(x, m, 5); g.fillStyle = '#ffd45e'; raute(x, m, 2); return; }
      if (!z) { g.fillStyle = '#ffffff66'; for (let a = 0; a < 12; a++) g.fillRect(Math.round(x + Math.cos(a * .5236) * 8), Math.round(m + Math.sin(a * .5236) * 8), 1, 1); return; }
      g.fillStyle = '#f6e8c4'; g.beginPath(); g.arc(x, m, Math.min(weite / 2 - .5, 15), 0, 7); g.fill(); g.strokeStyle = '#e8b84a'; g.lineWidth = 1.4; g.stroke();
      if (/^\d+$/.test(z)) { g.fillStyle = '#8a2436'; g.font = `700 ${z.length > 2 ? 14 : 20}px Almendra, serif`; g.fillText(z, x, m + 1); } else { g.fillStyle = '#000'; g.font = `${Math.min(IK - 5, weite - 7)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.fillText(z, x, m + 1); } });
  });
  // Aus Bildpunkten werden Kreuzstiche: helle Diagonalen, dunkle Ecken, unregelmäßige Fäden
  const q = g.getImageData(0, 0, W, H).data, c = ziel ?? document.createElement('canvas'); if (c.width !== W * S) { c.width = W * S; c.height = H * S; } const z = c.getContext('2d')!, o = z.createImageData(W * S, H * S), d = o.data;
  const LICHT = [1.1, .92, .92, 1.06, .92, 1.16, 1.12, .9, .9, 1.1, 1.14, .9, 1.02, .9, .88, .84];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, u = .95 + ((x * 73 + y * 151) % 17) / 170; for (let a = 0; a < S; a++) for (let e = 0; e < S; e++) { const j = ((y * S + a) * W * S + x * S + e) * 4, l = LICHT[a * 4 + e] * u; d[j] = q[i] * l; d[j + 1] = q[i + 1] * l; d[j + 2] = q[i + 2] * l; d[j + 3] = 255; } }
  z.putImageData(o, 0, 0); return c;
}
