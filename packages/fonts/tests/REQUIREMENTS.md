# Requirements — pkg-fonts

### REQ-pkg-fonts-01 — The manifest and the font files agree

- Every entry in `FONT_FACES` names its family, weight and a content hash, and the file name encodes
  those: `<family-slug>-latin-<weight>-<hash>.woff2`.
- Every entry has a file on disk, and there are no orphan files in `src/fonts/`.
- Each `family@weight` pair appears once — no duplicate entry can shadow another.
- URLs are relative to the assembled site root (`../fonts/<file>.woff2`), so the same manifest works
  for an export produced from any page depth.

### REQ-pkg-fonts-02 — The site ships each face once

- The assembled site copies the faces to a single `dist/fonts/` and filters the per-app copies out
  of the served bundle: one file per face, so a cached face is never refetched under a second path.
- The build fails on a duplicate content hash or on a bundle whose CSS still points outside
  `../fonts/`.

### REQ-pkg-fonts-03 — A style that names an unbundled face fails loudly

- Export embedding rejects a `[family, weight]` absent from `FONT_FACES`, naming the family, the
  weight and the manifest file (`src/fonts.generated.ts`) — the export dialog turns that rejection
  into "SVG export failed: …" instead of writing a file that paints in the reader's fallback stack.
- An empty face list stays a no-op, so Classic (which ships no faces) exports as before.
