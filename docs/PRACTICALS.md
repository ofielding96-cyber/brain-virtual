# Practicals and investigations

All six run in the shared investigation shell, with eleven stages: objective → prediction → variables → method → experiment → results → calculations → graph → conclusion → evaluation → feedback. Results, calculations, conclusions and evaluations are saved to the field journal.

| # | Investigation | URL | Spec | Data | Key skills |
|---|---|---|---|---|---|
| 1 | **Required Practical 7: a factor affecting reaction time** (ruler drop) | `?practical=rp7` | 4.5.2.1 | Simulated participant | IV/DV/CVs; repeats; flagging and excluding anomalies; mean; t = √(2d/g) with cm → m; % difference; bar chart |
| 2 | Live reaction test | `?practical=reactionLive` | 4.5.2.1 | **Real**: the learner's own reaction times | Comparing conditions; random error; device latency as a systematic error |
| 3 | Focusing and lenses | `?practical=lensLab` | 4.5.2.3 | Ray-trace model | Myopia/hyperopia; concave/convex correction; interpreting blur |
| 4 | Blood glucose data | `?practical=glucoseData` | 4.5.3.2 | Fictional participants (model) | Line graphs; rates of change; comparing Type 1, Type 2 and no diabetes |
| 5 | Thermoregulation: cooling with sweating (dry paper towel, wet paper towel, wet towel + fan) | `?practical=thermoLab` | 4.5.2.4 | Model (Newton cooling) | Rate of cooling; evaporation; fair test |
| 6 | Menstrual-cycle hormones | `?practical=cycleLab` | 4.5.3.4 | Cycle model | Reading hormone graphs; sequence of FSH, oestrogen, LH and progesterone; LH surge |

## RP7 details

- **Method:**
  - A partner holds a 30 cm ruler with the zero level with the participant's thumb and drops it without warning.
  - The participant catches it, and the distance is read at the top of the thumb.
  - At least three repeats per condition (five recommended) and at least two conditions.
- **Conditions:** dominant hand, non-dominant hand, and distracted (counting backwards).
- **Realism:**
  - Readings vary randomly, there is a learning effect in the first drops, and occasional lapses give anomalies.
  - A drop past 30 cm counts as a missed catch and is not recorded.
- **Safety and ethics:** low hazard (do not let the ruler fall onto feet or faces); participants volunteer and can stop at any time; individual results are not shared without permission.
- **Conversion:** t = √(2d/g), g = 9.81 m/s². The same function (`js/sim/ruler.js`) powers the 3D scene, the investigation and the maths practice.
- **Evaluation:** covers anomalies, the reaction time of the person dropping the ruler, warnings, practice effects and fatigue. The live test adds device latency.
