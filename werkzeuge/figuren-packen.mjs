// Baut aus den KayKit-Paketen „Adventurers“ und „Character Animations“ (beide CC0) eine kleine GLB-Datei mit Körperteilen, einem Skelett und Bewegungen.
// Aufruf: node werkzeuge/figuren-packen.mjs <Ordner Adventurers> <Ordner Character Animations> <Ordner Fantasy Weapons Bits>
// Jedes Körperteil ist ein Netz. _STUECK nummeriert seine zusammenhängenden Stücke (0 = größtes), damit das Spiel Haare, Brauen und so weiter einzeln färben oder weglassen kann.
import { NodeIO, Document } from '@gltf-transform/core';
import { prune, quantize, unpartition } from '@gltf-transform/functions';
import sharp from 'sharp';
import fs from 'node:fs';
const [ADV, ANI, WAF] = process.argv.slice(2), ziel = 'public/modelle/figuren.glb', io = new NodeIO();
const TEILE = { Rogue: { Head: 'frau', Body: 'wams', ArmLeft: 'wamsL', ArmRight: 'wamsR', LegLeft: 'stiefelL', LegRight: 'stiefelR' }, Mage: { Head: 'frauZopf', Body: 'robe', ArmLeft: 'robeL', ArmRight: 'robeR', Hat: 'zauberhut', Cape: 'umhang' }, Ranger: { Head: 'mann' }, Barbarian: { Head: 'alter' }, Knight: { Head: 'ritterkopf', Body: 'ruestung', ArmLeft: 'ruestungL', ArmRight: 'ruestungR', LegLeft: 'ruestungBeinL', LegRight: 'ruestungBeinR', Helmet: 'helm' } };
const BEWEGUNG = { General: { Idle_A: 6, Idle_B: 6, Interact: 12 }, MovementBasic: { Walking_A: 14, Running_A: 16 }, Simulation: { Cheering: 14, Waving: 10, Sit_Chair_Idle: 5, Sit_Floor_Idle: 5 } };
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };

