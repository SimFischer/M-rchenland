// Alle Gegenden. Eine neue Gegend oder ein neuer Innenraum bekommt eine eigene Datei und einen Eintrag hier.
import type { Bauplan } from './leitung';
import { labyrinth } from './labyrinth';
import { muehle } from './muehle';
import { geissenhaus } from './geissenhaus';
import { talwiesen } from './talwiesen';
import { grossmutterhaus } from './grossmutterhaus';
import { hexenhaus } from './hexenhaus';
import { knusperwald } from './knusperwald';
import { raeuberstube } from './raeuberstube';
import { raeuberwald } from './raeuberwald';
import { schlosshof } from './schlosshof';
import { schloss } from './schloss';
import { turmzimmer } from './turmzimmer';
import { wald } from './wald';
import { zauberberge } from './zauberberge';
import { ziegenhof } from './ziegenhof';
export const GEGENDEN: Record<string, Bauplan> = { tal: talwiesen, muehle, hof: ziegenhof, geissenhaus, wald, grossmutterhaus, knusperwald, hexenhaus, raeuberwald, raeuberstube, zauberberge, turmzimmer, schlosshof, labyrinth, schloss };
