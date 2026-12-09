# QA summary

Date: 8 December 2026.

## Results

| Area | Result |
|---|---|
| Data integrity (stops, hotspots, glossary, misconception links, questions, routes) | Pass |
| Model unit tests | 42/42 pass |
| Every stop and mission loads in the real app without errors | 51/51 pass |
| Every lab, simulator, investigation, challenge and extended response opens and survives a click/input fuzz; URL parameters; missions with conflicting saved progress; storage namespace | 69/69 pass |
| RP7 walked through all 11 stages | Pass |
| Visual review of all 39 stops | Pass after three fixes (below) |
| Text contrast in the dark theme | All pairs ≥ 6.3:1 |
| Keyboard and accessibility settings | Pass (scripted) |
| Real devices, screen readers, Firefox and Safari | **Not tested** |

## Issues found and fixed during QA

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
