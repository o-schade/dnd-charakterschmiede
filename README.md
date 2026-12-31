# Charakterschmiede – D&D 5.5e (2024), deutsch

**Diese Seite wurde vollständig mit [Claude](https://claude.ai) (Claude Code) erstellt.**

Charaktererstellung für den privaten Gebrauch. Reines HTML/CSS/JavaScript ohne Installation:
**[Seite öffnen](https://o-schade.github.io/dnd-charakterschmiede/)** oder `index.html` im Browser öffnen.

## Wie es entstanden ist
Die Vorgaben kamen auf Deutsch im Chat, umgesetzt hat sie Claude:

1. **Buchseiten digitalisieren:** fotografierte/gescannte Seiten per OCR auslesen und korrekturlesen, daraus durchsuchbare Text-PDFs.
2. **Texte auslesen:** Claude hat Python-Skripte geschrieben (u. a. mit `pdfplumber`), die Spalten, Überschriften, Tabellen und Zauber erkennen und als JSON speichern.
   Die SRD-Daten stammen aus den JSON-Auszügen des Projekts [WorldQuill](https://github.com/ElodinderBarde/WorldQuill) und werden mit `tools/build_data.py` umgewandelt.
3. **Seite programmieren:** Regelberechnung, Oberfläche und Charakterbogen in reinem HTML/CSS/JavaScript.
4. **Charakterbogen:** Die Vorlage wird als Bild hinterlegt, die ausfüllbaren Felder liegen passgenau darüber.
5. **Testen:** automatisierte Durchläufe in einem unsichtbaren Browser (Playwright) samt Bildschirmfotos, auch in Handybreite.

OCR-Fehler und Regelfehler sind möglich. Im Zweifel gilt das Buch.

## Was geht
- Gegnergenerator im Spielleiter-Reiter: Wertekästen im Stil von 2024, frei zusammengestellt oder aus einer der 330 Monster-Vorlagen des SRD, zum Drucken; mehrere Gegner lassen sich als Gruppe in einem Dokument (auch als PDF) drucken, mit TP-Kästchen zum Ankreuzen (Standard- oder ausgewürfelte TP); Zufallsbegegnungen nach Gruppenstufe, Schwierigkeit, Ort und bevorzugter Gegnerart
- 12 Klassen (Stufe 1–20, Klassenkombination), 9 Spezies, 4 Hintergründe und eigene Hintergründe nach Spielleiterhandbuch
- Attributswerte: Standardsatz, auf der Seite würfeln, eigene Würfe eintragen, Punktkosten, freie Eingabe
- Startausrüstung, eigenes 50-GM-Paket oder Gold, Einkaufen, Geld für höhere Startstufen
- Zauberwahl, Talente, Kampfstile, Waffenbeherrschung, Anrufungen, Metamagie
- Bearbeitbarer Charakterbogen zum Drucken oder als PDF

Charaktere liegen im Speicher des Browsers. Zur Sicherung „Exportieren“ verwenden.

## Mehr als das SRD
Ohne Buchdatei zeigt die Seite eine selbst gezeichnete Bogenvorlage mit demselben Aufbau (`js/vorlage.js`).
Dieses Repository enthält nur Inhalte aus dem SRD 5.2.1. Alles Weitere (Bücher, Originalbogen) steckt in einer
eigenen Datei, die nicht Teil des Repositorys ist. Sie kann neben Spielerinhalten auch Monster (`monster`), magische Gegenstände und Nachschlagetexte enthalten. Auf der ersten Seite („Klasse“) ganz oben über „Paket importieren“ hochladen; sie bleibt im Browser.
**Buchtexte, PDFs und diese Datei nicht einchecken.**

```json
{
  "name": "Paketname",
  "zauber": [{ "name": "", "stufe": 1, "klassen": ["magier"], "kopf": "", "zeit": "", "reichweite": "", "komponenten": "", "dauer": "", "konz": false, "ritual": false, "text": "", "ersetzt": "Name in der SRD (optional)" }],
  "talente": [{ "name": "", "kat": "ORIGIN | GENERAL | FIGHTING_STYLE | EPIC_BOON | DARK | MARK", "kopf": "", "text": "" }],
  "hintergruende": [{ "name": "", "attribute": ["str", "dex", "con"], "talent": "", "skills": ["", ""], "werkzeug": "", "paket": [["Dolch", 2]], "gm": 0 }],
  "spezies": [{ "name": "", "groessen": ["Mittelgroß"], "tempo": 9, "merkmale": [{ "name": "", "text": "" }] }],
  "gegenstaende": [{ "name": "", "typ": "Abenteurerausrüstung", "preis": 100, "kopf": "", "info": "", "text": "" }],
  "unterklassen": [{ "klasse": "barbar", "name": "", "merkmale": [{ "stufe": 3, "name": "", "text": "" }], "zauber": { "3": [""] } }]
}
```
`preis` ist in Kupfermünzen (100 = 1 GM).

Eine Sammeldatei bündelt mehrere Pakete: `{ "name": "", "pakete": [ … ], "bogenbilder": ["data:image/jpeg;base64,…", "…"] }`.

Pakete können außerdem ganze Klassen mitbringen (`klassen`, Aufbau wie in `js/core.js`, dazu `merkmale`)
und deren Zauberliste (`zauberlisten`: `{ "klassen-id": ["Zaubername"] }`).

Zauberpaket aus einer eigenen Textfassung bauen: `python3 -I tools/phb_zauber.py zauber.pdf zauber.paket.json`.

## Noch nicht enthalten
Werte von Vertrauten und Tiergestalten, Merkmale mit eigener Wahl in Unterklassen
(z. B. Jäger, Drakonische Elementaffinität: im Bogen als Text eintragen).

## Lizenz der Regeltexte
Dieses Werk enthält Material aus dem Systemreferenzdokument 5.2.1 („SRD 5.2.1“) von Wizards of the Coast LLC,
verfügbar unter https://www.dndbeyond.com/srd. Das SRD 5.2.1 ist lizenziert gemäß Creative Commons
Namensnennung 4.0 International Public License (verfügbar unter https://creativecommons.org/licenses/by/4.0/legalcode.de).

## Weitere Paketfelder

- `klassenmerkmale`: `{klassenid: [{stufe,name,text}]}` ersetzt die Merkmale der SRD-Fassung.
- `unterklassen`: zusätzlich `zaubern` (Zauberwirken durch die Unterklasse), `auswahl` (`{key,titel,anzahl:{stufe:n},optionen,skills}`), `rkUngeruestet`.
- `talente`: zusätzlich `tpProStufe`, `tp`, `werkzeugWahl`, `werkzeugFest`, `ruestung`, `waffen`, `rettungWahl`, `zauberAuswahl`.
- `nachschlagen`: `[{kapitel,titel,text}]` erscheint im Reiter „Nachschlagen“.
