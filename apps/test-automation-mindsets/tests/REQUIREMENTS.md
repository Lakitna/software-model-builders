# Requirements — test-automation-mindsets (`tam`)

What this app adds to the app shell (root `REQUIREMENTS.md`); shared package contracts are cited,
not restated.

The five ids below are the scaffold's and survive the port with their meaning intact; the model's
own requirements are written ahead of their tests in `../REQUIREMENTS.md` and move here one id at a
time, each with the test that proves it.

### REQ-app-tam-01 — Boot and SVG render

- The app boots from a share link or the default model and renders the sheet as SVG.

### REQ-app-tam-02 — URL round-trip

- The whole model travels in `#p=`; encode/decode is lossless and rejects junk (`REQ-05`).

### REQ-app-tam-03 — Model validation

- The model validates its own shape and never hands a half-parsed payload to the renderer.

### REQ-app-tam-04 — Export

- SVG and PNG exports download the same sheet that is on screen (`REQ-06`).

## No editing surface yet

The scaffold paints only. When you add direct manipulation, write its requirement here **before**
the test that proves it — the shell already gives you history, the keyboard and the inline editor
(`REQ-pkg-ui-09`).

### REQ-app-tam-05 — Style ids are public API

- A style `id` travels in share links and stored preferences: never rename a shipped id, add a new
  one instead. The unit suite asserts the id list literally so a rename cannot slip through.
