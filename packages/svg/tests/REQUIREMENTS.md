# Requirements → test traceability

What `@repo/svg` provides: the deterministic primitives a renderer needs — a seed hash, noise, text
metrics, gradient geometry — plus the markup helpers both builders emit and the serializer that
exports it.

**Tiers.**

| Tier | Tool                    | Location       | Encodes                                                             |
| ---- | ----------------------- | -------------- | ------------------------------------------------------------------- |
| Unit | vitest (`node`)         | `tests/unit/`  | The maths below, with a canvas-free stub so measurements are exact. |
| —    | the apps' render units  | their own apps | The markup helpers, against real models.                            |
| GUI  | the apps' visual suites | app suites     | That the emitted SVG paints the committed baselines.                |

**Stable ids.** `REQ-xx` ids never change; retiring a requirement deletes its entry and its tests in
one commit.

## Requirements

### REQ-01 — A seed hash that never moves

- `hashNumbers(seeds)` is a 32-bit FNV-1a over the seed values: same seeds, same stream, on every
  platform and engine.
- It is the single implementation — an app that needs a seed imports it rather than carrying its
  own. Moving it would move every jitter and sparkle; that is why it is pinned by explicit fixtures.

### REQ-02 — Deterministic noise

- `mulberry32` produces the same sequence from the same seed and a different one from a different
  seed.
- `smoothNoise` is continuous and bounded for the range the renderers sample, so a wobbling edge
  never jumps.

### REQ-03 — Text metrics without a canvas

- `textWidth` measures with a canvas when one is available and falls back to `length * 8` when it is
  not (Node, or a context-less page), which is what makes wrap assertions exact in the unit tier.
- `wrapToWidth` breaks on words, never returns an empty line for non-empty text, and respects an
  explicit newline.
- `fontSpec`, `round2` and `sparkleStar` are stable string/number formats: they are part of the
  exported markup, where a changed rounding is a changed file.

### REQ-04 — Gradient geometry

- `gradientVector` turns an angle into the `x1/y1/x2/y2` a `linearGradient` needs, with 0 = to top,
  90 = to right, and a vector that always spans the object box at the requested direction.

### REQ-05 — Markup helpers emit exportable SVG

- `svgEl` builds namespaced elements, `serializeSvg` produces a standalone document, and both are
  cross-realm safe: an element from another document (an iframe, a cloned sheet) must not be
  rejected by an `instanceof` check.
- `fillDefsElement` emits one def per fill kind and the references that point at it, so a shape's
  paint and the picker's preview agree.
- `drawLabel`, `appendFrame` and `appendSparkles` are the shared decoration; their geometry is
  supplied by the caller, never assumed.

## Traceability

| REQ | Suite                                  | Representative tests                                                                     |
| --- | -------------------------------------- | ---------------------------------------------------------------------------------------- |
| 01  | `tests/unit/hash.test.ts`              | `hashNumbers` → fixed fixtures, seed sensitivity                                         |
| 02  | `tests/unit/noise.test.ts`             | `mulberry32` · `smoothNoise`                                                             |
| 03  | `tests/unit/text.test.ts`              | `round2` · `textWidth fallback (no canvas)` · `wrapToWidth` · `fontSpec` · `sparkleStar` |
| 04  | `tests/unit/gradient.test.ts`          | `gradientVector`                                                                         |
| 05  | both apps' `tests/unit/render.test.ts` | standalone serialisation · fill defs · labels and frames                                 |

REQ-05 is proven in the apps because only they know what a sheet looks like: the helpers are
generic, the model is not.
