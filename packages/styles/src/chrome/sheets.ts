/**
 * The shared chrome sheets, in load order: the frame, the colour picker, the inline editor.
 *
 * Self-contained on purpose (names only, no relative import, no `@repo/*` import and no CSS
 * import) because a `tsdown.config.ts` loads it through Node's native ESM loader, which cannot
 * follow the extensionless re-exports in this package's barrel. Consumers derive their own sheet
 * lists from this array so a fourth sheet is one file plus one constant.
 */
export const CHROME_SHEETS = ['base', 'color-picker', 'inline-editor'] as const;
