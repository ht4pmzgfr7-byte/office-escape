# Flucht aus der Hamsterfabrik 🐹🚪

Ein humorvoller 2D-Side-Scrolling-Runner im **Querformat**: Drei Freunde
versuchen, lebend bis zur Ausgangstür der Hamsterfabrik zu kommen, während
Kartons, Bürostühle, Kabel und gesprächige Mitarbeiter sie aufhalten – und
der böse Hamster-Boss ihnen auf den Fersen ist.
(Der interne Projekt- und Repository-Name bleibt `office-escape`.)

Gebaut mit **TypeScript + Phaser 3 + Vite**, mobile-first, komplett
touch-gesteuert und als **installierbare PWA** vorbereitet (funktioniert
auf dem iPhone-Homescreen ohne App Store). Im Hochformat zeigt das Spiel
einen Dreh-Hinweis und hält an.

> **Hinweis zu den Charakteren:** Das Titelbild (`public/assets/intro/`,
> App-Icon, Startbilder) zeigt die drei Hauptfiguren. Die drei Spielfiguren
> ("Der Flitzer", "Der Chef", "Der Gemütliche") sind direkt aus diesem Bild
> ausgeschnitten (`public/assets/chars/`, Kopf und Körper getrennt) und werden
> im Spiel nur bewegt (siehe Abschnitt "Charaktere und Grafik"). Der Hamster
> in der Mitte ähnelt einer sehr bekannten Zeichentrickfigur – für eine
> Veröffentlichung im App Store müssen Bild- und Figurenrechte vorher geklärt
> bzw. die Figur durch eine eigene ersetzt werden.

## Ablauf beim Start

1. App öffnen → im Hochformat erscheint der Dreh-Hinweis.
2. Querformat → das Titelbild erscheint (HTML-Startbild, danach nahtlos die
   Intro-Szene `IntroScene`).
3. Intro-Animation: Der Hamster in der Mitte bekommt rote Augen, die beiden
   anderen wollen in entgegengesetzte Richtungen abhauen, werden
   zurückgezogen und landen auf dem Hintern.
4. Titel "Flucht aus der Hamsterfabrik" → Tippen → Hauptmenü.
   (Ein Tipp während der Animation überspringt sie.)

---

## 1. Installation

Voraussetzung: Node.js 18+ (bzw. eine Cloud-IDE/GitHub Codespace, falls
du komplett vom iPhone aus arbeitest, wie bei deinem Steuerrechner-Projekt).

```bash
npm install
```

## 2. Development-Server starten

```bash
npm run dev
```

Öffnet das Spiel lokal (z. B. unter `http://localhost:5173`). Zum Testen
der Touch-Steuerung im Browser: Maus gedrückt halten + nach oben/unten
ziehen simuliert Swipe Up/Down.

## 3. Build erstellen

```bash
npm run build
```

Erzeugt den produktionsfertigen Build im Ordner `dist/`.

## 4. Deployment auf GitHub Pages

Der Workflow `.github/workflows/deploy.yml` baut das Projekt automatisch
bei jedem Push auf `main` und veröffentlicht es über GitHub Pages.

**Einmalige Einrichtung:**
1. Repository auf GitHub erstellen (z. B. `office-escape`).
2. In den Repo-Einstellungen unter **Settings → Pages** als Quelle
   **"GitHub Actions"** auswählen.
3. In `vite.config.ts` den `base`-Pfad an deinen Repo-Namen anpassen:
   ```ts
   base: '/office-escape/', // muss exakt deinem Repo-Namen entsprechen
   ```
4. Code pushen (bzw. Dateien über die GitHub-Weboberfläche hochladen,
   wie du es bei deinem Steuerrechner gemacht hast).
5. Unter dem Tab **Actions** den Build-Status prüfen.
6. Die fertige URL lautet in der Regel:
   `https://DEIN-USERNAME.github.io/office-escape/`

## 5. Auf dem iPhone installieren (PWA)

1. Die GitHub-Pages-URL in Safari öffnen.
2. Teilen-Button → **"Zum Home-Bildschirm"**.
3. Das Spiel läuft danach im Vollbild ohne Browserleiste.

**Wichtig:** Bei jedem Update die `CACHE_VERSION` in `public/sw.js`
erhöhen (z. B. `office-escape-v3` → `office-escape-v4`), damit bereits
installierte Home-Screen-Icons das Update sicher erhalten – genau wie bei
deinem Steuerrechner-Projekt. (Der Service Worker lädt online zuerst vom
Netz und nutzt den Cache nur offline.)

## 6. Spätere Capacitor-Integration (iOS/Android App Store)

Die Architektur ist bewusst so aufgebaut, dass sie ohne Neuentwicklung
in eine native App verpackt werden kann:

- Die gesamte Spiellogik nutzt **nur Touch-/Pointer-Events**
  (`SwipeInput.ts`), keine Maus-spezifische Logik.
- `localStorage` (SaveSystem) funktioniert unverändert in Capacitor-WebViews.
- Wenn du bereit bist:
  ```bash
  npm install @capacitor/core @capacitor/cli
  npx cap init "Flucht aus der Hamsterfabrik" "com.deinname.hamsterfabrik"
  npx cap add ios
  npx cap add android
  npm run build
  npx cap copy
  ```
