# User / design constraints (owner has dyslexia)

Index and rules: `model-builders.md`.

- NO all-caps anywhere (chips render label as typed, no text-transform; tracking ≤ 0.2px).
- Avoid acid/neon yellow accents (contrast failures); accent = Klein blue #002fa7 light / #6c8cff
  dark. Prefer mixed case, bold weight + colour blocks for emphasis.
- Wants the SIMPLEST direct implementation; if a feature fits an existing extension point, add the
  case — don't expand the architecture (see the Shapes lesson in `model-and-shapes.md`).
- `src/index.ts` carries the user's "written with AI" header comment — keep that style of candid
  annotation.
