// Station 5: Am Räuberhaus (Die Bremer Stadtmusikanten). Texte und Ablauf stehen in inhalte/station5-raeuberhaus.yaml.
import inhalt from '../inhalte/station5-raeuberhaus.yaml';
import { Raeuberhaus3D } from './raeuberhaus-bild';
import type { Station } from './station';
export const raeuberhaus: Station = { id: 'raeuberhaus', inhalt, gegend: 'raeuberwald', ankunft: { x: -1.5, z: 3.7, blick: 2.4 }, karte: { x: .86, y: .76, text: '🏚️ Am Räuberhaus' }, buehne: (w, g) => new Raeuberhaus3D(w, g) };
