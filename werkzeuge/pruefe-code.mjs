// Prüft den Speichercode: Hin- und Rückweg, falsche und vertauschte Wörter.
import { createServer } from 'vite';
const v = await createServer({ server: { middlewareMode: true }, logLevel: 'error', appType: 'custom' });
const { codeErzeugen: E, codeLesen: L, WOERTER: W } = await v.ssrLoadModule('/src/kern/code.ts');
let n = 0, fehler = 0;
for (let i = 0; i < 1 << 21; i += 7) { const s = { stationen: i & 127, kammern: (i >> 7) & 3, seiten: i >> 9 }; const r = L(E(s)).stand; n++; if (!r || r.stationen !== s.stationen || r.kammern !== s.kammern || r.seiten !== s.seiten) fehler++; }
let falsch = 0, tausch = 0;
for (let k = 0; k < 60; k++) {
  const c = E({ stationen: k * 37 & 127, kammern: k & 3, seiten: k * 613 & 4095 });
  for (let p = 0; p < 4; p++) for (const w of W) if (w !== c[p]) { const d = [...c]; d[p] = w; if (L(d).stand) falsch++; }
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) if (c[a] !== c[b]) { const d = [...c]; [d[a], d[b]] = [d[b], d[a]]; if (L(d).stand) tausch++; }
}
console.log(`${n} Spielstände geprüft, Fehler: ${fehler}. Unerkannt: falsches Wort ${falsch}, Vertauschung ${tausch}`);
console.log('Start:', E({ stationen: 0, kammern: 0, seiten: 0 }).join(' – '), '| nach Station 1:', E({ stationen: 1, kammern: 0, seiten: 0 }).join(' – '));
await v.close(); process.exit(fehler + falsch + tausch ? 1 : 0);
