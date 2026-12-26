// Alle Gegenden. Eine neue Gegend oder ein neuer Innenraum bekommt eine eigene Datei und einen Eintrag hier.
import type { Bauplan } from './leitung';
import { muehle } from './muehle';
import { geissenhaus } from './geissenhaus';
import { talwiesen } from './talwiesen';
import { grossmutterhaus } from './grossmutterhaus';
import { wald } from './wald';
import { ziegenhof } from './ziegenhof';
export const GEGENDEN: Record<string, Bauplan> = { tal: talwiesen, muehle, hof: ziegenhof, geissenhaus, wald, grossmutterhaus };
