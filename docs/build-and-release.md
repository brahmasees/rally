# Build and release

This document explains how the source code becomes `Rally.app` and `Rally.dmg`.

## The tools

| Tool | Job |
|------|-----|
| npm | Installs the dependencies, runs the scripts in `package.json` |
| TypeScript (`tsc`) | Examines the types |
| Vite | Development server, and makes the final page in `dist/` |
| Tauri | Puts `dist/` into a macOS app, makes the `.dmg` |
| Rust (`cargo`) | Compiles the small native part of the Tauri app |
| GitHub Actions | Runs the tests and the build after each push |

## The scripts

```mermaid
flowchart TB
    DEV["npm run dev"] --> V1["Vite dev server<br/>http://localhost:5173<br/>live reload"]
    BUILD["npm run build"] --> T["tsc<br/>type check"] --> V2["vite build"] --> DIST["dist/<br/>index.html, JS, CSS, font"]
    TEST["npm test"] --> N["node --test"]
    TB["npm run tauri build"] --> BUILD
    TB --> C["cargo build --release"]
    DIST --> BUNDLE["Tauri bundler"]
    C --> BUNDLE
    BUNDLE --> APP["Rally.app"]
    BUNDLE --> DMG["Rally_0.1.0_aarch64.dmg"]
```

| Command | Result |
|---------|--------|
| `npm run dev` | The game in a browser. A change to a file shows at once. |
| `npm run tauri dev` | The game in the native window, with live reload |
| `npm run build` | The checked and bundled page in `dist/` |
| `npm test` | The unit test results |
| `npm run tauri build` | `Rally.app` and the `.dmg` in `src-tauri/target/release/bundle/` |

## What Vite does

Vite starts at `index.html` and follows each import.

```mermaid
flowchart LR
    H["index.html"] --> M["src/main.ts"]
    H --> CSS["src/style.css"]
    M --> G["game.ts, cpu.ts,<br/>input.ts, ..."]
    M --> F["@fontsource/press-start-2p<br/>CSS and font file"]
    G --> OUT["dist/assets/index-HASH.js"]
    M --> OUT
    CSS --> OUT2["dist/assets/index-HASH.css"]
    F --> OUT3["dist/assets/press-start-2p-HASH.woff2"]
```

Vite removes the types, joins the modules into one file and makes it smaller. The `HASH` part of a name changes when the contents change. Thus a browser cannot use an old copy.

## What Tauri does

```mermaid
flowchart LR
    A["dist/"] --> C["Rally.app"]
    B["Rust program<br/>src-tauri/src"] --> C
    I["src-tauri/icons"] --> C
    CONF["tauri.conf.json"] --> C
    C --> D["Rally.dmg"]
```

The app has this structure:

```
Rally.app/
└── Contents/
    ├── Info.plist          app name, identifier, version
    ├── MacOS/app           the native program (Rust)
    └── Resources/
        └── icon.icns       the app icon
```

The page files go inside the native program. The program opens a window and shows the page in the WebKit view of macOS. The app does not include a browser engine. Thus it is approximately 10 MB, and the `.dmg` is approximately 3 MB.

## tauri.conf.json

| Setting | Value | Effect |
|---------|-------|--------|
| `productName` | Rally | The app name |
| `identifier` | `dev.rally.game` | The unique ID of the app for macOS |
| `windows` | 800 x 600, minimum 400 x 300, resizable, black | The first window. Black prevents a white flash at the start. |
| `security.csp` | `default-src 'self'` | The page can only load files from the app. No network. |
| `bundle.targets` | `app`, `dmg` | The files to make |
| `bundle.macOS.signingIdentity` | `-` | Ad-hoc signature |
| `beforeBuildCommand` | `npm run build` | Makes `dist/` first |

## Signature

```mermaid
flowchart TB
    A["Rally.app"] --> B{"Signed?"}
    B -->|no| X["Apple Silicon does not run it"]
    B -->|"ad-hoc (-)"| C{"Which Mac?"}
    C -->|"this Mac"| OK["Runs"]
    C -->|"another Mac"| W["Gatekeeper warning.<br/>Right-click, Open, to run."]
    B -->|"Developer ID + notarized"| OK2["Runs on all Macs, no warning.<br/>Needs a paid Apple account."]
```

Rally uses the ad-hoc signature.

## The app icon

```mermaid
flowchart LR
    A["Font pixels of RALLY<br/>8 x 8 for each letter"] --> B["assets/icon.svg<br/>one white square for each pixel"]
    B --> C["npx tauri icon assets/icon.svg"]
    C --> D["src-tauri/icons/<br/>icon.icns, PNG sizes"]
```

The icon tool cannot load web fonts. Thus the SVG draws each pixel of the font as a square. The letters are the same as the font, pixel for pixel.

## Continuous integration (CI)

The file `.github/workflows/test.yml` tells GitHub what to do after each push.

```mermaid
sequenceDiagram
    participant D as Developer
    participant GH as GitHub
    participant R as Ubuntu runner
    D->>GH: git push
    GH->>R: start the workflow
    R->>R: checkout the code
    R->>R: install Node.js 25
    R->>R: npm ci
    R->>R: npm test
    R->>R: npm run build
    R-->>GH: pass or fail
    GH-->>D: result on the Actions tab
```

`npm ci` installs the exact versions in `package-lock.json`. The CI does not make the `.dmg`, because macOS runners are expensive. The `.dmg` is made on the developer Mac.
