# Deployment

The app is a static site with **no build step, no backend and no external requests**. Three.js r170, its add-ons and both fonts are vendored. All paths are relative.

## GitHub Pages

1. Push this repository (or a copy of its contents) with `index.html` at the top level.
2. In the repository, go to **Settings → Pages → Build and deployment**. Set **Deploy from a branch**, choose the branch (for example `main`) and the folder `/ (root)`.
3. After about a minute the site is live at `https://<user>.github.io/<repo>/`.

`.nojekyll` is included so GitHub Pages serves every file unchanged. The `docs/screenshots/` gallery (about 4 MB) is never loaded by the app, so it can be left out of a deployment.

## Other hosting or local use

- Any static web server works, for example `npx http-server -p 8080 .` or `python3 -m http.server 8080`.
- Opening `index.html` directly from the file system (`file://`) does **not** work. Browsers block ES modules from `file://`; use a local server.

## URL parameters

| Parameter | Values | Effect |
|---|---|---|
| `mission` | nervous, neurones, synapses, reflexes, brain, eye, endocrine, glucose, temperature, feedback, reproduction, fertility | Opens the mission route directly, regardless of saved progress. Visits are recorded, but the saved resume point is not changed. Mission routes are not filtered by pathway. |
| `stop` | any stop id, e.g. `c3-sequence` | Opens that stop. |
| `practical` | rp7, reactionLive, lensLab, glucoseData, thermoLab, cycleLab | Opens the investigation at its home stop. |
| `lab` | any lab id, e.g. `simulator`, `glucoseSim`, `exam`, `maths`, `glossary`, `journal`, `curriculum`, `challenge:cp4`, `er:er-reflex` | Opens a panel. |
| `pathway` | ks3, foundation, higher, advanced | Session-only pathway; the saved pathway is not changed. |
| `length` | express, core, full | Session-only length. |
| `mode` | guided, free | Session-only mode. |
| `quality` | low | Low-graphics mode. |
| `skipIntro` | (present) | Skips the opening cinematic. |
| `nogl` | 1 | Forces the text-only fallback (for testing). |
| `lang` | en | Interface language (English only at present; strings are in `js/data/strings.js`). |

Examples:

- `index.html?mission=reflexes&pathway=higher`
- `index.html?practical=rp7`
- `index.html?stop=c6-accommodation&quality=low`

## Storage

Progress and settings are stored only in the browser's `localStorage`, under keys that start with `neuralExpedition.` (for example `neuralExpedition.progress` and `neuralExpedition.settings`). No data leaves the device. To clear it, use **Settings → Reset all progress**, or clear the site data in the browser. The field journal can export and import progress as JSON.
