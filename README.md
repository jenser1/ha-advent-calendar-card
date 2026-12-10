<p align="center">
  <img src="https://raw.githubusercontent.com/jenser1/ha-advent-calendar-card/main/docs/logo.png" alt="Logo ha-adventskalender: ein Haus mit Adventskalender, Schleife, Tannenbaum und Geschenk" width="320">
</p>

# 🎄 Adventskalender-Card für Home Assistant

Ein Adventskalender für dein Home-Assistant-Dashboard – gemacht für die deutschsprachige Community. Vom 1. bis 24. Dezember öffnet sich jeden Tag ein Türchen mit einem Tipp, einem Video oder einem Projekt rund um Home Assistant. Die Videos stammen von deutschsprachigen Home-Assistant-YouTubern, die dem Kalender ausdrücklich zugestimmt haben.

![Adventskalender mit Schneefall: Das heutige Türchen klappt auf und zeigt seinen Inhalt (Beispiel)](https://raw.githubusercontent.com/jenser1/ha-advent-calendar-card/main/docs/demo.gif)

**Kostenlos, Open Source (MIT), ohne Konto und ohne Cloud.**

## Was die Karte kann

- 24 Türchen, die sich nur an ihrem Tag öffnen lassen – verpasste Türchen bleiben zu
- Jede Person in deinem Home Assistant hat ihren eigenen Öffnungsstand, auf Handy, Tablet und PC gleich
- Drei Looks: `winter`, `kids` und `nerd`, dazu auf Wunsch Schneefall
- Freiwillig: Beim Öffnen blinkt eine Lampe, startet einen Lichteffekt oder spielt Weihnachtsmusik – alles im visuellen Editor einstellbar
- Vor dem 1. Dezember ausprobieren mit einem Testdatum (nur für Admins)

## Installation

Voraussetzung: Home Assistant 2024.11 oder neuer.

### Über den Marketplace (ab Home Assistant 2026.11, empfohlen)

Seit 2026.11 ist HACS als **Marketplace** fest eingebaut. Die Karte steht (noch) nicht im Verzeichnis, sondern wird über ihren GitHub-Link hinzugefügt:

1. **Einstellungen → Marketplace → Über Link hinzufügen** (Symbol rechts neben der Suche)
   - GitHub-Link: `https://github.com/jenser1/ha-advent-calendar-card`
   - **Hinzufügen** klicken
2. **Adventskalender Card** herunterladen. Die Ressource trägt der Marketplace selbst ein.
3. Browser neu laden (in der Companion-App: Einstellungen → Companion-App → Fehlerbehebung → Frontend-Cache zurücksetzen).

### Über HACS (vor Home Assistant 2026.11)

1. **HACS → ⋮ (oben rechts) → Benutzerdefinierte Repositories**
   - Repository: `https://github.com/jenser1/ha-advent-calendar-card`
   - Typ: **Dashboard**
2. In HACS nach **Adventskalender Card** suchen und herunterladen. Die Ressource trägt HACS selbst ein.
3. Browser neu laden.

### Manuell

1. `advent-calendar-card.js` aus dem [neuesten Release](https://github.com/jenser1/ha-advent-calendar-card/releases/latest) nach `/config/www/` kopieren.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**
   - URL: `/local/advent-calendar-card.js`
   - Typ: **JavaScript-Modul**
3. Browser neu laden.

## Einrichten

Dashboard bearbeiten → **Karte hinzufügen** → **Adventskalender** wählen. Alles Weitere stellst du im visuellen Editor ein – oder per YAML:

```yaml
type: custom:advent-calendar-card
theme: winter
snow: true
```

| Option         | Werte                    | Standard                     | Beschreibung                                         |
| -------------- | ------------------------ | ---------------------------- | ---------------------------------------------------- |
| `title`        | Text                     | `Adventskalender 2026`       | Überschrift; `""` blendet sie aus                    |
| `theme`        | `winter`, `kids`, `nerd` | `winter`                     | Look der Karte                                       |
| `snow`         | `true`/`false`           | `false`                      | Schneefall in der Karte                              |
| `shuffle`      | `true`/`false`           | `true`                       | Türchen pro Person fest gemischt                     |
| `advent_candles` | `true`/`false`         | `true`                       | Kerzen neben dem Video an den Adventssonntagen       |
| `survey`       | `true`/`false`           | `true`                       | Hinweis auf die [Umfrage zu 2027](https://github.com/jenser1/ha-advent-calendar-card/discussions/1), vom 10. bis 24.12.2026 |
| `empty_text`   | Text                     | „Heute ist das Türchen leer …“ | Text für Türchen ohne Inhalt                       |
| `effect_light` | Licht                    | –                            | Lampe beim Öffnen (siehe Licht und Musik)            |
| `effect_music` | Musik                    | –                            | Musik beim Öffnen (siehe Licht und Musik)            |
| `effect`       | Aktion(en)               | –                            | Eigene Aktionen oder ein Script (für Profis)         |
| `debug_date`   | Datum `JJJJ-MM-TT`       | –                            | Testdatum, wirkt nur für Admins (siehe Ausprobieren) |

### Looks

| Theme    | Look                                                                |
| -------- | ------------------------------------------------------------------- |
| `winter` | Nachthimmel in Blau mit goldenen Zahlen; hell: Eisblau mit Gold     |
| `kids`   | Jedes Türchen in einer anderen Farbe, große runde Zahlen            |
| `nerd`   | Terminal-Look in Grün auf Schwarz, Überschrift mit blinkendem Cursor |

An den Adventssonntagen brennen neben dem Video so viele Kerzen wie am Adventskranz – 2026 am 6. (🕯️🕯️), 13. und 20. Dezember. Die Tage rechnet die Karte selbst aus; mit `advent_candles: false` bleiben die Kerzen aus.

`winter` und `kids` folgen dem hellen bzw. dunklen Design von Home Assistant. Ist am Gerät „Bewegung reduzieren“ eingestellt, gibt es weder Animationen noch Schnee.

### Licht und Musik

Im Editor gibt es im Bereich **Effekt beim ersten Öffnen**:

- **Licht:** eine Lampe, die bei jedem Türchen kurz blinkt oder einen Lichteffekt startet. Die Effekte kommen aus der Liste der Lampe (z. B. bei WLED „Rainbow“). War die Lampe vor dem Blinken aus, geht sie danach wieder aus. Lampen ohne eigene Blink-Funktion (z. B. viele Govee) schaltet die Karte einmal kurz um und stellt danach Helligkeit, Farbe bzw. Effekt wieder her.
- **Musik:** ein Mediaplayer, ein Titel und auf Wunsch Lautstärke und Türchen (z. B. nur am 6. und 24.). Abspielen geht über Music Assistant (Titel, Album oder Playlist aus deiner Bibliothek oder die volle Adresse einer Datei) oder über den normalen Mediaplayer (Adresse einer Datei oder eines Streams). Nach der Musik stellt die Karte die vorherige Lautstärke wieder ein – solange das Dashboard offen bleibt, und nur, wenn du die Lautstärke nicht inzwischen selbst geändert hast.
- **Auf diesem Gerät (`player: browser`):** Das Lied läuft in dem Browser, Handy oder Tablet, auf dem das Türchen geöffnet wird – ganz ohne Lautsprecher in Home Assistant (kein `entity_id`). Es gehen Dateien aus „Medien“, `/local/…` und Internet-Adressen, aber keine Titel aus Music Assistant. Über `https` müssen auch die Adressen mit `https` beginnen. Blockiert der Browser den Start, tippst du im Türchen auf **Abspielen**. Auf iPhone und iPad regelst du die Lautstärke mit den Gerätetasten. Verlässt du das Dashboard, hört die Musik auf.
- **Musik-Tasten im Türchen:** An Türchen mit Musik zeigt das geöffnete Türchen eine kleine Leiste mit **Pause**, **Weiter**, **Stopp** und einem **Lautstärkeregler** – oder **Abspielen**, um das Lied noch einmal zu hören. Der Regler gilt nur für das Lied: Danach stellt die Karte trotzdem die vorherige Lautstärke ein (sofern unter `volume` eine Lautstärke eingestellt ist). Abschalten mit `controls: false` bzw. dem Schalter „Musik-Tasten im Türchen“ im Editor.
- **Aus Medien auswählen (am einfachsten):** Klick dich wie unter „Medien“ in Home Assistant zu deiner Datei, Playlist oder Radiostation durch. Eigene Lieder lädst du vorher unter **Medien → Lokale Medien** hoch. Die Karte übernimmt Player, Medium und Art (`media_type`) selbst und stellt auf „Mediaplayer“.
- **Eigene MP3-Datei von Hand:** nach `/config/www/advent/` legen (am besten ohne Leerzeichen im Namen) und mit **voller** Adresse eintragen, z. B. `http://homeassistant.local:8123/local/advent/lied.mp3`. Nur der Dateiname oder `/local/…` reicht nicht, weil der Lautsprecher die Datei selbst abholen muss.
- **Erweitert: eigene Aktionen:** beliebige Aktionen oder ein Script, wie bei Automationen. Scripts bekommen `tag` (Nummer des Türchens) und `person` mit. Ein Beispiel steht in [`examples/scripts.yaml`](examples/scripts.yaml) (`advent_tuerchen`).

```yaml
type: custom:advent-calendar-card
effect_light:
  entity_id: light.wohnzimmer
  mode: effect          # flash (Standard) = kurz blinken, effect = Lichteffekt
  effect: Rainbow
  duration: 10          # Sekunden, danach wie vorher; weglassen = Effekt läuft weiter
effect_music:
  entity_id: media_player.wohnzimmer
  player: music_assistant   # oder media_player (Standard) oder browser
  media_id: Last Christmas
  volume: 30                # Prozent, weglassen = Lautstärke bleibt
  days: [6, 24]             # weglassen = an jedem Türchen
  controls: true            # Pause/Weiter/Stopp im Türchen; false = ohne Tasten
```

Aus der Medienauswahl sieht das z. B. so aus:

```yaml
effect_music:
  entity_id: media_player.wohnzimmer
  player: media_player
  media_id: media-source://media_source/local/advent/weihnachtsbaum.mp3
  media_type: audio/mpeg    # Art des Mediums, Standard: music
```

Das Zurückstellen der Lampe übernimmt das Gerät, auf dem das Türchen geöffnet wurde. Schließt du die App, sperrst das Handy oder wechselst den Tab, bevor `duration` um ist, stellt die Karte die Lampe deshalb sofort zurück. Verliert das Gerät genau dann die Verbindung oder wird die App hart beendet, kann die Lampe trotzdem an bleiben.

Effekte laufen nur beim **ersten** Öffnen eines Türchens und nur mit dem, was du selbst eingestellt hast. Die Inhalte des Kalenders können in deinem Home Assistant nichts auslösen.

### Ausprobieren vor dem 1. Dezember

```yaml
type: custom:advent-calendar-card
debug_date: "2026-12-24"
```

Mit `debug_date` tut die Karte so, als wäre dieser Tag – das gilt **nur für Admins**, alle anderen sehen das echte Datum. Im Testmodus geöffnete Türchen werden getrennt gespeichert; **Testdaten zurücksetzen** macht sie wieder zu. Für den echten Advent die Zeile einfach löschen.

### Wann sich ein Türchen öffnen lässt

„Heute“ ist das Datum in der Zeitzone von Home Assistant (Einstellungen → System → Allgemein), nicht die des Geräts.

| Status   | Wann                           | Anzeige                                   |
| -------- | ------------------------------ | ----------------------------------------- |
| gesperrt | Tag liegt in der Zukunft       | 🔒, beim Antippen „Noch X Tage!“          |
| öffenbar | heute ist der Tag              | leuchtet, „Heute!“                        |
| offen    | wurde geöffnet                 | aufgeklappt mit ✔, Inhalt jederzeit wieder ansehbar |
| verpasst | Tag ist vorbei, nie geöffnet   | grau, „Verpasst 😢“                        |

## Datenschutz

- **Keine Daten an mich:** Die Karte hat kein Backend, kein Tracking und keine Statistik. Die Türchen stecken fest in der JS-Datei.
- **Öffnungsstand:** Welche Türchen geöffnet sind, speichert dein eigener Home Assistant pro Benutzer (`frontend/set_user_data`, Schlüssel `advent_calendar_2026`).
- **YouTube:** Videos laufen im erweiterten Datenschutzmodus über `youtube-nocookie.com`. Der Player wird erst geladen, wenn du ein Türchen mit Video öffnest; Cookies setzt YouTube erst beim Abspielen.
- **GitHub-Links:** Bei Türchen mit GitHub-Projekt holt dein Browser Beschreibung und ⭐ über die öffentliche GitHub-API und merkt sie sich einen Tag lang.
- **Effekte:** Licht, Musik und eigene Aktionen laufen nur in deinem Home Assistant und nur so, wie du sie eingestellt hast.

## Fehler melden und Ideen

Am besten über die [GitHub-Issues](https://github.com/jenser1/ha-advent-calendar-card/issues/new/choose) – dort gibt es Vorlagen für **Fehler** und **Ideen**. Hilfreich sind die Version von Home Assistant und der Karte, Browser oder App und ein Bildschirmfoto. Bitte keine Inhalte kommender Türchen verraten 🤫

**Häufige Fragen**

- *Die Karte zeigt „Konfigurationsfehler“ mit `users`, `shared` oder `year`:* Diese Optionen gehören zur vollen Edition, die 2027 kommt. In der Version 2026 sehen alle denselben Kalender – die Zeilen einfach entfernen.
- *Die Karte fehlt im Kartendialog oder ist veraltet:* Browser-Cache leeren bzw. in der App den Frontend-Cache zurücksetzen.
- *Ein Türchen lässt sich nicht öffnen:* Die Karte nimmt das Datum aus der Zeitzone von Home Assistant, nicht vom Gerät.

## Ausblick 2027

2027 soll die **volle Edition** kommen: eigene Kalender pro Person mit eigenen Texten, Bildern, Rätseln, Gutscheinen und Effekten pro Türchen. Sie ist schon gebaut und beschrieben in [`docs/VOLLE-EDITION.md`](docs/VOLLE-EDITION.md).

## Entwicklung

Voraussetzung: Node.js 22.12 oder neuer.

```bash
npm install
npm run build       # Community-Edition → dist/advent-calendar-card.js
npm run build:full  # volle Edition mit eigenen Kalendern
npm run watch       # baut bei jeder Änderung neu (unminifiziert)
npm test            # Vitest, deckt beide Editionen ab
npm run typecheck   # TypeScript-Prüfung inkl. Tests
```

### Editionen

- **Community-Edition 2026** (`npm run build`): Die Türchen stecken fest in der Karte, alle sehen denselben Kalender. Die Inhalte kommen beim Bauen aus `content/2026.json`. Die Datei liegt nicht im Repository; fehlt sie, baut die Karte mit dem Platzhalter `content/beispiel.json` und warnt. `users`, `fallback`, `shared`, `content_source`, `json_path` und `year` führen zu einer Fehlermeldung, der Editor zeigt nur „Allgemein“. Effekte sind in den Inhalten verboten: Der Build bricht ab, und die Karte würde sie zusätzlich ignorieren. Erlaubt sind nur eigene Effekte (`effect_light`, `effect_music`, `effect`), die jeder selbst in seiner Karte einstellt.
- **Volle Edition** (`npm run build:full`): eigene Kalender pro Person, beschrieben in [`docs/VOLLE-EDITION.md`](docs/VOLLE-EDITION.md) – geplant für 2027.

Eine andere Inhaltsdatei lässt sich zum Testen mit `ADVENT_CONTENT` angeben, z. B. `npx rollup -c --environment ADVENT_CONTENT:content/test.json`. Mit `ADVENT_REQUIRE_CONTENT=1` bricht der Build ab, wenn nur der Beispielinhalt da ist, und nennt die noch leeren Türchen.

Die Türchen stehen in der fertigen JS-Datei leicht verschleiert (XOR + Base64) und werden erst beim Laden im Browser entschlüsselt. Das verhindert nur, dass man beim Durchblättern der Datei alle Überraschungen sieht – ein Schutz ist es nicht.

### Release

`dist/` liegt nicht im Repository. Ein Tag `vX.Y.Z` startet die GitHub Action: Sie prüft, ob der Tag zur Version in `package.json` passt, schreibt die echten Inhalte aus dem Secret `ADVENT_CONTENT_2026` nach `content/2026.json`, lässt Typecheck und Tests laufen, baut die Karte mit `ADVENT_REQUIRE_CONTENT=1`, hängt `advent-calendar-card.js` an ein neues Release und prüft das Repository mit der HACS-Validierung. Fehlt das Secret oder ist es kein gültiges JSON, gibt es kein Release.

Das Secret einmalig anlegen: im Repository unter **Settings → Secrets and variables → Actions → New repository secret**, Name `ADVENT_CONTENT_2026`, Wert = der komplette Inhalt von `content/2026.json`. Nach jeder Änderung an den Inhalten das Secret aktualisieren.

Neue Version anlegen (erhöht die letzte Stelle, z. B. 0.18.3 → 0.18.4, und setzt den passenden Tag):

```bash
npm version patch
```

```bash
git push --follow-tags
```

## Entstehung

Idee, Inhalte und Tests: Jens. Den Code habe ich zusammen mit [Claude Code](https://claude.com/claude-code) von Anthropic geschrieben.

## Lizenz

[MIT](LICENSE)
