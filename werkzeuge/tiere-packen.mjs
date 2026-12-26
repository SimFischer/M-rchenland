// Baut aus dem Quaternius-Paket „Ultimate Animated Animals“ (CC0) eine kleine GLB-Datei.
// Aufruf: node werkzeuge/tiere-packen.mjs <Ordner glTF>
// Jedes Tier wird ein einziges Netz. Das Merkmal _TEIL sagt, zu welcher Farbfläche ein Punkt gehört (Fell, Mähne, Hufe …).
import { NodeIO, Document } from '@gltf-transform/core';
import { dedup, prune, mergeDocuments, unpartition, quantize, weld, resample } from '@gltf-transform/functions';
import fs from 'node:fs';
const ordner = process.argv[2], ziel = 'public/modelle/tiere.glb', io = new NodeIO();
const TIERE = { pferd: ['Horse', ['Idle', 'Idle_2', 'Eating', 'Walk', 'Gallop']], esel: ['Donkey', ['Idle', 'Eating', 'Walk', 'Gallop']], kuh: ['Cow', ['Idle', 'Eating']], reh: ['Deer', ['Idle', 'Eating', 'Walk', 'Gallop']], hirsch: ['Stag', ['Idle', 'Eating', 'Walk', 'Gallop']], fuchs: ['Fox', ['Idle', 'Idle_2', 'Walk', 'Gallop']], wolf: ['Wolf', ['Idle', 'Idle_2', 'Walk', 'Gallop', 'Death']] };
const inv = m => { const o = new Float64Array(16), [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m, D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g); o[0] = (e * i - f * h) / D; o[1] = (c * h - b * i) / D; o[2] = (b * f - c * e) / D; o[4] = (f * g - d * i) / D; o[5] = (a * i - c * g) / D; o[6] = (c * d - a * f) / D; o[8] = (d * h - e * g) / D; o[9] = (b * g - a * h) / D; o[10] = (a * e - b * d) / D; for (let k = 0; k < 3; k++) o[12 + k] = -(o[k] * x + o[4 + k] * y + o[8 + k] * z); o[15] = 1; return o; };
const mal = (a, b) => { const o = new Float64Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const punkt = (m, p, w) => [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r] * w);

