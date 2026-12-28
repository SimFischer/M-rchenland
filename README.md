# Das verzauberte Märchenbuch

Ein stummes 3D-Lernspiel zu Märchen für die 5. Klasse, gedacht für das iPad im Querformat.
Stand: Alle acht Stationen sind fertig, dazu die Einführung mit dem Igel, freiwillige Orte und Rätsel am Weg und der Bereich für Lehrkräfte.
Die Texte der freiwilligen Orte: `begegnungen.yaml` (Igel, Tauben), `grossmutter.yaml`, `hexenhaus.yaml`, `raeuberhaus.yaml`, `turmzimmer.yaml`, `schlosshof.yaml`, `waldsuche.yaml`, `mahlwerk.yaml`, `schneiderlein.yaml`, `zwerge.yaml`, `labyrinth.yaml`.
Tiere und Figuren erzählen ihre Märchen und stellen dazu Fragen (Leseverstehen). Damit schaltet man Reittiere, Sättel, Zaumzeug, Kleider und Hüte frei.

- Keine Anmeldung, keine Namen, keine Datensammlung. Der Spielstand bleibt auf dem Gerät.
- Weiterspielen auf einem anderen Gerät geht mit dem Zauberspruch aus vier Wörtern.
- Nach dem ersten Laden läuft das Spiel auch ohne Internet.
- Ohne 3D-Grafik startet eine gemalte Karte mit denselben Aufgaben (`?flach` erzwingt sie).

## Bereich für Lehrkräfte
Adresse: https://simfischer.github.io/M-rchenland/lehrkraft.html (im Spiel nicht verlinkt, aber ohne Passwort)
- Kurze Anleitung für den Unterricht.
- „Alles freigeschaltet testen“: eigener Test-Spielstand (Platz 9) mit allen Orten, Belohnungen und dem Märchenwettstreit. Die drei Spielstände der Kinder bleiben unberührt.
- Link für die Klasse: Orte ein- und ausschalten, Kurzfassung, alle Orte sofort offen. Der Link sieht so aus: `?klasse=1234568k` (Nummern der Orte, `k` = Kurzfassung, `o` = offen). `?klasse=12345678` stellt alles zurück.
- Zauberspruch für jeden Spielstand erzeugen und lesen.
- Alle Lösungen, auch zum Drucken. Sie entstehen aus den Inhaltsdateien und ändern sich mit ihnen.

Ausgeschaltete Orte gelten als bunt, der Weg dahinter bleibt frei. Dauerhaft für alle geht das in `stationen.yaml` (`an: false`).

## Inhalte ändern
Alle Texte und Aufgaben stehen in `src/inhalte/*.yaml`, jeweils mit Erklärung am Anfang der Datei.
`tiermaerchen.yaml` enthält die Märchen der Tiere, ihre Fragen und das Sackrätsel des Katers. `geschenke.yaml` legt fest, was es wofür gibt: `braucht` nennt einen Ort (`ziegenhof`), eine goldene Seite (`seite:2`), etwas Erlebtes (`gesehen:baer`, merkt sich nur das Gerät) oder mehreres mit `+`.
`zauberwoerter.yaml` nicht umsortieren, sonst gelten alte Zaubersprüche nicht mehr.

## Aufbau
- `src/gegenden/`: Orte zum Herumlaufen (Landschaft oder Innenraum). Es ist immer nur einer geladen, beim Verlassen wird er vollständig freigegeben. Vorlage für Innenräume: `muehle.ts`.
- `src/stationen/`: Lernstationen. Eine neue Station besteht aus einer Inhaltsdatei mit `ablauf`, einer Bühne (was man sieht) und einem Eintrag in `index.ts`. Die Aufgabenarten stehen in `bausteine.ts`. Auf der 2D-Karte läuft sie ohne eigene Bühne.
- `src/begegnungen/tiermaerchen.ts` und `kater.ts`: Erzählen, Nachlesen, Fragen, Belohnung.
- `src/buch/buchbilder.ts`: die gemalten Bilder auf den Buchseiten im Vorspann.
- `src/buch/landkarte.ts`: die 3D-Karte im Buch. Gerettete Orte sind dort bunt. `src/buch/einband.ts`: Einband und Seiten des Märchenbuchs.
- `src/kern/spielstand.ts`: der einzige Ort, an dem sich der Spielstand ändert (`merken`).
- `src/kern/klasse.ts`: liest die Einstellungen aus dem Klassenlink. `src/lehrkraft/`: die Seite für Lehrkräfte, ihre Texte stehen in `lehrkraft.yaml`. Eine neue Aufgabenart braucht eine Zeile in `loesungen.ts`.
- `src/welt/physik.ts` und `wege.ts`: feste Körper mit Rapier und die Wegsuche.
- `src/welt/tiere.ts` und `reiten.ts`: Tiere mit Skelett, Felle, Sättel und Zaumzeug für alle Reittiere, Aufsteigen, Reiten, Rufen. `src/gegenden/taltiere.ts` stellt die Tiere ins Tal und die erzählenden Tiere an ihre Orte: Pferd und Kuh im Tal, Reh im Tiefen Wald, Fuchs im Knusperwald, Esel im Räuberwald, Bär in den Zauberbergen.
- `src/welt/spielfigur.ts` und `gepaeck.ts`: Kleider, Rüstungen und alles, was die Figur in der Hand, am Gürtel oder auf dem Rücken trägt.
- Neues Pferd: Fell in `tiere.ts` (`FELLE`), neues Reittier: Eintrag bei `REITTIER`, jeweils dazu ein Eintrag in `src/inhalte/geschenke.yaml`. Mit `?pferde=alle` in der Adresse sind alle Reittiere, Sättel und Zaumzeuge zur Ansicht frei.
- `werkzeuge/tiere-packen.mjs` baut `tiere.glb` aus dem Quaternius-Paket.
- `src/welt/moebel.ts`: Möbel für Innenräume. `stelle(Name, x, y, z, Drehung, Größe)`, am Ende `fertig()`. Feste Körper dazu legt der Ort selbst an.
- Die Stückliste der Möbel steht in `werkzeuge/modelle-packen.mjs`. Beispiel für den Aufruf: `node werkzeuge/modelle-packen.mjs - - <Ordner Fantasy Props/glTF>`.

