// Station 8: Im Schloss (Rumpelstilzchen). Texte und Ablauf stehen in inhalte/station8-schloss.yaml.
import inhalt from '../inhalte/station8-schloss.yaml';
import { Schloss3D } from './schloss-bild';
import type { Station } from './station';
export const schloss: Station = { id: 'schloss', inhalt, gegend: 'schloss', ankunft: { x: 0, z: -2.6, blick: Math.PI }, karte: { x: .68, y: .11, text: '👑 Im Schloss' }, buehne: (w, g) => new Schloss3D(w, g) };
