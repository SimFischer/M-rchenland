# Das verzauberte Märchenbuch

Ein stummes 3D-Lernspiel zu Märchen für die 5. Klasse, gedacht für das iPad im Querformat.
Stand: Einführung mit dem Igel (Der Hase und der Igel, Laufen lernen), Station 1 (Der Froschkönig, Präteritum), Station 2 (Ziegenhof: Aufbau eines Märchens und Märchenzahlen), Station 3 (Waldweg: Zeit und Ort, Gut und Böse), Station 4 (Knusperhaus: Satzanfänge und Umstellen), Station 5 (Räuberhaus: wörtliche Rede und Redeverben, mit Nachtwache im Haus und Schneiderlein), Station 6 (Am Turm: Märchenmerkmale mit Textstellen belegen, mit Turmzimmer und Zwergenrätseln), Station 7 (An der Dornenhecke: Märchensprache, mit Schlosshof), Talwiesen, Mühle, Geißenhaus, Tiefer Wald, Großmutters Haus, der Wald am Knusperhaus und das Knusperhaus von innen. In beiden Waldteilen gibt es eine Suche nach sieben verlorenen Dingen (Texte und Fundorte: `waldsuche.yaml`). Auf dem Dachboden der Mühle steht das Müllerrätsel zur zeitlichen Reihenfolge (`mahlwerk.yaml`). Die Einführung steht in `begegnungen.yaml` unter `igel > maerchen`, die Vertiefung zu Station 3 in `grossmutter.yaml`, die zu Station 4 in `hexenhaus.yaml`, die zu Station 6 in `turmzimmer.yaml`, die zu Station 7 in `schlosshof.yaml`.
Tiere und Figuren erzählen ihre Märchen und stellen dazu Fragen (Leseverstehen). Damit schaltet man Reittiere, Sättel, Zaumzeug, Kleider und Hüte frei.

- Keine Anmeldung, keine Namen, keine Datensammlung. Der Spielstand bleibt auf dem Gerät.
- Weiterspielen auf einem anderen Gerät geht mit dem Zauberspruch aus vier Wörtern.
- Nach dem ersten Laden läuft das Spiel auch ohne Internet.
- Ohne 3D-Grafik startet eine gemalte Karte mit denselben Aufgaben (`?flach` erzwingt sie).

## Inhalte ändern
Alle Texte und Aufgaben stehen in `src/inhalte/*.yaml`, jeweils mit Erklärung am Anfang der Datei.
`tiermaerchen.yaml` enthält die Märchen der Tiere, ihre Fragen und das Sackrätsel des Katers. `geschenke.yaml` legt fest, was es wofür gibt: `braucht` nennt einen Ort (`ziegenhof`), eine goldene Seite (`seite:2`) oder mehreres mit `+`.
`zauberwoerter.yaml` nicht umsortieren, sonst gelten alte Zaubersprüche nicht mehr.

## Aufbau
- `src/gegenden/`: Orte zum Herumlaufen (Landschaft oder Innenraum). Es ist immer nur einer geladen, beim Verlassen wird er vollständig freigegeben. Vorlage für Innenräume: `muehle.ts`.
- `src/stationen/`: Lernstationen. Eine neue Station besteht aus einer Inhaltsdatei mit `ablauf`, einer Bühne (was man sieht) und einem Eintrag in `index.ts`. Die Aufgabenarten stehen in `bausteine.ts`. Auf der 2D-Karte läuft sie ohne eigene Bühne.
- `src/begegnungen/tiermaerchen.ts` und `kater.ts`: Erzählen, Nachlesen, Fragen, Belohnung.
- `src/buch/buchbilder.ts`: die gemalten Bilder auf den Buchseiten im Vorspann.
- `src/kern/spielstand.ts`: der einzige Ort, an dem sich der Spielstand ändert (`merken`).
- `src/welt/physik.ts` und `wege.ts`: feste Körper mit Rapier und die Wegsuche.
- `src/welt/tiere.ts` und `reiten.ts`: Tiere mit Skelett, Felle der Pferde, Aufsteigen, Reiten, Rufen. `src/gegenden/taltiere.ts` stellt die Tiere ins Tal.
- Neues Pferd: Fell in `tiere.ts` (`FELLE`), neues Reittier: Eintrag bei `REITTIER`, jeweils dazu ein Eintrag in `src/inhalte/geschenke.yaml`. Mit `?pferde=alle` in der Adresse sind alle Pferde zur Ansicht frei.
- `werkzeuge/tiere-packen.mjs` baut `tiere.glb` aus dem Quaternius-Paket.
- `src/welt/moebel.ts`: Möbel für Innenräume. `stelle(Name, x, y, z, Drehung, Größe)`, am Ende `fertig()`. Feste Körper dazu legt der Ort selbst an.
- Die Stückliste der Möbel steht in `werkzeuge/modelle-packen.mjs`. Beispiel für den Aufruf: `node werkzeuge/modelle-packen.mjs - - <Ordner Fantasy Props/glTF>`.

## Bauen
`npm install`, dann `npm run dev` (Entwicklung), `npm run build` (fertige Fassung in `dist`), `npm run pruefen` (Speichercode testen).

Quellen und Lizenzen: siehe [CREDITS.md](CREDITS.md).

Aktualisierung: Das Spiel startet aus dem Speicher des Geräts und lädt eine neue Fassung im Hintergrund. Ist die Startseite noch offen, lädt sie danach von selbst neu (src/kern/aktuell.ts). Das Datum der Fassung steht unten auf der Startseite.