## Bonusspiel „Märchenwettstreit“
Ein Kartenspiel mit den Figuren des Märchenlandes (`kartenspiel.html`). Der Eingang steht im Schloss an der Festtafel und erscheint, wenn das Schloss gerettet ist. Danach fragt es nach einem Zauberwort, das die Lehrkraft verrät, sobald der Entwurf im Heft steht.
- Karten, Gegner, Fragen, Texte und das Zauberwort: `src/inhalte/kartenspiel.yaml`. Leeres Zauberwort (`""`) heißt: sofort offen.
- `src/kartenspiel/regeln.ts`: Regeln und Computergegner ohne Bild. `sammlung.ts`: Karten, Wunderbücher, Sammelspruch aus sieben Wörtern. `figuren.ts`: welche Figur zu welcher Karte gehört. `tisch.ts`: das 3D-Bild. `kulisse.ts`: die Märchenwelt rund um das Buch. `auftritte.ts`: die kurze Szene jeder Karte beim Ausspielen und die Ruhebewegungen. `wunderbuch.ts`: das fliegende Märchenbuch, aus dem je fünf neue Karten steigen. `spiel.ts`: Ablauf und Oberfläche.
- Mit `kartenspiel.html?probe` startet es ohne Schloss und Zauberwort, dazu gibt es einen Knopf für alle Karten.
- `oberflaeche.ts`, `album.ts`, `partie.ts`, `buecher.ts`, `fest.ts`: die einzelnen Seiten. `deck.ts`: Hilfen beim Deckbau. `zeichen.ts`: alle gezeichneten Symbole.
- Welche Karten ein Sieg bringen kann, steht unter `wunderbuecher`, die Fragen zum Märchen-Bund unter `maerchenfragen`. `node werkzeuge/balance.mjs 100` rechnet nach, wie lange Kinder zum Sammeln brauchen.
- `npm run pruefen-karten` spielt 2000 Partien durch und prüft Regeln und Sammelspruch.
- Ohne 3D-Grafik gibt es dieses Spiel nicht.

## Rosenlabyrinth und Bonusspiel „Der große Irrgarten“
Im Schlossgarten steht ein freiwilliges Labyrinth mit sechs Gabelungen, die Belohnung ist das Flügelpferd. Der Irrgarten mit Stoppuhr (`labyrinth.html`) hat drei Größen, jedes Mal neue Wege und eine eigene Bestzeit je Spielstand.
- Alle Fragen, Texte und Größen: `src/inhalte/labyrinth.yaml`.
- `src/welt/irrgarten.ts` plant und baut die Hecken, `src/begegnungen/labyrinth.ts` stellt Fragen und Wegweiser auf, `src/labyrinth/spiel.ts` ist das Bonusspiel. `labyrinth.html?saat=7` zeigt immer denselben Weg.

## Bauen
`npm install`, dann `npm run dev` (Entwicklung), `npm run build` (fertige Fassung in `dist`), `npm run pruefen` (Speichercode testen).

Quellen und Lizenzen: siehe [CREDITS.md](CREDITS.md).

Aktualisierung: Das Spiel startet aus dem Speicher des Geräts und lädt eine neue Fassung im Hintergrund. Ist die Startseite noch offen, lädt sie danach von selbst neu (src/kern/aktuell.ts).
