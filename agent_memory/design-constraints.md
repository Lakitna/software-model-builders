# User and design constraints (owner has dyslexia)

Index and rules: `model-builders.md`.

- Use no all-caps text anywhere. Chips render the label as typed with no `text-transform`, and
  tracking stays at or under 0.2px.
- Avoid acid and neon yellow accents because they fail contrast. The accent is Klein blue `#002fa7`
  in light and `#6c8cff` in dark. Prefer mixed case, and use bold weight plus colour blocks for
  emphasis.
- Prefer the simplest direct implementation. If a feature fits an existing extension point, add the
  case instead of expanding the architecture. The `SHAPES` mechanism in `model-and-shapes.md` is
  that pattern.
