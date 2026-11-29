# src/app — the TIRTA screens

Folders follow the order a user works through TIRTA. Open them in number order to follow the flow.

| Folder | What it holds |
|---|---|
| `main.tsx` | App entry: page routing, project state, and the order global stylesheets load in |
| `shell/` | Frame around every page: top navigation, dialogs, "Kenapa?" help, readiness guide |
| `1-landing/` | Start page: new project, saved projects, the example |
| `2-studio/` | Studio Persil: parcel sketch, zones, coefficient, roof water route |
| `3-rain/` | Hujan & kondisi awal: rain scenarios and initial runoff |
| `4-interventions/` | Intervensi: adding a tank, soak well, rain garden or biopori, question by question |
| `5-compare/` | Bandingkan: package list, rain chart, comparison table |
| `6-plan/` | Rencana & Dampak: chosen plan, checks before building, PDF/HTML report |
| `navigator/` | TIRTA Navigator: the guided "what next" assistant |
| `shared/` | Pieces used by several pages (number formats, charts' data bridge, scientific inputs) |
| `styles/` | Global stylesheets, numbered in the order they load (later files win in the cascade) |

Calculations live outside this folder, in `src/domain` (science and planning rules) and `src/report` (report content).
Page-specific stylesheets sit next to the component that imports them.
