// Baut aus den Quaternius-Paketen (CC0) zwei kleine GLB-Dateien.
// Aufruf: node werkzeuge/modelle-packen.mjs <Ordner Natur/glTF> <Ordner Dorf/glTF>
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, mergeDocuments, unpartition, quantize, textureCompress, weld } from '@gltf-transform/functions';
import sharp from 'sharp';
import fs from 'node:fs';
const [, , natur, dorf] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
async function paket(ordner, namen, ziel, groesse) {
  const doc = new Document();
  const szene = doc.createScene('alle');
  for (const n of namen) {
    const d = await io.read(`${ordner}/${n}.gltf`);
    for (const m of d.getRoot().listMaterials()) { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setOcclusionTexture(null); }
    for (const me of d.getRoot().listMeshes()) for (const p of me.listPrimitives()) { p.setAttribute('TANGENT', null); p.setAttribute('TEXCOORD_1', null); }
    const knoten = d.getRoot().listScenes()[0].listChildren();
    const huelle = d.createNode(n);
    for (const k of knoten) huelle.addChild(k);
    d.getRoot().listScenes()[0].addChild(huelle);
    const karte = mergeDocuments(doc, d);
    const s = karte.get(d.getRoot().listScenes()[0]);
    for (const k of s.listChildren()) szene.addChild(k);
    s.dispose();
  }
  await doc.transform(dedup(), weld(), prune({ keepAttributes: true }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [groesse, groesse], quality: 82 }), quantize(), unpartition());
  await io.write(ziel, doc);
  console.log(ziel, (fs.statSync(ziel).size / 1024 | 0) + ' KB', doc.getRoot().listMaterials().map(m => m.getName()).join(' '));
}
await Promise.all([
  paket(natur, ['Fern_1', 'Flower_3_Group', 'Flower_4_Single', 'Mushroom_Common', 'Rock_Medium_1', 'Rock_Medium_2', 'Pebble_Round_1'], 'public/modelle/natur.glb', 512),
  paket(dorf, ['Wall_UnevenBrick_Straight', 'Wall_UnevenBrick_Door_Round', 'Wall_UnevenBrick_Window_Thin_Round', 'Wall_Plaster_WoodGrid', 'Wall_Plaster_Window_Wide_Round', 'Wall_Plaster_Straight', 'Window_Wide_Round1', 'Window_Thin_Round1', 'WindowShutters_Wide_Round_Open', 'Door_1_Round', 'Corner_Exterior_Wood', 'Corner_Exterior_Brick', 'Roof_RoundTiles_6x6', 'Roof_RoundTiles_4x6', 'Roof_Front_Brick6', 'Roof_Front_Brick4', 'Prop_Chimney', 'Prop_Crate', 'Prop_Wagon', 'Prop_WoodenFence_Single', 'Prop_Vine4', 'Prop_Vine1', 'Roof_Tower_RoundTiles'], 'public/modelle/dorf.glb', 512),
]);
