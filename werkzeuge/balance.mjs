// Spielt ganze Wege durch den Märchenwettstreit: vom Startdeck bis zum Sieg gegen Rumpelstilzchen als Meister.
// Aufruf: node werkzeuge/balance.mjs [Anzahl]. Drei Arten von Kindern: Wie gut legen sie, wie oft wissen sie die Antwort?
import { createServer } from 'vite'; globalThis.location = { search: '' };
const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }), lade = f => v.ssrLoadModule('/src/kartenspiel/' + f);
const { GEGNER, K, STARTDECK, ZIEHBAR } = await lade('karten.ts'), R = await lade('regeln.ts'), S = await lade('sammlung.ts'), { ideen } = await lade('deck.ts'), N = Number(process.argv[2]) || 60;
function partie(deck, g, grad, kind, wissen) {
  const s = R.neu(deck, grad === 2 ? GEGNER[g].meister : GEGNER[g].deck), wann = 2 + Math.floor(Math.random() * 4);
  while (!s.ende) { const w = s.dran, klug = w ? R.WISSEN[grad] : wissen; if (R.kannLegen(s)) {
    if (!w && s.runde === wann && Math.random() < wissen) s.s[0].naechste += R.FRAGEBONUS; const z = R.computerZug(s, w ? R.KOENNEN[g][grad] : kind); R.legen(s, z.nr, z.seite);
    for (let i = 0; i < 3; i++) if (R.komboMerkmale(s, w, i).length) { s.s[w].geprueft[i] = true; if (w ? grad > 0 : Math.random() < wissen) s.s[w].kombo[i] = R.KOMBO; }
    for (let f; (f = R.bundFrage(s, w));) R.bundLohn(s, w, f, Math.random() < klug); } R.weiter(s); }
  return R.gewonnen(s) >= 2;
}
for (const [name, kind, wissen] of [['schwächer', .35, .45], ['mittel', .65, .65], ['stark', .92, .85]]) {
  const je = Array.from({ length: 9 }, () => []), karten = Array.from({ length: 9 }, () => []), alles = [];
  for (let n = 0; n < N; n++) { S.stand.karten = [...STARTDECK]; S.stand.gold = []; S.stand.siege = [0, 0, 0]; S.stand.buecher = [0]; let summe = 0;
    // Der kürzeste Weg über Geselle zum nächsten Gegner wäre möglich. Gezählt wird hier jede Stufe der Reihe nach.
    for (let stufe = 0; stufe < 9; stufe++) { const g = Math.floor(stufe / 3), grad = stufe % 3; let m = 0, sieg = false; while (!sieg && m < 60) { while (S.stand.buecher.length) S.packOeffnen(); const d = ideen(S.stand.karten)[m % 3 === 2 ? 1 : 0].deck; sieg = partie(d, g, grad, kind, wissen); m++; S.belohnen(g, grad, sieg); } je[stufe].push(m); summe += m; karten[stufe].push(S.stand.karten.length); } alles.push(summe); }
  const mittel = l => (l.reduce((a, b) => a + b, 0) / l.length).toFixed(1); console.log(name.padEnd(10), 'Partien je Stufe', je.map(mittel).join(' '), '| höchstens', Math.max(...je.flat()), '| Karten danach', karten.map(l => Math.round(mittel(l))).join(' '), '| gesamt', mittel(alles));
}
await v.close();
