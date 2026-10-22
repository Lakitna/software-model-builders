# User / design constraints (owner has dyslexia)

Part of the builder memory set — index and working rules in `model-builders.md`. Inherited from the
`test-pyramid-builder` repo at Phase 1 (2026-10-22); see the index table for what is site-wide vs
app-specific.

- NO all-caps anywhere (chips render label as typed, no text-transform; tracking ≤0.01em/0.2px).
- Avoid acid/neon yellow accents (contrast failures); accent = Klein blue #002fa7 light / #6c8cff
  dark (strong on both themes). Prefer mixed case, bold weight + color blocks.
- Wants the SIMPLEST direct implementation; if a feature fits an existing extension point, add the
  case — don't expand the architecture (see Shapes lesson in `model-and-shapes.md`).
- `src/index.ts` carries the user's "written with AI" header comment — keep that style of candid
  annotation.
