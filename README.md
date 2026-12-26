# 🩻 XRay Vision — React-Native-Overlay-App

Eine Expo/React-Native-App, die **Live-Videobilder vom Handy** nimmt, per KI
(Körper-Erkennung) die Gelenke erkennt und darüber hinweg **das Skelett als
Linien-Skelett** einblendet: **grade Linien von Gelenk zu Gelenk**
(Schulter→Ellbogen→Handgelenk, Hüfte→Knie→Knöchel, Rumpf, Schädel-Kontur) —
gezeichnet als SVG über der Live-Vorschau.

> ⚠️ **Hinweis:** Das Overlay ist bewusst schematisch (Vektor-Grafik, die
> den Pose-Key Points folgt) und **nicht** medizinalisch korrekt. Es handelt
> sich um ein Demo-/Educational-Konzept, nicht um ein medizinisches Produkt.

## Screenshot

![XRay Vision mit eingeblendetem Linien-Skelett](./sceenshot-xray.png)

## Entwicklung

Erstellt mit OpenCode und Qwen 4 mit einem Kontextfenster von 1 Mio. Tokens.
Die Cloud-Kosten betrugen 0 $.

## ✨ Features

- 📹 Live-Kameravorschau (`expo-camera`, Frontkamera gespiegelt)
- 🧠 **On-Device-KI**: [MoveNet](https://www.tensorflow.org/hub/tutorials/movenet)
  (SinglePose Lightning) via TensorFlow.js — 17 Körper-Key Points, komplett
  offline im App-Bundle (kein Modell-Download zur Laufzeit)
- 🦴 **Linien-Skelett**: Knochen als gerade Linien von Gelenk zu Gelenk,
  mit dezentem Glow für gute Lesbarkeit auf dem live gefilmten Körper
- 🎚️ Deckkraft-Regler für das Overlay
- 📸 Snapshot in die Foto-Mediathek (Overlay wird **nicht** eingebrannt)
- 🌗 Dunkler "Röntgen"-Look, deutsche UI
- ✅ Reines Expo-Go-Setup: alle nativen Module (`expo-camera`,
  `expo-media-library`, `react-native-svg`, `react-native-safe-area-context`)
  sind in Expo Go enthalten — kein Dev Build nötig

## 🚀 Schnellstart

Voraussetzungen: Node ≥ 22.13 (Expo-Tooling), npm.

```bash
npm install
npx expo start
```

Dann den QR-Code mit der **Expo Go**-App (Android/iOS) scannen — alle
verwendeten nativen Module (`expo-camera`, `expo-gl`, `expo-media-library`,
`react-native-svg`, `react-native-safe-area-context`) sind in Expo Go enthalten.

Beim Start wird das MoveNet-Modell aus dem Bundle geladen (~1–2 s); danach zeigt
das Statusbadge `✓ Skelett erkannt · <ms>` an, sobald ein Körper erkannt ist. Die
Inferenz läuft auf der CPU (~0,5 s/Frame auf vielen Geräten), deshalb
aktualisiert das Overlay etwa alle 800 ms (einstellbar in
`src/hooks/usePoseDetection.ts`).

### Verifikation (optional)

```bash
node scripts/verify-model.js
```

Lädt das gebündelte Modell in Node und prüft die gesamte Inferenz-Pipeline
(int32-Frame → Key Points). Die Ausgabe endet mit `VERIFICATION OK`.

### Web / Browser

```bash
npx expo start --web
```

Danach im Browser öffnen: **http://localhost:8081**

Metro löst für die Web-Plattform automatisch die `.web.ts`-Varianten auf:

| Datei | Zweck |
|---|---|
| `src/detection/poseService.web.ts` | Plain TensorFlow.js (WebGL-Backend, automatischer CPU-Fallback); Gewichte via `expo-asset` + `fetch` |
| `src/utils/snapshot.web.ts` | Snapshot als Browser-Download (Foto-Mediathek gibt es im Browser nicht) |

Hinweise:

- Die Kamera läuft über `getUserMedia` (Browser fragt nach Permission); die
  „hintere" Kamera entspricht der Standard-Kamera des Geräts.
- **Mirror-Eigenheit:** expo-camera Web spiegelt die Vorschau per CSS
  (`scaleX(-1)`), sobald der Track keine `facingMode`-Settings meldet (typisch
  für USB-Webcams) — das Foto Capture bleibt aber ungespiegelt. Die App
  bildet den Vorschau-Mirror auf den Capture ab (`isImageMirror`, siehe
  `src/utils/webMirror.ts`), damit Overlay und Vorschau deckungsgleich sind.
- **Cover-Mapping:** Die Vorschau wird wie `object-fit: cover` angezeigt
  (mittig beschnitten). Das Overlay-Mapping repliziert diesen Schnitt in
  `src/overlays/mapping.ts` — sonst wandern Overlays bei abweichendem
  Seitenverhältnis daneben.
- Ohne GPU/WebGL fällt TensorFlow.js automatisch auf die CPU zurück — die
  Inferenz wird dann deutlich langsamer (Detektionsintervall bleibt gleich).
- Getestet mit Headless-Chrome (Smoke-Test inkl. simulierter Kamera mit
  echtem Gesichtsvideo): UI, Erkennung und Overlay-Ausrichtung verifiziert.

## 🧠 Wie die Erkennung funktioniert

1. **Frame-Capture**: Alle 800 ms Holt die App einen Foto-Frame
   (`takePictureAsync` mit `base64: true`, ohne Ton, niedrige Qualität).
2. **Dekodierung**: `decodeJpeg` (aus `@tensorflow/tfjs-react-native`) erzeugt
   einen `int32`-Tensor `[h, w, 3]` — genau das Eingabeformat von MoveNet.
3. **Inferenz**: `@tensorflow-models/pose-detection` (MoveNet Lightning) liefert
   17 Key Points mit Konfidenz in Bildkoordinaten.
4. **Overlay-Rendering** (`src/overlays/`): Key Points werden auf die
   Vorschau gemappt (cover-Mapping) und als SVG gezeichnet: grade Linien von
   Gelenk zu Gelenk (Knochen-Segmente) plus Gelenk-Punkte und Schädel-Kontur.
   Segmente mit unsichtbarem Endpunkt (< 0.3 Konfidenz) werden übersprungen.

## 📁 Projektstruktur

```
xray-app/
├── App.tsx                      # Einstieg + Kamera-Berechtigungsgate
├── app.json                     # Expo-Config (Plugins, Berechtigungen)
├── metro.config.js               # assetExts += "bin" (für Modell-Gewichte)
├── scripts/verify-model.js      # Node-Verifikation des gebündelten Modells
├── assets/models/movenet-lightning/
│   ├── movenet-lightning.json    # Graph-Modell (Topologie)
│   └── movenet-lightning.bin     # Gewichte (~4,7 MB)
└── src/
    ├── polyfills.ts              # globalThis.process-Guard für tfjs (zuerst importieren!)
    ├── theme.ts                  # Farben/Abstände
    ├── types.ts                  # Keypoint, ModelStatus, …
    ├── detection/
    │   ├── poseService.ts       # nativ: tfjs-react-native + bundleResourceIO
    │   └── poseService.web.ts   # Web: plain tfjs + expo-asset (Metro-Auflösung)
    ├── hooks/usePoseDetection.ts # Capture-/Inferenz-Schleife + State
    ├── utils/
    │   ├── snapshot.ts          # nativ: Foto-Mediathek (expo-media-library)
    │   └── snapshot.web.ts      # Web: Browser-Download
    ├── overlays/
    │   ├── geometry.ts          # Gelenke, Rumpf-/Kopfrahmen
    │   ├── mapping.ts           # Foto- → View-Koordinaten (cover)
    │   ├── OverlayLayer.tsx      # Mapping Foto→View, SVG-Wurzel
    │   └── SkelettOverlay.tsx   # Linien-Skelett (Gelenk-zu-Gelenk-Linien)
    └── components/
        ├── XRayScreen.tsx        # Hauptbildschirm (State, Snapshots, Toasts)
        ├── CameraStage.tsx      # Kamera + Overlay-Layer
        ├── StatusBadge.tsx       # Modell-/Erkennungsstatus
        ├── OpacitySlider.tsx     # Deckkraft (PanResponder)
        └── ControlBar.tsx        # Kamera-Flip + Snapshot
```

## 🔧 Technische Besonderheiten (bitte lesen)

### Warum Deep-Imports?

- `@tensorflow/tfjs-react-native` (Root-Import) zieht zusätzlich ungenutzte
  Helfer (`async_storage_io`, `camera/camera_stream` …) ins Bundle. In
  `src/detection/poseService.ts` werden daher nur die drei benötigten Submodule
  importiert (`dist/platform_react_native`, `dist/bundle_resource_io`,
  `dist/decode_image`).
- `@tensorflow-models/pose-detection` (Root-Import) lädt BlazePose/MediaPipe
  (Peer-Dependency, nicht installiert). Deshalb wird nur das MoveNet-Untermodul
  importiert; `PoseDetector` kommt als reiner Type-Import.
- **`react-native-fs` ist direkte Dependency:** `bundle_resource_io` enthält ein
  statisches `require('react-native-fs')` (Lesepfad für Release-Builds vom
  Dateisystem). Metro löst jeden `require` zur Bundle-Zeit auf — ohne das Paket
  schlägt der Build fehl (per `expo export` verifiziert). In Expo Go/Dev-Builds
  wird dieser Pfad nie ausgeführt (Assets laufen über HTTP), das native Modul
  wird also zur Laufzeit nicht berührt. Da das Paket als „unmaintained" gilt,
  ist es in `package.json` unter `expo.doctor.reactNativeDirectoryCheck.exclude`
  ausgenommen (Begründung: reines Bundle-Ziel, keine Laufzeitabhängigkeit).
- `.npmrc` setzt `legacy-peer-deps=true`, weil beide TF-Pakete veraltete
  Peer-Bereichsdeklarationen haben (z. B. `expo-camera ^13`).

### Modell-Herkunft & Lizenz

Die MoveNet-Modelldateien (SinglePose Lightning v4, TFJS-Format) wurden aus dem
GitHub-Repo [`vladmandic/movenet`](https://github.com/vladmandic/movenet)
(`models/movenet-lightning.*`) übernommen. MoveNet selbst ist von Google
(**Apache 2.0**), die Repo-Code-Lizenz ist MIT. Die Original-Quellen
(tfhub.dev → Kaggle) lieferten keine direkten TFJS-Dateien mehr; falls du
offizielle Dateien bevorzugst, kannst du die beiden Dateien in
`assets/models/movenet-lightning/` einfach ersetzen (gleiche Dateinamen).

### Release-Builds (EAS / `expo run:android`)

In Expo Go / Dev-Builds werden Assets per HTTP ausgeliefert →
`bundleResourceIO` nutzt den HTTP-Pfad ✅. Ein **standalone Release** lädt die
Gewichte vom Dateisystem (`react-native-fs`, ist als Dependency enthalten) und
benötigt dafür einen Dev Build:

```bash
npx expo run:android   # bzw. run:ios
```

(Für dieses Demo-Konzept reicht Expo Go vollständig aus.)

**Hinweis ARM64-Linux-Hosts:** `expo export` / Release-Builds kompilieren das
Bundle mit `hermesc` (Hermes-Bytecode). `hermes-compiler` liefert nur ein
x86-64-Linux-Binary — auf ARM64-Linux-Maschinen scheitert *nur dieser Schritt*
(Nachweis: dieses Projekt wurde auf einem ARM64-Host getestet; das Metro-Binding
selbst läuft, `expo start`/Expo Go sind unbetroffen).

### Performance

- Inferenz läuft auf dem **CPU-Backend** (deterministisch, kein GLView nötig).
  Für mehr Geschwindigkeit kann man auf `rn-webgl` umstellen (erfordert
  GLView-Setup, siehe tfjs-react-native-Doku).
- Detektionsintervall/Qualität: `DETECTION_INTERVAL_MS`, `DETECTION_QUALITY`
  in `src/hooks/usePoseDetection.ts`.
- Der Foto-Frame kann leicht von der Vorschau abweichen (Geräte-spezifisches
  Aspect-Ratio-Verhalten); das Mapping nutzt eine einfache x/y-Skalierung.

### Snapshots

`📸 Snapshot` speichert das **reine Foto** in die Mediathek
(`expo-media-library`, neue API: `Asset.create`). Das Einbrennen der Overlays
ins Foto wäre möglich (Frame + SVG → Canvas), ist aber bewusst nicht
implementiert — siehe „Erweiterungsideen".

## 🧩 Erweiterungsideen

- **Overlay ins Foto brennen**: Foto-Frame + geparste SVG-Pfade auf
  `expo-canvas`/`@shopify/react-native-skia` rendern.
- **Schnellere Inferenz**: MoveNet per TFLite (`@tflite/react-native`) oder
  `rn-webgl`-Backend.
- **Mehrere Personen**: MoveNet MultiPose statt SinglePose (gleicher Loader).

## 🎨 Icons & Assets

Alle Icon-Assets werden **programmatisch erzeugt** (`scripts/make-icons.py`,
Pillow — kein externes Bildmodell nötig): Röntgen-Schädel-Glyphe mit Neon-Glow,
Scan-Ring und Scanlines auf dunkel-navy-Verlauf, abgestimmt auf den App-Look
(`src/theme.ts`). Alle Male mit 2× Supersampling gezeichnet.

| Asset | Datei | Format |
|---|---|---|
| App-Icon (iOS/Allgemein) | `assets/icon.png` | 1024×1024 |
| Web-Favicon | `assets/favicon.png` | 192×192 |
| Android Adaptive Foreground (transparent) | `assets/android-icon-foreground.png` | 1024×1024 |
| Android Adaptive Background (Verlauf) | `assets/android-icon-background.png` | 1024×1024 |
| Android Themed Icon (weiße Silhouette, Android 13+) | `assets/android-icon-monochrome.png` | 1024×1024 |

Splash-Screen: konfiguriert über das `expo-splash-screen`-Plugin in `app.json`
(Logo = `android-icon-foreground.png`, Hintergrund `#05080f`) — der Legacy-
` splash`-Key in app.json ist in SDK 58 entfernt und wird vom Schema abgelehnt.

Neu erzeugen nach Design-Änderungen (bedarf Python 3 + `pip install pillow`):

```bash
python3 scripts/make-icons.py
```

Der Generator leitet alle Varianten aus einer einzigen Glyphen-Ebene ab —
Farben, Glow-Radius und Ring-Geometrie sind als Konstanten oben im Skript
kommentiert und anpassbar.

## 🧪 Checks

```bash
npx tsc --noEmit             # Typecheck
npx expo lint                 # ESLint (React-19-Hooks-Regeln)
npx expo-doctor               # Dependency-/Config-Diagnose
npm run verify-model          # Bundle-Modell-Verifikation (Node)
```

Alle vier laufen grün (Stand der Erstellung). Zusätzlich wurde das komplette
Metro-Bundle über den Dev-Server verifiziert (`npx expo start` + Bundle-Abruf,
12 MB Dev-Bundle inkl. MoveNet-Modell — exakt der Pfad, den Expo Go fährt).

## 📚 Credits

- [MoveNet](https://www.tensorflow.org/hub/tutorials/movenet) — Google, Apache 2.0
- [TensorFlow.js React Native](https://github.com/tensorflow/tfjs/tree/master/tfjs-react-native) — Apache 2.0
- [Expo](https://expo.dev) · [react-native-svg](https://github.com/react-native-svg/react-native-svg)
- Modelldateien: [vladmandic/movenet](https://github.com/vladmandic/movenet) (MIT)
