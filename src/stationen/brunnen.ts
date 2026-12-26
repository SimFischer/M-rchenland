// Station 1: Am Brunnen (Der Froschkönig), Präteritum. Texte und Ablauf stehen in inhalte/station1-brunnen.yaml.
import inhalt from '../inhalte/station1-brunnen.yaml';
import { Brunnen3D } from './brunnen-bild';
import type { Station } from './station';
export const brunnen: Station = { id: 'brunnen', inhalt, gegend: 'tal', ankunft: { x: -1, z: 11, blick: Math.PI }, karte: { x: .25, y: .78, text: '👑 Am Brunnen' }, buehne: (w, g) => new Brunnen3D(w, g) };