- Danach in Xcode/Android Studio öffnen und wie eine normale native App
  bauen/signieren/veröffentlichen.
- Für den App Store brauchst du zusätzlich ein Apple-Developer-Konto
  (99 $/Jahr). Das 1024×1024-Icon liegt schon unter `store/icon-1024.png`,
  die Schriften sind lokal gebündelt (SIL OFL) und das Spiel braucht
  keine Internetverbindung.

---

## 7. Projektarchitektur

```
src/
  main.ts           # Start, Querformat-Hinweis, Pause bei App-Wechsel, Service Worker
  game/
    view.ts         # Spielfeld (H fix, W passt sich dem Seitenverhältnis an), Safe-Area (SAFE),
                    # Boden (GROUND_Y), Text-/Textur-Helfer
    scenes/         # Boot, Menu, CharacterSelect, LevelSelect, Settings,
                    # Game, GameOver, Victory
    entities/       # Player.ts (Zustände: run/jump/slide/hit/victory), Boss.ts
    characters/     # StickerRig.ts (Spielfiguren aus dem Titelbild), Rig.ts (gezeichnete Figuren:
                    # Boss, Mitarbeiter, Ersatz), createRig.ts (wählt die passende Variante)
    art/            # draw.ts (Zeichen-Helfer), obstacleArt.ts, propArt.ts
    obstacles/      # ObstacleManager.ts (Pooling), Collectibles.ts (Münzen, Espresso)
    systems/        # SwipeInput, LevelRunner, Background, Lighting, Fx, SaveSystem, AudioSystem,
                    # jumpPath.ts (Sprungphysik – einzige Quelle, auch für die Münzbögen)
  config/
    characters.ts   # Charakter- und Rig-Definitionen (inkl. NPCs, Boss)
    levels.ts       # Datengetriebene Level-Konfiguration
    obstacles.ts    # Größe/Verhalten je Hindernistyp
    npcLines.ts     # Mitarbeiter-Sprüche
  ui/
    Button.ts, UiArt.ts, Toggle.ts   # wiederverwendbare Menü-Elemente
    transition.ts         # Ein-/Ausblenden zwischen Szenen
public/
  sw.js             # Service Worker (PWA-Cache)
  manifest.webmanifest
  assets/           # App-Icons, Apple-Startbilder (splash/), Favicon
store/
  icon-1024.png     # App-Store-Icon (wird nicht mit ausgeliefert)
.github/workflows/deploy.yml  # Build + GitHub Pages Deployment
```

**Wichtiges Prinzip:** Es gibt **keine** zehn separaten Kopien der
Levellogik. Jedes Level ist ein Datensatz in `src/config/levels.ts`
(Geschwindigkeit, Hindernispool, Spawn-Abstände, NPC-Häufigkeit,
Hintergrund-Thema). `LevelRunner.ts` interpretiert diese Daten zur
Laufzeit und ist der einzige Code-Pfad für alle Level.

---

## 8. Neues Level hinzufügen

1. Öffne `src/config/levels.ts`.
2. Füge ein neues Objekt zum `LEVELS`-Array hinzu, z. B.:
   ```ts
   {
     id: 11,
     title: 'Level 11',
     subtitle: 'Die Überstunde',
     speed: 320,
     speedRamp: 40,
     length: 34,
     minGapMs: 700,
     maxGapMs: 1100,
     comboChance: 0.6,
     background: 'chaos',
     obstaclePool: ['printer', 'papers', 'rolling_chair', 'npc_arm'],
     npcFrequency: 0.8,
     difficulty: 11
   }
   ```
3. Fertig – Levelauswahl, Speicherstand und Spiellogik greifen das neue
   Level automatisch auf. Kein weiterer Code nötig.

## 9. Neues Hindernis hinzufügen

1. `src/config/levels.ts`: den `ObstacleType`-Union-Typ um den neuen Typ
   ergänzen, z. B. `'plant'`.
2. `src/config/obstacles.ts`: Eintrag in `OBSTACLE_VISUALS` anlegen:
   ```ts
   plant: { width: 30, height: 46, requiredAction: 'jump', yOffset: 0 }
   ```
3. `src/game/art/obstacleArt.ts`: eine Zeichenfunktion schreiben und in
   `DRAWERS` unter dem Typ eintragen (ohne Eintrag gibt es keine Grafik).
4. Den neuen Typ in `obstaclePool` der gewünschten Level in `levels.ts`
   aufnehmen.

## 10. Charaktere und Grafik

**Comic-Stil:** Das ganze Spiel folgt dem Look des Titelbilds – dicke dunkle
Umrisse (`INK`), kräftige warme Farben, Warnstreifen, Zahnräder und
Sonnenstrahlen. Technisch: `art/draw.ts` zeichnet bei `block`, `capsule` und
`sphere` automatisch einen Umriss; `view.ts` zieht in `makeTex` zusätzlich
einen Außenumriss samt Farbkorrektur um alle Sprites (Regeln in
`OUTLINE_RULES`). Farbwelten der Level stehen in `THEMES` (`art/propArt.ts`),
Menü-Hintergründe in `ui/UiArt.ts` (`backdrop`).

