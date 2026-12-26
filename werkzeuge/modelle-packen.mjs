// Baut aus den Quaternius-Paketen (CC0) kleine GLB-Dateien.
// Aufruf: node werkzeuge/modelle-packen.mjs <Ordner Natur/glTF> <Ordner Dorf/glTF> <Ordner Fantasy Props/glTF>
// Mit „-“ statt eines Ordners bleibt die Datei, wie sie ist.
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, mergeDocuments, unpartition, quantize, textureCompress, weld } from '@gltf-transform/functions';
import sharp from 'sharp';
import fs from 'node:fs';
const [, , natur, dorf, moebel] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
async function paket(ordner, namen, ziel, groesse) {
  if (!ordner || ordner === '-') return;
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
  paket(moebel, ['Table_Large', 'Bench', 'Stool', 'Chair_1', 'Bed_Twin1', 'Cabinet', 'Nightstand_Shelf', 'Bookcase_2', 'BookStand', 'BookGroup_Medium_1', 'BookGroup_Medium_2', 'BookGroup_Small_1', 'Book_Stack_1', 'Book_5', 'Scroll_1', 'Chandelier', 'Lantern_Wall', 'CandleStick', 'Candle_1', 'Chest_Wood', 'Barrel', 'Barrel_Apples', 'FarmCrate_Apple', 'FarmCrate_Carrot', 'Crate_Wooden', 'Bucket_Wooden_1', 'Workbench', 'Shelf_Simple', 'Shelf_Small_Bottles', 'Peg_Rack', 'Rope_1', 'Mug', 'Table_Plate', 'Pot_1', 'Vase_4', 'Bag'], 'public/modelle/moebel.glb', 512),
]);