const doc = new Document(), puffer = doc.createBuffer(), szene = doc.createScene('figuren'), acc = (typ, a, norm = false) => doc.createAccessor().setType(typ).setArray(a).setNormalized(norm).setBuffer(puffer);
let haut, knoten; // Skelett der ersten Figur, für alle gleich
for (const [figur, teile] of Object.entries(TEILE)) {
  const R = (await io.read(`${ADV}/Characters/gltf/${figur}.glb`)).getRoot(), s = R.listSkins()[0], namen = s.listJoints().map(j => j.getName());
  if (!haut) {
    knoten = new Map(); haut = doc.createSkin('skelett').setInverseBindMatrices(acc('MAT4', new Float32Array(s.getInverseBindMatrices().getArray()))); const rig = doc.createNode('skelett'); szene.addChild(rig);
    for (const j of s.listJoints()) knoten.set(j.getName(), doc.createNode(j.getName()).setTranslation(j.getTranslation()).setRotation(j.getRotation()).setScale(j.getScale()));
    for (const j of s.listJoints()) { const e = knoten.get(j.getParentNode().getName()); (e ?? rig).addChild(knoten.get(j.getName())); haut.addJoint(knoten.get(j.getName())); } haut.setSkeleton(knoten.get('root'));
  }
  const reihe = haut.listJoints().map(j => j.getName()), { data, info } = await sharp(Buffer.from(R.listTextures()[0].getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const [teil, name] of Object.entries(teile)) {
    const n = R.listNodes().find(k => k.getName() === `${figur}_${teil}`), [p] = n.getMesh().listPrimitives(), P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), I = p.getIndices().getArray(), z = P.getCount();
    const v = Array.from({ length: z }, (_, i) => i), f = i => { while (v[i] !== i) i = v[i] = v[v[i]]; return i; }, ort = new Map(); for (let i = 0; i < z; i++) { const k = P.getElement(i, []).map(x => Math.round(x * 2e3)).join(); if (ort.has(k)) v[f(i)] = f(ort.get(k)); else ort.set(k, i); } for (let i = 0; i < I.length; i += 3) { v[f(I[i])] = f(I[i + 1]); v[f(I[i + 1])] = f(I[i + 2]); }
    const zahl = new Map(); for (let i = 0; i < z; i++) zahl.set(f(i), (zahl.get(f(i)) ?? 0) + 1); const rang = new Map([...zahl].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([k], i) => [k, i]));
    const pos = [], nor = [], far = [], st = [], jo = [], we = []; for (let i = 0; i < z; i++) {
      pos.push(...P.getElement(i, [])); nor.push(...N.getElement(i, [])); st.push(rang.get(f(i))); jo.push(...J.getElement(i, []).map(x => reihe.indexOf(namen[x]))); we.push(...W.getElement(i, []));
      const [a, b] = U.getElement(i, []), o = (Math.min(info.height - 1, Math.floor((b % 1) * info.height)) * info.width + Math.min(info.width - 1, Math.floor((a % 1) * info.width))) * 3; far.push(...[0, 1, 2].map(k => Math.round(Math.sqrt(lin(data[o + k])) * 255)));
    }
    const prim = doc.createPrimitive().setIndices(acc('SCALAR', new Uint16Array(I))).setAttribute('POSITION', acc('VEC3', new Float32Array(pos))).setAttribute('NORMAL', acc('VEC3', new Float32Array(nor))).setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(jo))).setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(we))).setAttribute('_FARBE', acc('VEC3', new Uint8Array(far))).setAttribute('_STUECK', acc('SCALAR', new Uint8Array(st)));
    szene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)).setSkin(haut)); console.log(name, z, 'Ecken', rang.size, 'Stücke');
  }
}
for (const [datei, name] of Object.entries({ sword_B: 'schwert', sword_A: 'holzschwert', shield_A: 'schild', wand_A: 'stab' })) {
  const R = (await io.read(`${WAF}/Assets/gltf/${datei}.gltf`)).getRoot(), [p] = R.listMeshes()[0].listPrimitives(), U = p.getAttribute('TEXCOORD_0'), { data, info } = await sharp(Buffer.from(R.listTextures()[0].getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }), far = [];
  for (let i = 0; i < U.getCount(); i++) { const [a, b] = U.getElement(i, []), o = (Math.min(info.height - 1, Math.floor((b % 1) * info.height)) * info.width + Math.min(info.width - 1, Math.floor((a % 1) * info.width))) * 3; far.push(...[0, 1, 2].map(k => Math.round(Math.sqrt(lin(data[o + k])) * 255))); }
  szene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(doc.createPrimitive().setIndices(acc('SCALAR', new Uint16Array(p.getIndices().getArray()))).setAttribute('POSITION', acc('VEC3', new Float32Array(p.getAttribute('POSITION').getArray()))).setAttribute('NORMAL', acc('VEC3', new Float32Array(p.getAttribute('NORMAL').getArray()))).setAttribute('_FARBE', acc('VEC3', new Uint8Array(far)))))); console.log(name, U.getCount(), 'Ecken');
}
for (const [datei, liste] of Object.entries(BEWEGUNG)) {
  const R = (await io.read(`${ANI}/Animations/gltf/Rig_Medium/Rig_Medium_${datei}.glb`)).getRoot();
  for (const [name, takt] of Object.entries(liste)) {
    const a = R.listAnimations().find(x => x.getName() === name), dauer = Math.max(...a.listSamplers().map(s => s.getInput().getMax([])[0])), n = Math.round(dauer * takt) + 1, neu = doc.createAnimation(name), zeit = acc('SCALAR', Float32Array.from({ length: n }, (_, i) => dauer * i / (n - 1)));
    for (const c of a.listChannels()) {
      const k = knoten.get(c.getTargetNode()?.getName()), weg = c.getTargetPath(); if (!k || weg === 'scale') continue; const s = c.getSampler(), e = s.getInput().getArray(), o = s.getOutput(), g = o.getElementSize(), w = new Float32Array(n * g), ruhe = weg === 'rotation' ? k.getRotation() : k.getTranslation();
      let j = 0, vor = null, bewegt = 0; for (let i = 0; i < n; i++) { const t = dauer * i / (n - 1); while (j < e.length - 2 && e[j + 1] < t) j++; const m = Math.min(j + 1, e.length - 1), q = e[m] > e[j] ? Math.max(0, Math.min(1, (t - e[j]) / (e[m] - e[j]))) : 0, A = o.getElement(j, []), B = o.getElement(m, []); const vz = g === 4 && A.reduce((x, y, r) => x + y * B[r], 0) < 0 ? -1 : 1; let r = A.map((x, y) => x + (B[y] * vz - x) * q); if (g === 4) { const l = Math.hypot(...r); r = r.map(x => x / l); if (vor && r.reduce((x, y, h) => x + y * vor[h], 0) < 0) r = r.map(x => -x); vor = r; } w.set(r, i * g); bewegt = Math.max(bewegt, Math.min(Math.hypot(...r.map((x, y) => x - ruhe[y])), g === 4 ? Math.hypot(...r.map((x, y) => x + ruhe[y])) : 9)); }
      if (weg === 'translation' && bewegt < .004) continue; // steht schon in der Ruhehaltung
      const still = bewegt < .002, aus = still ? w.slice(0, g) : w; const sa = doc.createAnimationSampler().setInput(still ? acc('SCALAR', new Float32Array([0])) : zeit).setOutput(g === 4 ? acc('VEC4', Int16Array.from(aus, x => Math.round(x * 32767)), true) : acc('VEC3', new Float32Array(aus))).setInterpolation('LINEAR'); neu.addSampler(sa).addChannel(doc.createAnimationChannel().setTargetNode(k).setTargetPath(weg).setSampler(sa));
    }
  }
}
await doc.transform(prune({ keepAttributes: true, keepLeaves: true }), quantize({ pattern: /^(NORMAL|WEIGHTS_0)$/ }), unpartition()); await io.write(ziel, doc); console.log(ziel, (fs.statSync(ziel).size / 1024 | 0) + ' KB');
