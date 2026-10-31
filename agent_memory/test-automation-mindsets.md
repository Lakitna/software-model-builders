# Test Automation Mindsets builder

Index and rules: `model-builders.md`. Third builder, scaffolded 2026-10-31.

- Ported from `C:\code\test-automation-roadmap`: a two-axis plane (x = test scope 0–100 %, y =
  organisation scope 1–1000 people, log) partitioned into five mindset regions with three
  cross-hatched "avoid" zones.
- **Contract:** `REQUIREMENTS.md` (requirements only, written before the tests) and
  `tests/REQUIREMENTS.md` (what is proven). Id tag is **`tam`** — a dashed app name is invisible to
  `verify:requirements` (see `ISSUES.md` I1).
- **e2e port: 8100.** Do not share; the root `pnpm test` serializes the suites.
- Plan: `PLAN2.md` (scratch). Steps `M1`–`M9`, decisions `D1`/`D3`/`D4` still open (`D2` settled);
  `M0` = the scaffold only. The analysis (model description, port map, data model) lives there, not
  in `REQUIREMENTS.md`.
- **Settled by the owner (2026-10-31):** no pointer crosshair in v1 (their personal list, no `TASKS`
  entry); a title above and a description below, edited in place the way `app-pyr` does it; colours
  are the author's — region surfaces, marker bodies, leader arrows — through the shared picker; more
  mindsets must be possible without code changes; presets are **Full** and **Simplified**; emoji are
  replaced by vector icons.
- **Two kinds of data.** The style paints what the model does not override; the model is
  `{ version, title?, descriptor?, regions, avoid, fills?, markers[] }` and is what `#p=` carries.
  `regions` and `avoid` are closed polygons in model units (x = test scope %, y = people, log) —
  they **are** the mindset parameters, so no geometry id is looked up. A marker is
  `{ id, text, at, target, fill?, arrow? }`; with no `fill` its colour is derived from
  `mindsetAt(at)`.
- **The Simplified preset differs only in that parameter block**: five rectangles and one avoid
  block on the same axes, drawn by the same renderer. Full is the interesting model; Simplified is
  allowed to be crude, and refining it later is editing numbers. `compose()` turns the Full curves
  into polygons once, at module load; nothing downstream sees a curve.
- **More mindsets later is a data edit.** Region ids are strings, the region list has no fixed
  length, the style ramp cycles, and an unknown icon name renders a dot.
- **Geometry, verbatim from the original** (x = test scope %, y = organisation scope in people, log
  1–1000; bands at y 10 and y 100):

    ```text
    people      (20,1) (30,2) (35.5,3) (40,4) (44.3,5) (50,6) (59,7) (70,8) (80,9) (100,9.8) (100,10)
    team        (7,100) (7.4,90) (7.9,80) (8.6,70) (9.6,60) (11,50) (13,40) (16,30) (23,20) (50,10) (100,10)
    department  (2,1000) (2.05,900) (2.1,800) (2.2,700) (2.4,600) (2.6,500) (3,400) (3.5,300) (4.6,200) (7,100)
    cherryCurve (12,1) (17,2) (20,3) (22,4) (24,5) (26,6) (28,7) (30,8) (32,9) (35,10)
    firstStepsEdge x 2, y 1–10
    ```

    Regions: first-steps (x < 2), cherry-pick (2 ≤ x < cherry(y)), everything (x ≥ cherry(y)) in the
    y 1–10 band; multi-team (y 10–100) and enterprise (y 100–1000) to the left of their curves.
    Avoid zones are the complement: below `people`, above `team`, above `department`.

- Replaced: d3 pages, `?darkMode/&badzone/&labels/&dragMove`, `prompt()`, `d3-svg-to-png`, the flat
  palette, and the viewport-sized sheet (fixed drawing instead).
- No emoji on the sheet: the original's 👣🍒🚀🤝🌍🚫 are replaced by vector icons drawn as paths. An
  exported SVG cannot rely on an emoji font no style owns.
- `src/archive/Montserrat-Regular.ttf` from the source repo is **not** ported; typography is
  `@repo/fonts` plus each style's faces.
