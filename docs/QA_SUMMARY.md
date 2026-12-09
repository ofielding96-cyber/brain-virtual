# QA summary

V1.0: 8 December 2026. V1.1 re-run: 9 December 2026.

## Results

| Area | Result |
|---|---|
| Data integrity (stops, hotspots, glossary, misconception links, questions, routes) | Pass |
| Model unit tests | 42/42 pass |
| Every stop and mission loads in the real app without errors | 53/53 pass |
| Every lab, simulator, investigation, challenge and extended response opens and survives a click/input fuzz; URL parameters; missions with conflicting saved progress; storage namespace | 71/71 pass |
| RP7 walked through all 11 stages | Pass |
| Visual review of all 39 stops (V1.0) | Pass after three fixes (below) |
| Label manager | 120/120 checks pass |
| V1.1 visual acceptance, 18 views before/after | Pass, with the partial items listed in VISUAL_ACCEPTANCE.md |
| Text contrast in the dark theme | All pairs ≥ 6.3:1 |
| Keyboard and accessibility settings | Pass (scripted) |
| Real devices, screen readers, Firefox and Safari | **Not tested** |

## V1.1 issues found and fixed during QA

1. **Skin presets ignored.** The warm and cold renders were identical because “follow the body simulation” overrode the preset. Choosing a preset now stops following.
2. **Labels over the HUD after a resize.** The HUD rectangles were stale; they are now re-measured on every size change.
3. **Egg label missing.** It was first hidden by the egg's own corona (now excluded from occlusion), then dropped as a duplicate of “Follicle: egg maturing” (the duplicate test now needs an exact or word-prefix match).
4. **Testes hotspot in the female view.** Scenes can now hide a hotspot whose anchor does not exist in the current configuration.
5. **Ovaries shown in the male body.** Fading a gland reset its visibility; sex visibility is now applied after fading.
6. **Copper IUD arms hidden in the thick lining, and sperm hidden in opaque ducts.** The T-frame was rescaled and the ducts made translucent.
7. **Blind spot beside the focal point.** In the section view the optic disc projected next to the focus. The disc and optic nerve now leave below the axis.
8. **Focus read-out.** “In front of the retina” could appear while the image counted as in focus. The read-out now says “on” whenever the blur is within tolerance.

## V1.0 issues found and fixed during QA

1. **Synapse step count.** The read-out said “Step 4 of 7” on a stop that teaches six steps. The animation's seven phases are now mapped onto the six taught steps.
2. **Diabetes view.** The camera started inside the pancreatic islet and showed nothing about diabetes. It now uses the pancreas view, which shows the islet and pancreas together.
3. **IVF overview.** Stage labels overlapped and the first stage was cut off. The labels are shorter, numbered and staggered; the embryo labels alternate in height; the camera is pulled back.
4. **High-contrast mode.** After the re-theme, headings (`--green`) would have been black on black in high-contrast mode. The high-contrast palette now sets white headings.

## Issues fixed earlier in development (summary)

- The lens investigation first used an invented penalty for the wrong lens. It was replaced by the real ray trace.
- The Type 2 participant in the glucose dataset returned to baseline unrealistically fast. A sensitivity override and a settling period now give a realistic trace.
- The extended-response level suggestion assumed three levels and would crash on four-mark items. It is now proportional to the number of levels.
- The ruler maths was moved into `js/sim/ruler.js`, so the labs no longer import Three.js.
- Live read-outs could unsubscribe before they appeared on screen; this is fixed.
