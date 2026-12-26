// Station 4: Am Knusperhaus (Hänsel und Gretel). Texte und Ablauf stehen in inhalte/station4-knusperhaus.yaml.
import inhalt from '../inhalte/station4-knusperhaus.yaml';
import { Knusperhaus3D } from './knusperhaus-bild';
import type { Station } from './station';
export const knusperhaus: Station = { id: 'knusperhaus', inhalt, gegend: 'knusperwald', ankunft: { x: -7.4, z: 5, blick: 2.2 }, karte: { x: .34, y: .52, text: '🏠 Am Knusperhaus' }, buehne: (w, g) => new Knusperhaus3D(w, g) };
