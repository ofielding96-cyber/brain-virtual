# Visual acceptance

Every stop was rendered headlessly at 1280×800 (Chromium with SwiftShader software WebGL) after its camera move finished. The images are in `docs/screenshots/`, one per stop, and each was inspected for correctness, legibility and overlap.

| Check | Result |
|---|---|
| Every stop renders its environment with no console errors | Pass (39/39) |
| Dark blue/violet theme across the shell, panels, dialogs, HUD, graphs and start screen | Pass |
| Text contrast (computed): body text 14.7:1, muted text 9.0:1, accent links 7.1:1, white on primary buttons 6.3:1, tags 7.1–9.6:1, graph series 8.3–12.1:1 against the graph background | Pass (all ≥ 6.3:1; WCAG AA needs 4.5:1) |
| High-contrast mode: black background, white headings and text, yellow primary buttons | Pass (inspected) |
| Series and hormones are distinguishable without colour (marker shape and dash pattern; hexagon, diamond and pyramid markers) | Pass |
| The synapse step read-out matches the six taught steps | **Fixed during QA:** it said “of 7” before |
| c8-diabetes view shows the pancreas and islet in context | **Fixed during QA:** the camera was previously inside the islet |
| IVF stage labels do not overlap; the whole five-stage sequence is in view | **Fixed during QA:** labels shortened, numbered and staggered; camera pulled back |
| Scale ladder and scale bar show the right scale for each stop | Pass |
| Accelerated time is labelled wherever the shared body simulation is shown | Pass |

## Known visual compromises

- Hotspot labels can occasionally sit under the scale ladder (top right of the view) at some camera angles. The hotspot list in the panel always gives the same content.
- In the IVF overview the stage labels are small at 1280 px wide. The per-stage views (Next stage) are close-ups.
- SwiftShader does not show real-GPU antialiasing quality. Edges are softer on real hardware.