**Spielfiguren (Flitzer, Chef, Gemütlicher):** Kopf und Körper sind aus dem
Titelbild ausgeschnitten (`public/assets/chars/<id>_head.png` und `_body.png`,
Koordinaten in `src/config/stickers.ts`). `StickerRig` bewegt nur diese
Bildpunkte: Körper kippt im Takt, der Kopf wiegt gegenläufig mit,
Squash & Stretch, Rutschen und Treffer-Pose. Fehlen die Bilder (z. B. offline
beim ersten Start), zeichnet das Rig automatisch Ersatzfiguren.

**Mitarbeiter, Boss, Hamster-Kollegen** sind **Rigs**: Kopf, Torso, Arme und
Beine werden prozedural gezeichnet (`characters/Rig.ts`) und jeden Frame per
Code animiert (Laufzyklus, Sprung, Rutschen, Squash & Stretch).

- **Frisuren und Kleidung:** `hairStyle` (`short`, `parted`, `bald`, `fade`,
  `curly`), `beard` (Bartfarbe) und `hoodie` (Kapuzenpulli) im `rig` einer Figur.
- **Titelbild, Icon, Intro:** Die Ebenen des Titelbilds (Hintergrundplatte,
  Figuren mit getrenntem Kopf, Banner) liegen in `public/assets/intro/`, die
  Animation steht in `src/game/scenes/IntroScene.ts` (Koordinaten in
  Poster-Pixeln). Das HTML-Startbild ist `public/assets/splash-wide.jpg`, das
  Home-Screen-Icon `public/assets/apple-touch-icon.png` (Quelle:
  `store/icon-1024.png`), die iOS-Startbilder liegen in
  `public/assets/splash/`.
- **Neuer Charakter:** `CharacterId` und den Eintrag in `CHARACTERS` in
  `src/config/characters.ts` ergänzen (Farben, Frisur, Stats, `rig`). Für eine
  Bild-Figur zusätzlich `sticker` im `rig` setzen, Kopf-/Körperbild nach
  `public/assets/chars/` legen und in `src/config/stickers.ts` eintragen.
  Menüs und Spiel greifen ihn automatisch auf.
- **Eigene Sprite-Sheets statt Rigs:** `Rig.ts` und seine Aufrufer in
  `Player.ts`, `Boss.ts`, `ObstacleManager.ts` und den Menüszenen durch
  reguläres Laden (`this.load.spritesheet(...)` in `BootScene.ts`)
  ersetzen. Das ist ein größerer Umbau, kein Austausch einzelner Dateien.

**Sprung und Münzen:** Die Sprungphysik steht ausschließlich in
`systems/jumpPath.ts`. `Player.ts` fliegt damit, und `LevelRunner.ts`
legt die Münzbögen exakt auf diese Flugbahn (abhängig von Tempo und
Sprungkraft der Figur). Wer Sprungwerte ändert, ändert sie nur dort –
die Münzen passen sich automatisch an.

**Licht und Schrift:** `systems/Lighting.ts` legt additive Lichtstrahlen
und Staub über die Szene (nur Sprites, kein Post-Processing, damit es auch
auf älteren iPhones flüssig läuft). Schriften: Lilita One (Titel) und
Fredoka (Text), lokal über `@fontsource` eingebunden.

## 11. Sound-Assets ersetzen

Aktuell erzeugt `AudioSystem.ts` kurze synthetische Placeholder-Sounds
per WebAudio. Für finale Sounds:

1. Dateien ablegen unter `public/assets/audio/<name>.mp3`.
2. In einer Preload-Szene laden: `this.load.audio('jump', 'assets/audio/jump.mp3')`.
3. In `AudioSystem.play()` `this.scene.sound.play(key)` statt der
   synthetischen Erzeugung verwenden.

---

## Steuerung

- **Tippen** (irgendwo auf den Bildschirm) → sofort Springen
- **Nach unten wischen** → Rutschen
- **Espresso einsammeln** → kurzer Boost, räumt Hindernisse aus dem Weg
- **Pause-Knopf** oben rechts; das Spiel pausiert auch automatisch beim
  App-Wechsel oder beim Drehen ins Hochformat
- Desktop-Test: Leertaste/Pfeil hoch = Springen, Pfeil runter = Rutschen,
  Esc = Pause

## Bekannte Vereinfachungen (bewusste Scope-Entscheidungen im Vertical Slice)

- Kollisionsboxen sind einfache Rechtecke (kein Pixel-perfektes Masking) –
  bewusst großzügig für faires Gameplay.
- NPC-Sprüche sind kosmetisch und unterbrechen den Spielfluss nicht.
- Sound und Musik sind synthetisch (WebAudio), keine externen Audiodateien.
- Kulisse, Hindernisse, Mitarbeiter und Oberfläche sind prozedural gezeichnet; nur
  Titelbild, Intro und die drei Spielfiguren sind Bilddateien aus dem Titelbild.
