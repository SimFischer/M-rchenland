// Alle gebauten Stationen. Eine neue Station braucht: Inhaltsdatei, Bühne und einen Eintrag hier.
import { brunnen } from './brunnen';
import { ziegenhof } from './ziegenhof';
import { waldweg } from './waldweg';
import { knusperhaus } from './knusperhaus';
import { raeuberhaus } from './raeuberhaus';
import { turm } from './turm';
import { hecke } from './hecke';
import { schloss } from './schloss';
import type { Station } from './station';
export const BAUTEN: Station[] = [brunnen, ziegenhof, waldweg, knusperhaus, raeuberhaus, turm, hecke, schloss];