const doc = new Document(), alle = doc.createScene('alle');
for (const [name, [datei, bewegungen]] of Object.entries(TIERE)) {
  const d = await io.read(`${ordner}/${datei}.gltf`), R = d.getRoot(), haut = R.listSkins()[0], knochen = haut.listJoints(), puffer = R.listBuffers()[0], traeger = R.listNodes().find(n => n.getMesh() && n.getSkin());
  const P = [], N = [], J = [], W = [], T = [], I = [], teile = [], farben = [];
  for (const k of R.listNodes().filter(n => n.getMesh())) for (const p of k.getMesh().listPrimitives()) {
    const m = p.getMaterial(); let t = teile.indexOf(m.getName()); if (t < 0) { t = teile.push(m.getName()) - 1; farben.push(m.getBaseColorFactor().slice(0, 3).map(v => +v.toFixed(4))); }
    const start = P.length / 3, pos = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), jo = p.getAttribute('JOINTS_0'), we = p.getAttribute('WEIGHTS_0');
    // Starre Teile wie das Geweih hängen an einem Knochen: in die Ruhehaltung umrechnen und dort festmachen.
    let starr = null; if (!k.getSkin()) { let q = k, lokal = k.getMatrix(); while (!knochen.includes(q = q.getParentNode())) lokal = mal(q.getMatrix(), lokal); const nr = knochen.indexOf(q); starr = { nr, m: mal(inv(haut.getInverseBindMatrices().getElement(nr, [])), lokal) }; }
    for (let i = 0; i < pos.getCount(); i++) { let a = pos.getElement(i, []), b = nor.getElement(i, []); if (starr) { a = punkt(starr.m, a, 1); b = punkt(starr.m, b, 0); const l = Math.hypot(...b); b = b.map(v => v / l); } P.push(...a); N.push(...b); T.push(t); J.push(...(starr ? [starr.nr, 0, 0, 0] : jo.getElement(i, []))); W.push(...(starr ? [1, 0, 0, 0] : we.getElement(i, []))); }
    for (const i of p.getIndices().getArray()) I.push(start + i); if (!k.getSkin()) k.setMesh(null);
  }
  const acc = (typ, a) => d.createAccessor().setType(typ).setArray(a).setBuffer(puffer), prim = d.createPrimitive().setIndices(acc('SCALAR', new Uint16Array(I))).setAttribute('POSITION', acc('VEC3', new Float32Array(P))).setAttribute('NORMAL', acc('VEC3', new Float32Array(N))).setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(J))).setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(W))).setAttribute('_TEIL', acc('SCALAR', new Uint8Array(T)));
  traeger.setMesh(d.createMesh(name).addPrimitive(prim).setExtras({ teile, farben }));
  for (const a of R.listAnimations()) { if (!bewegungen.includes(a.getName())) { a.dispose(); continue; } for (const c of a.listChannels()) if (/^PoleTarget/.test(c.getTargetNode()?.getName() ?? '') || c.getTargetPath() === 'scale') c.dispose(); a.setName(name + ':' + a.getName()); }
  // Ruhige Bewegungen brauchen wenige Stützstellen, schnelle mehr. Zwischenwerte rechnet das Spiel selbst.
  for (const a of R.listAnimations()) { const zeiten = new Map(), bilder = /Walk|Gallop/.test(a.getName()) ? 20 : 6; for (const s of a.listSamplers()) {
    const e = s.getInput().getArray(), o = s.getOutput(), n = o.getElementSize(), dauer = Math.max(...a.listSamplers().map(x => x.getInput().getMax([])[0])), k = Math.max(2, Math.round(dauer * bilder) + 1), neu = new Float32Array(k * n); if (!zeiten.has(k)) zeiten.set(k, d.createAccessor().setType('SCALAR').setArray(Float32Array.from({ length: k }, (_, i) => dauer * i / (k - 1))).setBuffer(puffer));
    let j = 0, vor = null; for (let i = 0; i < k; i++) { const z = dauer * i / (k - 1); while (j < e.length - 2 && e[j + 1] < z) j++; const m = Math.min(j + 1, e.length - 1), q = e[m] > e[j] ? Math.max(0, Math.min(1, (z - e[j]) / (e[m] - e[j]))) : 0, A = o.getElement(j, []), B = o.getElement(m, []); if (n === 4 && A.reduce((s, v, x) => s + v * B[x], 0) < 0) for (let x = 0; x < 4; x++) B[x] *= -1; let v = A.map((w, x) => w + (B[x] - w) * q); if (n === 4) { const l = Math.hypot(...v); v = v.map(w => w / l); if (vor && v.reduce((s, w, x) => s + w * vor[x], 0) < 0) v = v.map(w => -w); vor = v; } neu.set(v, i * n); }
    s.setInput(zeiten.get(k)).setOutput(d.createAccessor().setType(o.getType()).setArray(neu).setBuffer(puffer)).setInterpolation('LINEAR'); } }
  // Verschiebungen, die sich nicht ändern, stehen schon in der Ruhehaltung.
  for (const a of R.listAnimations()) for (const c of a.listChannels()) if (c.getTargetPath() === 'translation') { const o = c.getSampler().getOutput(), r = c.getTargetNode().getTranslation(); let gross = 0; for (let i = 0; i < o.getCount(); i++) gross = Math.max(gross, ...o.getElement(i, []).map((v, x) => Math.abs(v - r[x]))); if (gross < 3e-3) c.dispose(); }
  await d.transform(resample({ tolerance: 1e-3 }));
  for (const a of R.listAnimations()) for (const c of a.listChannels()) if (c.getTargetPath() === 'rotation') { const o = c.getSampler().getOutput(), v = o.getArray(); if (v instanceof Float32Array) o.setArray(Int16Array.from(v, x => Math.round(Math.max(-1, Math.min(1, x)) * 32767))).setNormalized(true); }
  const sz = R.listScenes()[0], huelle = d.createNode(name); for (const k of sz.listChildren()) huelle.addChild(k); sz.addChild(huelle);
  const karte = mergeDocuments(doc, d), s = karte.get(sz); for (const k of s.listChildren()) alle.addChild(k); s.dispose();
}
const benutzt = new Set(); for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { benutzt.add(p.getIndices()); p.listAttributes().forEach(a => benutzt.add(a)); } for (const s of doc.getRoot().listSkins()) benutzt.add(s.getInverseBindMatrices()); for (const a of doc.getRoot().listAnimations()) for (const s of a.listSamplers()) { benutzt.add(s.getInput()); benutzt.add(s.getOutput()); }
for (const a of doc.getRoot().listAccessors()) if (!benutzt.has(a)) a.dispose();
await doc.transform(dedup(), weld(), prune({ keepAttributes: true, keepLeaves: true, keepExtras: true }), quantize({ pattern: /^(NORMAL|WEIGHTS_0)$/ }), unpartition());
await io.write(ziel, doc); console.log(ziel, (fs.statSync(ziel).size / 1024 | 0) + ' KB', doc.getRoot().listMeshes().map(m => m.getName() + ' ' + JSON.stringify(m.getExtras().teile) + ' ' + m.listPrimitives()[0].getAttribute('POSITION').getCount()).join('\n'));
